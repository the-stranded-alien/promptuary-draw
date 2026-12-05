// One-click fixes for diagram lint findings. Each is one undoable step, and bound arrows follow.

import { newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawArrowElement, ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { reattachArrows } from "@/lib/autoLayout";
import { boxSize, connectorPoints, withBoundArrow } from "@/lib/connectors";
import type { LintFinding } from "@/lib/diagramLint";

/** Moves an element with everything grouped or bound to it. */
function moveWithParts(scene: readonly ExcalidrawElement[], target: ExcalidrawElement, dx: number, dy: number, moved: Map<string, ExcalidrawElement>) {
  const group = target.groupIds[target.groupIds.length - 1];
  const parts = scene.filter((element) => !element.isDeleted && element.type !== "arrow" && (element.id === target.id
    || (group && element.groupIds.includes(group)) || (element as { containerId?: string | null }).containerId === target.id));
  for (const part of parts) moved.set(part.id, newElementWith(moved.get(part.id) ?? part, { x: part.x + dx, y: part.y + dy }));
}

function commit(api: ExcalidrawImperativeAPI, scene: readonly ExcalidrawElement[], moved: Map<string, ExcalidrawElement>, select?: string[]) {
  reattachArrows(scene, moved);
  api.updateScene({
    elements: scene.map((element) => moved.get(element.id) ?? element),
    ...(select ? { appState: { selectedElementIds: Object.fromEntries(select.map((id) => [id, true])) } } : {}),
    captureUpdate: "IMMEDIATELY",
  });
}

/** Applies the finding's fix. Returns false when it can only be shown. */
export function fixFinding(api: ExcalidrawImperativeAPI, finding: LintFinding): boolean {
  const scene = api.getSceneElements();
  const byId = (id: string) => scene.find((element) => element.id === id);
  const moved = new Map<string, ExcalidrawElement>();

  switch (finding.kind) {
    case "overlap": {
      const [a, b] = finding.relatedIds.map(byId);
      if (!a || !b) return false;
      // Move the smaller one right or down, whichever is shorter.
      const [still, mover] = a.width * a.height >= b.width * b.height ? [a, b] : [b, a];
      const right = still.x + still.width + 40 - mover.x;
      const down = still.y + still.height + 40 - mover.y;
      if (right <= down) moveWithParts(scene, mover, right, 0, moved); else moveWithParts(scene, mover, 0, down, moved);
      commit(api, scene, moved, [mover.id]);
      return true;
    }
    case "off-grid": {
      const grid = finding.data?.grid ?? 20;
      for (const id of finding.relatedIds) {
        const element = byId(id);
        if (element) moveWithParts(scene, element, Math.round(element.x / grid) * grid - element.x, Math.round(element.y / grid) * grid - element.y, moved);
      }
      commit(api, scene, moved);
      return true;
    }
    case "icon-size": {
      const size = finding.data?.size ?? 64;
      for (const id of finding.relatedIds) {
        const icon = byId(id);
        if (!icon) continue;
        const cx = icon.x + icon.width / 2;
        const grow = size - icon.height;
        moved.set(icon.id, newElementWith(icon, { x: cx - size / 2, y: icon.y, width: size, height: size }));
        // A label under the icon (same group, below it) moves with the new bottom edge.
        for (const label of scene.filter((element) => element.type === "text" && !element.isDeleted && element.groupIds.some((group) => icon.groupIds.includes(group)) && element.y >= icon.y + icon.height - 2)) {
          moved.set(label.id, newElementWith(label, { x: cx - label.width / 2, y: label.y + grow }));
        }
      }
      commit(api, scene, moved);
      return true;
    }
    case "dangling-arrow": {
      const arrow = byId(finding.relatedIds[0]) as ExcalidrawArrowElement | undefined;
      if (!arrow || !arrow.startBinding === !arrow.endBinding) return false;
      const fixedEnd = arrow.startBinding ? "end" : "start";
      const anchor = byId((arrow.startBinding ?? arrow.endBinding)!.elementId);
      const point = arrow.points[fixedEnd === "end" ? arrow.points.length - 1 : 0];
      const free = { x: arrow.x + point[0], y: arrow.y + point[1] };
      const distance = (element: ExcalidrawElement) => {
        const dx = Math.max(element.x - free.x, 0, free.x - (element.x + element.width));
        const dy = Math.max(element.y - free.y, 0, free.y - (element.y + element.height));
        return Math.hypot(dx, dy);
      };
      const nearest = scene
        .filter((element) => !element.isDeleted && element.id !== anchor?.id && ["rectangle", "ellipse", "diamond", "image"].includes(element.type) && element.strokeColor !== "transparent")
        .map((element) => ({ element, gap: distance(element) }))
        .filter((entry) => entry.gap < 120)
        .sort((a, b) => a.gap - b.gap)[0]?.element;
      if (!anchor || !nearest) return false;
      const [from, to] = fixedEnd === "end" ? [anchor, nearest] : [nearest, anchor];
      const route = connectorPoints(from, to, Boolean(arrow.elbowed));
      const binding = { elementId: nearest.id, focus: 0, gap: 6 };
      moved.set(arrow.id, newElementWith(arrow, {
        x: route.x, y: route.y, points: route.points as never, ...boxSize(route.points), ...(fixedEnd === "end" ? { endBinding: binding } : { startBinding: binding }),
      } as never));
      moved.set(nearest.id, withBoundArrow(nearest, arrow.id));
      api.updateScene({ elements: scene.map((element) => moved.get(element.id) ?? element), captureUpdate: "IMMEDIATELY" });
      return true;
    }
    default:
      return false;
  }
}
