import { describe, expect, it, vi } from "vitest";

vi.mock("@excalidraw/excalidraw", () => ({
  newElementWith: (element: object, patch: object) => ({ ...element, ...patch, version: 2 }),
  restoreElements: (elements: object[]) => elements,
  convertToExcalidrawElements: vi.fn(),
  viewportCoordsToSceneCoords: vi.fn(),
  MIME_TYPES: {},
}));

const { restyleBoard, restylePatch } = await import("@/lib/restyle");

const precise = { canvasStyle: "precise", font: "sans", arrowType: "elbow" } as const;
const sketch = { canvasStyle: "sketch", font: "hand", arrowType: "round" } as const;
const box = { id: "a", type: "rectangle", x: 0, y: 0, width: 100, height: 50, roughness: 1, fillStyle: "hachure", backgroundColor: "#fff", isDeleted: false };
const target = { id: "b", type: "rectangle", x: 300, y: 100, width: 100, height: 50, roughness: 0, fillStyle: "solid", backgroundColor: "#fff", isDeleted: false };
const arrow = {
  id: "c", type: "arrow", x: 100, y: 25, points: [[0, 0], [200, 100]], roughness: 1, roundness: { type: 2 }, elbowed: false,
  backgroundColor: "transparent", fillStyle: "solid", isDeleted: false,
  startBinding: { elementId: "a", focus: 0, gap: 4 }, endBinding: { elementId: "b", focus: 0, gap: 4 },
};
const byId = new Map<string, never>([[box.id, box], [target.id, target], [arrow.id, arrow]] as never);

describe("restylePatch", () => {
  it("makes shapes clean and solid for Precise", () => {
    expect(restylePatch(box as never, precise, byId)).toEqual({ roughness: 0, fillStyle: "solid" });
    expect(restylePatch(target as never, precise, byId)).toBeNull();
  });

  it("switches fonts and leaves images alone", () => {
    expect(restylePatch({ id: "t", type: "text", fontFamily: 6, isDeleted: false } as never, sketch, byId)).toEqual({ fontFamily: 5 });
    expect(restylePatch({ id: "i", type: "image", isDeleted: false } as never, sketch, byId)).toBeNull();
  });

  it("turns curved arrows into elbow arrows anchored to their shapes", () => {
    const patch = restylePatch(arrow as never, precise, byId)!;
    expect(patch).toMatchObject({ elbowed: true, roundness: null, points: [[0, 0], [100, 0], [100, 100], [200, 100]] });
    expect((patch.startBinding as { fixedPoint: number[] }).fixedPoint).toEqual([1, 0.5]);
    expect((patch.endBinding as { fixedPoint: number[] }).fixedPoint).toEqual([0, 0.5]);
  });

  it("turns elbow arrows back into curves", () => {
    expect(restylePatch({ ...arrow, elbowed: true, roundness: null, roughness: 1 } as never, sketch, byId)).toMatchObject({ elbowed: false, roundness: { type: 2 } });
  });
});

describe("restyleBoard", () => {
  it("updates only what changed, in one step", () => {
    const updateScene = vi.fn();
    const api = { getSceneElements: () => [box, target], updateScene };
    expect(restyleBoard(api as never, precise)).toBe(1);
    expect(updateScene).toHaveBeenCalledTimes(1);
    expect(updateScene.mock.calls[0][0].captureUpdate).toBe("IMMEDIATELY");
    expect(restyleBoard({ getSceneElements: () => [target], updateScene } as never, precise)).toBe(0);
  });
});
