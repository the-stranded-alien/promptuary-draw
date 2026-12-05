import { describe, expect, it, vi } from "vitest";

vi.mock("@excalidraw/excalidraw", () => ({
  newElementWith: (element: object, patch: object) => ({ ...element, ...patch }),
  convertToExcalidrawElements: (skeleton: { text: string; fontSize: number }[]) => skeleton.map((entry, index) => ({ ...entry, id: `new-${index}`, width: entry.text.length * entry.fontSize * 0.5, height: entry.fontSize * 1.25 })),
  viewportCoordsToSceneCoords: vi.fn(),
  MIME_TYPES: {},
}));

const { currentSize, resizeIcon, selectedIcon, toggleLabel } = await import("@/lib/iconActions");
const { ALL_CLOUD_ICONS } = await import("@/lib/cloudIcons");
const lambda = ALL_CLOUD_ICONS.find((icon) => icon.name === "AWS Lambda")!;

const image = { id: "img", type: "image", x: 0, y: 0, width: 64, height: 64, groupIds: ["g"], customData: { cloudIcon: lambda.id }, isDeleted: false };
const label = { id: "lbl", type: "text", text: "AWS Lambda", x: 0, y: 72, width: 80, height: 18, fontSize: 14, fontFamily: 6, groupIds: ["g"], containerId: null, isDeleted: false };
const other = { id: "box", type: "rectangle", x: 200, y: 0, width: 50, height: 50, groupIds: [], isDeleted: false };
const select = (...ids: string[]) => ({ selectedElementIds: Object.fromEntries(ids.map((id) => [id, true as const])) });

function fakeApi(elements: object[]) {
  const state = { elements: elements as Record<string, unknown>[], selected: {} as Record<string, boolean> };
  const api = {
    getSceneElements: () => state.elements,
    updateScene: ({ elements: next, appState }: { elements: Record<string, unknown>[]; appState?: { selectedElementIds: Record<string, boolean> } }) => {
      state.elements = next;
      if (appState) state.selected = appState.selectedElementIds;
    },
  };
  return { api, state };
}

describe("selectedIcon", () => {
  it("recognizes a selected icon with its label", () => {
    const selection = selectedIcon([image, label, other] as never, select("img", "lbl"));
    expect(selection?.icon.name).toBe("AWS Lambda");
    expect(selection?.label?.id).toBe("lbl");
  });

  it("ignores mixed selections and untagged images", () => {
    expect(selectedIcon([image, label, other] as never, select("img", "box"))).toBeNull();
    expect(selectedIcon([{ ...image, customData: undefined }] as never, select("img"))).toBeNull();
  });
});

describe("icon actions", () => {
  it("resizes around the center and keeps the label underneath", () => {
    const { api, state } = fakeApi([image, label]);
    resizeIcon(api as never, selectedIcon([image, label] as never, select("img"))!, 96);
    const [resized, moved] = state.elements;
    expect(resized).toMatchObject({ width: 96, height: 96, x: -16, y: -16 });
    expect(moved).toMatchObject({ fontSize: 18, y: 88 });
    expect(currentSize(resized as never)).toBe("L");
  });

  it("hides and shows the label", () => {
    const { api, state } = fakeApi([image, label]);
    toggleLabel(api as never, selectedIcon([image, label] as never, select("img"))!, 6);
    expect(state.elements[1].isDeleted).toBe(true);

    const bare = fakeApi([{ ...image, groupIds: [] }]);
    toggleLabel(bare.api as never, selectedIcon(bare.state.elements as never, select("img"))!, 6);
    const [grouped, added] = bare.state.elements as { groupIds: string[]; text?: string; x: number }[];
    expect(added.text).toBe("AWS Lambda");
    expect(grouped.groupIds).toHaveLength(1);
    expect(added.groupIds).toEqual(grouped.groupIds);
    expect(added.x).toBe(32 - 35);
    expect(Object.keys(bare.state.selected)).toHaveLength(2);
  });
});
