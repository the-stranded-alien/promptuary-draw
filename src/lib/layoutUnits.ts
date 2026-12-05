// Splits elements into the units auto-layout moves as one: groups, shapes with their bound
// text, and boundaries with everything inside them. Pure, so it runs without the engine.

import type { ExcalidrawArrowElement, ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { Box } from "@/lib/connectors";

export type Unit = { id: string; members: ExcalidrawElement[]; box: Box };

const isLinear = (element: ExcalidrawElement) => element.type === "arrow" || element.type === "line";
const boundIds = (element: ExcalidrawElement) => {
  const arrow = element as ExcalidrawArrowElement;
  return [arrow.startBinding?.elementId, arrow.endBinding?.elementId].filter(Boolean) as string[];
};

function boxOf(elements: readonly ExcalidrawElement[]): Box {
  const minX = Math.min(...elements.map((element) => element.x));
  const minY = Math.min(...elements.map((element) => element.y));
  const maxX = Math.max(...elements.map((element) => element.x + element.width));
  const maxY = Math.max(...elements.map((element) => element.y + element.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
const contains = (outer: Box, inner: Box) => outer.x <= inner.x && outer.y <= inner.y && outer.x + outer.width >= inner.x + inner.width && outer.y + outer.height >= inner.y + inner.height;

/** Splits elements into units that move together. Bound arrows are edges, not units. */
export function layoutUnits(elements: readonly ExcalidrawElement[]): { units: Unit[]; arrows: ExcalidrawArrowElement[] } {
  const live = elements.filter((element) => !element.isDeleted && element.type !== "frame" && element.type !== "magicframe");
  const arrows = live.filter((element): element is ExcalidrawArrowElement => element.type === "arrow" && boundIds(element).length > 0 && !element.groupIds.length);
  const arrowIds = new Set(arrows.map((arrow) => arrow.id));
  const nodes = live.filter((element) => !arrowIds.has(element.id) && !(element.type === "text" && element.containerId && arrowIds.has(element.containerId)));

  const parent = new Map<string, string>();
  const find = (id: string): string => { const next = parent.get(id) ?? id; if (next === id) return id; const root = find(next); parent.set(id, root); return root; };
  const union = (a: string, b: string) => { const ra = find(a); const rb = find(b); if (ra !== rb) parent.set(ra, rb); };

  const byGroup = new Map<string, string>();
  for (const element of nodes) {
    const outer = element.groupIds[element.groupIds.length - 1];
    if (outer) { if (byGroup.has(outer)) union(element.id, byGroup.get(outer)!); else byGroup.set(outer, element.id); }
    if (element.type === "text" && element.containerId && nodes.some((node) => node.id === element.containerId)) union(element.id, element.containerId);
  }
  const grouped = () => {
    const map = new Map<string, ExcalidrawElement[]>();
    for (const element of nodes) { const root = find(element.id); map.set(root, [...(map.get(root) ?? []), element]); }
    return [...map.values()];
  };
  // A boundary that fully contains another unit carries it along.
  const first = grouped().map((members) => ({ members, box: boxOf(members) }));
  for (const outer of first) {
    if (!outer.members.some((element) => element.type === "rectangle" && !isLinear(element))) continue;
    for (const inner of first) if (inner !== outer && contains(outer.box, inner.box)) union(inner.members[0].id, outer.members[0].id);
  }
  const units = grouped().map((members) => ({ id: find(members[0].id), members, box: boxOf(members) }));
  return { units, arrows };
}

