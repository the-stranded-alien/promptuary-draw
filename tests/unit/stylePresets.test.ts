import { describe, expect, it, vi } from "vitest";

vi.mock("@excalidraw/excalidraw", () => ({
  newElementWith: (element: object, patch: object) => ({ ...element, ...patch }),
}));

const { STYLE_PRESETS, applyStylePreset } = await import("@/lib/stylePresets");

type Element = { id: string; type: string; isDeleted?: boolean; containerId?: string | null; [key: string]: unknown };

function fakeApi(elements: Element[], selected: string[]) {
  const state = {
    elements,
    appState: {
      selectedElementIds: Object.fromEntries(selected.map((id) => [id, true])),
      currentItemStrokeWidth: 2, currentItemStrokeStyle: "solid", currentItemFillStyle: "solid",
    } as Record<string, unknown>,
  };
  const api = {
    getAppState: () => state.appState,
    getSceneElements: () => state.elements,
    updateScene: vi.fn(({ elements: next, appState }: { elements?: Element[]; appState?: Record<string, unknown> }) => {
      if (next) state.elements = next;
      if (appState) state.appState = { ...state.appState, ...appState };
    }),
  };
  return { api, state };
}

const preset = (id: string) => STYLE_PRESETS.find((entry) => entry.id === id)!;

describe("applyStylePreset", () => {
  it("restyles selected shapes and their labels", () => {
    const { api, state } = fakeApi([
      { id: "box", type: "rectangle", strokeColor: "#000", backgroundColor: "#fff", strokeWidth: 1, strokeStyle: "solid", fillStyle: "hachure" },
      { id: "label", type: "text", containerId: "box", strokeColor: "#000" },
      { id: "other", type: "rectangle", strokeColor: "#000" },
    ], ["box"]);
    const message = applyStylePreset(api as never, preset("blueprint"));
    expect(message).toContain("1 item");
    const [box, label, other] = state.elements;
    expect(box).toMatchObject({ strokeColor: "#1d4ed8", backgroundColor: "#dbeafe", fillStyle: "solid", strokeWidth: 2 });
    expect(label.strokeColor).toBe("#1d4ed8");
    expect(other.strokeColor).toBe("#000");
  });

  it("applies connector presets only to arrows and lines", () => {
    const { api, state } = fakeApi([
      { id: "arrow", type: "arrow", strokeColor: "#000", strokeWidth: 2, strokeStyle: "solid", startArrowhead: null, endArrowhead: "arrow" },
      { id: "box", type: "rectangle", strokeColor: "#000" },
    ], ["arrow", "box"]);
    applyStylePreset(api as never, preset("bidirectional"));
    expect(state.elements[0]).toMatchObject({ startArrowhead: "arrow", endArrowhead: "arrow" });
    expect(state.elements[1].strokeColor).toBe("#000");
  });

  it("explains when nothing in the selection fits the preset", () => {
    const { api } = fakeApi([{ id: "box", type: "rectangle" }], ["box"]);
    expect(applyStylePreset(api as never, preset("async"))).toMatch(/Select an arrow/);
  });

  it("sets drawing defaults when nothing is selected", () => {
    const { api, state } = fakeApi([], []);
    applyStylePreset(api as never, preset("dependency"));
    expect(state.appState).toMatchObject({ currentItemStrokeStyle: "dotted", currentItemEndArrowhead: null });
  });
});
