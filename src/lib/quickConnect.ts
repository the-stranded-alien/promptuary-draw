// Quick connect: from a selected shape, add a connected copy (or a note) on one side,
// spaced and arrowed in the current canvas style. One undoable step.

import { newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawArrowElement, ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { skeletonToElements } from "@/lib/canvas";
import type { InsertStyle } from "@/lib/canvas";
import { boxSize, connectorPoints, withBoundArrow } from "@/lib/connectors";

export type Side = "up" | "right" | "down" | "left";
export const SIDES: Side[] = ["up", "right", "down", "left"];
const GAP = 90;

export const CONNECTABLE = new Set(["rectangle", "ellipse", "diamond"]);

/** Adds `skeleton` (positioned on the given side of `source`) and a bound arrow from the source to it. */
function addConnected(api: ExcalidrawImperativeAPI, source: ExcalidrawElement, side: Side, skeleton: Record<string, unknown>, style: InsertStyle, arrowStyle: { dashed?: boolean; end?: string | null } = {}) {
  const width = skeleton.width as number;
  const height = skeleton.height as number;
  const cx = source.x + source.width / 2;
  const cy = source.y + source.height / 2;
  const x = side === "right" ? source.x + source.width + GAP : side === "left" ? source.x - GAP - width : cx - width / 2;
  const y = side === "down" ? source.y + source.height + GAP : side === "up" ? source.y - GAP - height : cy - height / 2;
  const converted = skeletonToElements([{ ...skeleton, x, y }], style);
  const target = converted.find((element) => !("containerId" in element && element.containerId))!;

  const elbow = style.precise;
  const route = connectorPoints(source, target, elbow);
  const [arrow] = skeletonToElements([{
    type: "arrow", x: route.x, y: route.y, points: route.points, ...boxSize(route.points), strokeColor: source.strokeColor === "transparent" ? "#1e1e1e" : source.strokeColor,
    strokeWidth: 2, strokeStyle: arrowStyle.dashed ? "dashed" : "solid", startArrowhead: null, endArrowhead: arrowStyle.end === undefined ? "arrow" : arrowStyle.end, roundness: null,
  }], style) as ExcalidrawArrowElement[];
  const bound = newElementWith(arrow, {
    startBinding: { elementId: source.id, focus: 0, gap: 6 }, endBinding: { elementId: target.id, focus: 0, gap: 6 }, elbowed: false,
  } as never);

  const scene = api.getSceneElements();
  api.updateScene({
    elements: [
      ...scene.map((element) => (element.id === source.id ? withBoundArrow(element, bound.id) : element)),
      ...converted.map((element) => (element.id === target.id ? withBoundArrow(element, bound.id) : element)),
      bound,
    ],
    appState: { selectedElementIds: { [target.id]: true }, selectedGroupIds: {} },
    captureUpdate: "IMMEDIATELY",
  });
  return target;
}

/** A copy of the shape (empty label) on the given side, connected with an arrow. */
export function connectCopy(api: ExcalidrawImperativeAPI, source: ExcalidrawElement, side: Side, style: InsertStyle) {
  return addConnected(api, source, side, {
    type: source.type, width: source.width, height: source.height, strokeColor: source.strokeColor, backgroundColor: source.backgroundColor,
    fillStyle: source.fillStyle, strokeWidth: source.strokeWidth, strokeStyle: source.strokeStyle, roundness: source.roundness, opacity: source.opacity,
  }, style);
}

/** A sticky note beside the shape, joined by a dashed line. */
export function addNote(api: ExcalidrawImperativeAPI, source: ExcalidrawElement, style: InsertStyle) {
  return addConnected(api, source, "right", {
    type: "rectangle", width: 180, height: 110, strokeColor: "#f08c00", backgroundColor: "#ffec99", fillStyle: "solid", strokeWidth: 1,
    label: { text: "Note", fontSize: 16, textAlign: "left", verticalAlign: "top" },
  }, style, { dashed: true, end: null });
}

/** Changes a rectangle, ellipse, or diamond into another of the three, keeping size, style, and label. */
export function convertShape(api: ExcalidrawImperativeAPI, source: ExcalidrawElement, type: "rectangle" | "ellipse" | "diamond") {
  if (source.type === type) return;
  const roundness = type === "ellipse" ? null : source.roundness ? { type: type === "diamond" ? 2 : 3 } : null;
  const next = newElementWith(source, { type, roundness } as never);
  api.updateScene({ elements: api.getSceneElements().map((element) => (element.id === source.id ? next : element)), captureUpdate: "IMMEDIATELY" });
}
