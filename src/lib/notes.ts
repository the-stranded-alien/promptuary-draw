// Sticky notes, callouts that stay attached to what they point at, and tag chips.

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { placeSkeleton, skeletonToElements, viewportCenter } from "@/lib/canvas";
import type { InsertStyle } from "@/lib/canvas";
import { boxSize, connectorPoints, withBoundArrow } from "@/lib/connectors";

export const NOTE_COLORS = [
  { id: "yellow", label: "Yellow", fill: "#fff3bf", stroke: "#f08c00" },
  { id: "green", label: "Green", fill: "#d3f9d8", stroke: "#2f9e44" },
  { id: "pink", label: "Pink", fill: "#ffdeeb", stroke: "#c2255c" },
  { id: "blue", label: "Blue", fill: "#d0ebff", stroke: "#1971c2" },
  { id: "violet", label: "Violet", fill: "#e5dbff", stroke: "#7048e8" },
] as const;
export type NoteColor = (typeof NOTE_COLORS)[number]["id"];
const color = (id: NoteColor) => NOTE_COLORS.find((entry) => entry.id === id)!;

const selected = (api: ExcalidrawImperativeAPI) => {
  const ids = api.getAppState().selectedElementIds;
  return api.getSceneElements().filter((element) => ids[element.id] && !element.isDeleted && !(element.type === "text" && element.containerId));
};

export function addSticky(api: ExcalidrawImperativeAPI, id: NoteColor, style: InsertStyle) {
  const { fill } = color(id);
  placeSkeleton(api, [{
    type: "rectangle", x: 0, y: 0, width: 200, height: 140, strokeColor: "transparent", backgroundColor: fill, fillStyle: "solid", strokeWidth: 1,
    roundness: { type: 3 }, customData: { stickyNote: id }, label: { text: "Note", fontSize: 18, textAlign: "left", verticalAlign: "top" },
  }], { style });
}

export function addTag(api: ExcalidrawImperativeAPI, text: string, id: NoteColor, style: InsertStyle) {
  const { fill, stroke } = color(id);
  const target = selected(api);
  const at = target.length ? { x: target[0].x + 40, y: target[0].y - 22 } : undefined;
  placeSkeleton(api, [{
    type: "rectangle", x: 0, y: 0, width: Math.max(64, text.length * 8 + 28), height: 28, strokeColor: stroke, backgroundColor: fill, fillStyle: "solid", strokeWidth: 1,
    roundness: { type: 3 }, customData: { tag: text }, label: { text, fontSize: 13, strokeColor: stroke },
  }], { style, at });
}

/** A rounded callout beside the selection with a pointer bound to it, so it follows the target. */
export function addCallout(api: ExcalidrawImperativeAPI, style: InsertStyle) {
  const [target] = selected(api);
  const { fill, stroke } = color("yellow");
  const anchor = target ?? null;
  const x = anchor ? anchor.x + anchor.width + 80 : viewportCenter(api).x - 110;
  const y = anchor ? anchor.y - 110 : viewportCenter(api).y - 40;
  const [box, label] = skeletonToElements([{
    type: "rectangle", x, y, width: 220, height: 80, strokeColor: stroke, backgroundColor: fill, fillStyle: "solid", strokeWidth: 1, roundness: { type: 3 },
    customData: { callout: true }, label: { text: "Callout", fontSize: 16, textAlign: "left" },
  }], style);
  if (!anchor) {
    api.updateScene({ elements: [...api.getSceneElements(), box, label], appState: { selectedElementIds: { [box.id]: true } }, captureUpdate: "IMMEDIATELY" });
    return false;
  }
  const route = connectorPoints(box, anchor, false);
  const [pointer] = skeletonToElements([{
    type: "arrow", x: route.x, y: route.y, points: route.points, ...boxSize(route.points), strokeColor: stroke, strokeWidth: 2,
    startArrowhead: null, endArrowhead: "circle", roundness: null,
  }], style);
  const bound = { ...pointer, startBinding: { elementId: box.id, focus: 0, gap: 6 }, endBinding: { elementId: anchor.id, focus: 0, gap: 6 } } as ExcalidrawElement;
  api.updateScene({
    elements: [
      ...api.getSceneElements().map((element) => (element.id === anchor.id ? withBoundArrow(element, bound.id) : element)),
      withBoundArrow(box, bound.id), label, bound,
    ],
    appState: { selectedElementIds: { [box.id]: true } },
    captureUpdate: "IMMEDIATELY",
  });
  return true;
}
