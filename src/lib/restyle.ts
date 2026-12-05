// Applies the current canvas style (roughness, font, fill, arrow type) to everything
// already on the board, as one undoable step.

import { newElementWith, restoreElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawArrowElement, ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { FONT_IDS } from "@/lib/canvas";
import type { Settings } from "@/lib/preferences";

type StyleSettings = Pick<Settings, "canvasStyle" | "font" | "arrowType">;
type Point = [number, number];
type Binding = { elementId: string; focus: number; gap: number; fixedPoint?: [number, number] | null } | null;

/** The changes an element needs to match the style, or null when it already does. */
export function restylePatch(element: ExcalidrawElement, style: StyleSettings, byId: Map<string, ExcalidrawElement>): Record<string, unknown> | null {
  if (element.isDeleted || element.type === "image" || element.type === "frame" || element.type === "magicframe") return null;
  const patch: Record<string, unknown> = {};
  const roughness = style.canvasStyle === "sketch" ? 1 : 0;
  if (element.type !== "text" && element.type !== "freedraw" && element.roughness !== roughness) patch.roughness = roughness;
  if (style.canvasStyle === "precise" && element.backgroundColor !== "transparent" && element.fillStyle !== "solid" && element.type !== "text") patch.fillStyle = "solid";
  if (element.type === "text" && element.fontFamily !== FONT_IDS[style.font]) patch.fontFamily = FONT_IDS[style.font];
  if (element.type === "arrow") Object.assign(patch, arrowPatch(element as ExcalidrawArrowElement, style.arrowType, byId));
  return Object.keys(patch).length ? patch : null;
}

function arrowPatch(arrow: ExcalidrawArrowElement, type: Settings["arrowType"], byId: Map<string, ExcalidrawElement>): Record<string, unknown> {
  const current = arrow.elbowed ? "elbow" : arrow.roundness ? "round" : "sharp";
  if (current === type) return {};
  if (type !== "elbow") {
    return {
      elbowed: false, fixedSegments: null, startIsSpecial: null, endIsSpecial: null,
      roundness: type === "round" ? { type: 2 } : null,
    };
  }
  // Elbow arrows route between fixed points on the shapes they connect, along axis-aligned segments.
  const points = arrow.points as readonly Point[];
  const start = points[0];
  const end = points[points.length - 1];
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const route: Point[] = Math.abs(dx) < 1 || Math.abs(dy) < 1
    ? [[0, 0], [dx, dy]]
    : [[0, 0], [dx / 2, 0], [dx / 2, dy], [dx, dy]];
  const anchor = (binding: Binding, point: Point): Binding => {
    const target = binding && byId.get(binding.elementId);
    if (!binding || !target || !target.width || !target.height) return null;
    const x = (arrow.x + point[0] - target.x) / target.width;
    const y = (arrow.y + point[1] - target.y) / target.height;
    return { ...binding, fixedPoint: [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))] };
  };
  return {
    elbowed: true, roundness: null, fixedSegments: null, startIsSpecial: null, endIsSpecial: null,
    x: arrow.x + start[0], y: arrow.y + start[1], points: route, width: Math.abs(dx), height: Math.abs(dy),
    startBinding: anchor(arrow.startBinding as Binding, start),
    endBinding: anchor(arrow.endBinding as Binding, end),
  };
}

/** Restyles the whole board and returns how many elements changed. */
export function restyleBoard(api: ExcalidrawImperativeAPI, style: StyleSettings): number {
  const elements = api.getSceneElements();
  const byId = new Map<string, ExcalidrawElement>(elements.map((element) => [element.id, element]));
  let changed = 0;
  const next = elements.map((element) => {
    const patch = restylePatch(element, style, byId);
    if (!patch) return element;
    changed += 1;
    return newElementWith(element, patch as never);
  });
  if (!changed) return 0;
  // Restoring re-measures text for the new font and repairs bindings and elbow routes.
  const restored = restoreElements(next, null, { refreshDimensions: true, repairBindings: true });
  api.updateScene({ elements: restored, captureUpdate: "IMMEDIATELY" });
  return changed;
}
