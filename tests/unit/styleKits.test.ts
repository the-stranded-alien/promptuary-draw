import { describe, expect, it, vi } from "vitest";

vi.mock("@excalidraw/excalidraw", () => ({
  newElementWith: (element: object, patch: object) => ({ ...element, ...patch, version: 2 }),
  restoreElements: (elements: object[]) => elements,
  convertToExcalidrawElements: vi.fn(),
  viewportCoordsToSceneCoords: vi.fn(),
  MIME_TYPES: {},
}));

const { BOARD_KITS, TEXT_STYLES, applyTextStyle, kitElements, usedMeanings } = await import("@/lib/styleKits");
const { kitFromBoard, mergeCustomStyles, parseCustomStyles, presetFromSelection, exportCustomStyles } = await import("@/lib/customStyles");
const { legendEntries } = await import("@/lib/legend");

const el = (id: string, type: string, extra: Record<string, unknown> = {}) => ({
  id, type, x: 0, y: 0, width: 100, height: 50, isDeleted: false, roughness: 1, strokeColor: "#1e1e1e", backgroundColor: "transparent",
  strokeWidth: 2, strokeStyle: "solid", fillStyle: "solid", containerId: null, fontFamily: 5, customData: undefined, ...extra,
});
const board = [
  el("a", "rectangle", { backgroundColor: "#ffec99" }),
  el("b", "rectangle", { backgroundColor: "#a5d8ff" }),
  el("c", "rectangle", { backgroundColor: "#ffec99" }),
  el("label", "rectangle", { strokeColor: "transparent" }),
  el("t", "text", { containerId: "a" }),
  el("arrow", "arrow"),
  el("event", "arrow", { strokeColor: "#7c3aed", customData: { meaning: "async" } }),
  el("img", "image"),
];

describe("board kits", () => {
  const kit = BOARD_KITS.find((entry) => entry.id === "blueprint")!;
  const result = kitElements(board as never, kit);
  const byId = new Map(result.map((element) => [element.id, element]));

  it("maps distinct fills to distinct kit colors, keeping groups together", () => {
    expect(byId.get("a")!.backgroundColor).toBe(kit.palette[0]);
    expect(byId.get("b")!.backgroundColor).toBe(kit.palette[1]);
    expect(byId.get("c")!.backgroundColor).toBe(kit.palette[0]);
  });

  it("restyles strokes, text, and connectors, and leaves images, borderless boxes, and meaningful arrows alone", () => {
    expect(byId.get("a")!.strokeColor).toBe(kit.stroke);
    expect(byId.get("a")!.roughness).toBe(0);
    expect(byId.get("label")!.strokeColor).toBe("transparent");
    expect(byId.get("t")!.strokeColor).toBe(kit.text);
    expect((byId.get("t") as unknown as { fontFamily: number }).fontFamily).toBe(8);
    expect(byId.get("arrow")!.strokeColor).toBe(kit.connector);
    expect(byId.get("event")!.strokeColor).toBe("#7c3aed");
    expect(byId.get("img")).toBe(board[7]);
  });

  it("can restyle only the selection, with its labels", () => {
    const only = kitElements(board as never, kit, new Set(["a"]));
    expect(only.find((element) => element.id === "b")).toBe(board[1]);
    expect(only.find((element) => element.id === "t")!.strokeColor).toBe(kit.text);
  });

  it("offers seven kits with complete palettes", () => {
    expect(BOARD_KITS.map((entry) => entry.name)).toEqual(["Clean", "Blueprint", "Whiteboard", "Midnight", "Pastel workshop", "Executive", "High contrast"]);
    for (const entry of BOARD_KITS) expect(entry.palette.length, entry.id).toBeGreaterThanOrEqual(6);
  });
});

describe("text styles and the legend", () => {
  it("applies a text style to selected text and labels of selected shapes", () => {
    const updateScene = vi.fn();
    const api = { getAppState: () => ({ selectedElementIds: { a: true } }), getSceneElements: () => board, updateScene };
    const title = TEXT_STYLES.find((style) => style.id === "title")!;
    expect(applyTextStyle(api as never, title)).toContain("1 text item");
    expect(updateScene.mock.calls[0][0].elements.find((element: { id: string }) => element.id === "t").fontSize).toBe(36);
  });

  it("names connector meanings in the legend", () => {
    expect(usedMeanings(board as never).map((preset) => preset.id)).toEqual(["async"]);
    const labels = legendEntries(board as never).connectors.map((entry) => entry.label);
    expect(labels).toContain("Asynchronous message or event");
  });
});

describe("your own styles", () => {
  it("saves a connector style from a selected arrow", () => {
    const preset = presetFromSelection([el("x", "arrow", { strokeColor: "#ff0000", strokeStyle: "dashed", startArrowhead: null, endArrowhead: "triangle" })] as never, "Mine");
    expect(preset).toMatchObject({ group: "connector", stroke: "#ff0000", strokeStyle: "dashed", end: "triangle", start: null });
    expect(presetFromSelection([el("y", "image")] as never, "None")).toBeNull();
  });

  it("captures a kit from the board and round-trips through a file", () => {
    const kit = kitFromBoard(board as never, "#fafafa", "House style");
    expect(kit).toMatchObject({ name: "House style", background: "#fafafa", roughness: 1, font: "hand", stroke: "#1e1e1e" });
    expect(kit.palette).toEqual(["#ffec99", "#a5d8ff"]);
    const file = exportCustomStyles({ presets: [], kits: [kit] });
    const parsed = parseCustomStyles(file);
    expect(parsed.kits).toHaveLength(1);
    expect(mergeCustomStyles({ presets: [], kits: [kit] }, parsed).kits).toHaveLength(1);
  });

  it("rejects malformed files", () => {
    expect(parseCustomStyles("not json")).toEqual({ presets: [], kits: [] });
    expect(parseCustomStyles(JSON.stringify({ kits: [{ id: "x", name: "Bad", stroke: "red; }" }] })).kits).toEqual([]);
  });
});
