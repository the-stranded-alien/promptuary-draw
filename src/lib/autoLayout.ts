// Auto-layout: tidies the selection (or the board) as a layered graph, a tree, or a grid.
// Groups, bound text, and boundaries that contain other items move as one unit. Bound arrows
// are re-attached. ELK is loaded on first use.

import { newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawArrowElement, ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { boxSize, connectorPoints } from "@/lib/connectors";
import { layoutUnits } from "@/lib/layoutUnits";
import type { Unit } from "@/lib/layoutUnits";

export { layoutUnits };

export type LayoutMode = "right" | "down" | "tree" | "grid";

export const LAYOUT_MODES: { value: LayoutMode; label: string }[] = [
  { value: "right", label: "Left to right" },
  { value: "down", label: "Top to bottom" },
  { value: "tree", label: "Tree" },
  { value: "grid", label: "Grid" },
];

/** New top-left positions per unit id, relative to the units' current top-left corner. */
async function positions(units: Unit[], edges: [string, string][], mode: LayoutMode): Promise<Map<string, { x: number; y: number }>> {
  if (mode === "grid") {
    const sorted = [...units].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);
    const columns = Math.ceil(Math.sqrt(sorted.length));
    const cellW = Math.max(...sorted.map((unit) => unit.box.width)) + 60;
    const cellH = Math.max(...sorted.map((unit) => unit.box.height)) + 60;
    return new Map(sorted.map((unit, index) => [unit.id, {
      x: (index % columns) * cellW + (cellW - 60 - unit.box.width) / 2,
      y: Math.floor(index / columns) * cellH + (cellH - 60 - unit.box.height) / 2,
    }]));
  }
  const { default: ELK } = await import("elkjs/lib/elk.bundled.js");
  const elk = new ELK();
  const graph = await elk.layout({
    id: "root",
    layoutOptions: {
      "elk.algorithm": mode === "tree" ? "mrtree" : "layered",
      "elk.direction": mode === "right" ? "RIGHT" : "DOWN",
      "elk.spacing.nodeNode": "60",
      "elk.layered.spacing.nodeNodeBetweenLayers": "90",
      "elk.spacing.componentComponent": "80",
      "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
      "elk.separateConnectedComponents": "true",
    },
    children: units.map((unit) => ({ id: unit.id, width: unit.box.width, height: unit.box.height })),
    edges: edges.map(([source, target], index) => ({ id: `e${index}`, sources: [source], targets: [target] })),
  });
  return new Map((graph.children ?? []).map((child) => [child.id, { x: child.x ?? 0, y: child.y ?? 0 }]));
}

/** Lays out the given elements (the selection, or every element outside frames) in one undoable step. */
export async function autoLayout(api: ExcalidrawImperativeAPI, mode: LayoutMode, scope: "selection" | "board"): Promise<number> {
  const scene = api.getSceneElements();
  const selectedIds = api.getAppState().selectedElementIds;
  const pool = scope === "selection"
    ? scene.filter((element) => selectedIds[element.id] || (element.type === "text" && element.containerId && selectedIds[element.containerId]))
    : scene.filter((element) => !element.frameId);
  const { units, arrows } = layoutUnits(pool);
  if (units.length < 2) return 0;

  const unitOf = new Map<string, string>();
  for (const unit of units) for (const member of unit.members) unitOf.set(member.id, unit.id);
  // Edges may also come from arrows outside the selection that join two selected units.
  const sceneArrows = scene.filter((element) => element.type === "arrow" && !element.isDeleted) as unknown as ExcalidrawArrowElement[];
  const candidateArrows = scope === "selection" ? sceneArrows : arrows;
  const edges: [string, string][] = [];
  for (const arrow of candidateArrows) {
    const from = arrow.startBinding && unitOf.get(arrow.startBinding.elementId);
    const to = arrow.endBinding && unitOf.get(arrow.endBinding.elementId);
    if (from && to && from !== to) edges.push([from, to]);
  }

  const placed = await positions(units, edges, mode);
  const origin = { x: Math.min(...units.map((unit) => unit.box.x)), y: Math.min(...units.map((unit) => unit.box.y)) };
  const moved = new Map<string, ExcalidrawElement>();
  for (const unit of units) {
    const target = placed.get(unit.id);
    if (!target) continue;
    const dx = origin.x + target.x - unit.box.x;
    const dy = origin.y + target.y - unit.box.y;
    for (const member of unit.members) moved.set(member.id, newElementWith(member, { x: member.x + dx, y: member.y + dy }));
  }

  reattachArrows(scene, moved);

  api.updateScene({ elements: scene.map((element) => moved.get(element.id) ?? element), captureUpdate: "IMMEDIATELY" });
  return units.length;
}

/**
 * Re-routes every bound arrow that touches an element in `moved` (adding the new arrows and
 * their labels to `moved`), so connectors follow elements moved outside the engine.
 */
export function reattachArrows(scene: readonly ExcalidrawElement[], moved: Map<string, ExcalidrawElement>) {
  const sceneArrows = scene.filter((element) => element.type === "arrow" && !element.isDeleted) as unknown as ExcalidrawArrowElement[];
  const current = (id: string) => moved.get(id) ?? scene.find((element) => element.id === id);
  for (const arrow of sceneArrows) {
    const [startId, endId] = [arrow.startBinding?.elementId, arrow.endBinding?.elementId];
    if (!startId || !endId || (!moved.has(startId) && !moved.has(endId))) continue;
    const a = current(startId);
    const b = current(endId);
    if (!a || !b) continue;
    const route = connectorPoints(a, b, Boolean(arrow.elbowed));
    const next = newElementWith(arrow, { x: route.x, y: route.y, points: route.points as never, ...boxSize(route.points) });
    moved.set(arrow.id, next);
    const label = scene.find((element) => element.type === "text" && element.containerId === arrow.id && !element.isDeleted);
    if (label) {
      const mid = route.points[Math.floor((route.points.length - 1) / 2)];
      const midNext = route.points[Math.ceil((route.points.length - 1) / 2)];
      const cx = route.x + (mid[0] + midNext[0]) / 2;
      const cy = route.y + (mid[1] + midNext[1]) / 2;
      moved.set(label.id, newElementWith(label, { x: cx - label.width / 2, y: cy - label.height / 2 }));
    }
  }

}
