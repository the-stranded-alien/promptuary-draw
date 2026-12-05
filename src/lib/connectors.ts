// Geometry for bound arrows: where a straight connector meets a shape, and how to
// bind an arrow to two existing elements without going through the skeleton API.

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

export type Box = { x: number; y: number; width: number; height: number };

export const center = (box: Box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

/** The point where the line from the box's center toward `toward` leaves the box (plus a small gap). */
export function edgePoint(box: Box, toward: { x: number; y: number }, gap = 6) {
  const c = center(box);
  const dx = toward.x - c.x;
  const dy = toward.y - c.y;
  if (!dx && !dy) return c;
  const scale = Math.min(Math.abs((box.width / 2 + gap) / (dx || 1e-9)), Math.abs((box.height / 2 + gap) / (dy || 1e-9)));
  return { x: c.x + dx * scale, y: c.y + dy * scale };
}

/** Points for an arrow from box a to box b: straight, or orthogonal when `elbow` is set. */
export function connectorPoints(a: Box, b: Box, elbow: boolean) {
  const ca = center(a);
  const cb = center(b);
  if (!elbow) {
    const start = edgePoint(a, cb);
    const end = edgePoint(b, ca);
    return { x: start.x, y: start.y, points: [[0, 0], [end.x - start.x, end.y - start.y]] as [number, number][] };
  }
  const horizontal = Math.abs(cb.x - ca.x) >= Math.abs(cb.y - ca.y);
  const start = horizontal ? { x: cb.x > ca.x ? a.x + a.width + 6 : a.x - 6, y: ca.y } : { x: ca.x, y: cb.y > ca.y ? a.y + a.height + 6 : a.y - 6 };
  const end = horizontal ? { x: cb.x > ca.x ? b.x - 6 : b.x + b.width + 6, y: cb.y } : { x: cb.x, y: cb.y > ca.y ? b.y - 6 : b.y + b.height + 6 };
  const points: [number, number][] = horizontal
    ? [[0, 0], [(end.x - start.x) / 2, 0], [(end.x - start.x) / 2, end.y - start.y], [end.x - start.x, end.y - start.y]]
    : [[0, 0], [0, (end.y - start.y) / 2], [end.x - start.x, (end.y - start.y) / 2], [end.x - start.x, end.y - start.y]];
  // Drop the bends when the ends already line up.
  const straight = horizontal ? Math.abs(end.y - start.y) < 1 : Math.abs(end.x - start.x) < 1;
  return { x: start.x, y: start.y, points: straight ? [points[0], points[3]] : points };
}

export const boxSize = (points: [number, number][]) => ({
  width: Math.max(...points.map(([x]) => x)) - Math.min(...points.map(([x]) => x)),
  height: Math.max(...points.map(([, y]) => y)) - Math.min(...points.map(([, y]) => y)),
});

/** Adds an arrow reference to an element's boundElements, once. */
export function withBoundArrow<T extends ExcalidrawElement>(element: T, arrowId: string): T {
  const bound = element.boundElements ?? [];
  if (bound.some((entry) => entry.id === arrowId)) return element;
  return { ...element, boundElements: [...bound, { id: arrowId, type: "arrow" as const }] };
}
