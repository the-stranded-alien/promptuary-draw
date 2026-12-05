// Numbered step badges. Badges renumber when one is deleted, and "Number the flow"
// walks bound arrows from a start shape, badging each shape in visit order.

import { convertToExcalidrawElements, newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawArrowElement, ExcalidrawElement, ExcalidrawTextElement } from "@excalidraw/excalidraw/element/types";
import { skeletonToElements, viewportCenter } from "@/lib/canvas";
import type { InsertStyle } from "@/lib/canvas";

const SIZE = 34;
type StepData = { stepBadge?: boolean; stepFor?: string };

export const isBadge = (element: ExcalidrawElement) => !element.isDeleted && element.type === "ellipse" && Boolean((element.customData as StepData | undefined)?.stepBadge);

function labelOf(badge: ExcalidrawElement, elements: readonly ExcalidrawElement[]) {
  return elements.find((element): element is ExcalidrawTextElement => element.type === "text" && element.containerId === badge.id && !element.isDeleted);
}

export function badges(elements: readonly ExcalidrawElement[]) {
  return elements.filter(isBadge).map((badge) => ({ badge, label: labelOf(badge, elements), number: Number(labelOf(badge, elements)?.text) || 0 }));
}

function badgeSkeleton(n: number, x: number, y: number, stepFor?: string) {
  return {
    type: "ellipse", x, y, width: SIZE, height: SIZE, strokeColor: "#1971c2", backgroundColor: "#1971c2", fillStyle: "solid", strokeWidth: 2,
    customData: { stepBadge: true, ...(stepFor ? { stepFor } : {}) },
    label: { text: String(n), fontSize: 16, strokeColor: "#ffffff" },
  };
}

/** Adds the next numbered badge beside the selection (or at the center of the view). */
export function addStepBadge(api: ExcalidrawImperativeAPI, style: InsertStyle) {
  const scene = api.getSceneElements();
  const next = Math.max(0, ...badges(scene).map((entry) => entry.number)) + 1;
  const selected = scene.filter((element) => api.getAppState().selectedElementIds[element.id] && !element.isDeleted);
  const anchor = selected.length
    ? { x: Math.min(...selected.map((element) => element.x)) - SIZE / 2, y: Math.min(...selected.map((element) => element.y)) - SIZE / 2 }
    : (() => { const c = viewportCenter(api); return { x: c.x - SIZE / 2, y: c.y - SIZE / 2 }; })();
  // A badge beside one selected shape marks that shape, so step-by-step builds reveal them together.
  const marks = selected.length === 1 && !isBadge(selected[0]) ? selected[0].id : undefined;
  const created = skeletonToElements([badgeSkeleton(next, anchor.x, anchor.y, marks)], style);
  api.updateScene({ elements: [...scene, ...created], appState: { selectedElementIds: { [created[0].id]: true } }, captureUpdate: "IMMEDIATELY" });
  return next;
}

/** Renumbers badges 1…n in their current order. Returns whether anything changed. */
export function renumberSteps(api: ExcalidrawImperativeAPI, fontFamily: number, capture: "IMMEDIATELY" | "EVENTUALLY" = "IMMEDIATELY") {
  const scene = api.getSceneElements();
  const ordered = badges(scene).filter((entry) => entry.label).sort((a, b) => a.number - b.number);
  const replacements = new Map<string, ExcalidrawElement>();
  ordered.forEach((entry, index) => {
    const text = String(index + 1);
    if (!entry.label || entry.label.text === text) return;
    const [measured] = convertToExcalidrawElements([{ type: "text", x: 0, y: 0, text, fontSize: entry.label.fontSize, fontFamily } as never]);
    replacements.set(entry.label.id, newElementWith(entry.label, {
      text, originalText: text, width: measured.width, height: measured.height,
      x: entry.badge.x + entry.badge.width / 2 - measured.width / 2, y: entry.badge.y + entry.badge.height / 2 - measured.height / 2,
    }));
  });
  if (!replacements.size) return false;
  api.updateScene({ elements: scene.map((element) => replacements.get(element.id) ?? element), captureUpdate: capture });
  return true;
}

/** Badges every shape reachable from `start` along bound arrows, in breadth-first order. Replaces earlier flow badges. */
export function numberFlow(api: ExcalidrawImperativeAPI, start: ExcalidrawElement, style: InsertStyle) {
  const scene = api.getSceneElements();
  const arrows = scene.filter((element) => element.type === "arrow" && !element.isDeleted) as unknown as ExcalidrawArrowElement[];
  const order: string[] = [];
  const queue = [start.id];
  const seen = new Set(queue);
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const arrow of arrows) {
      if (arrow.startBinding?.elementId !== id || !arrow.endBinding) continue;
      const next = arrow.endBinding.elementId;
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  const flowBadges = new Set(scene.filter((element) => isBadge(element) && (element.customData as StepData).stepFor).map((element) => element.id));
  const kept = scene.map((element) => (flowBadges.has(element.id) || (element.type === "text" && element.containerId && flowBadges.has(element.containerId))
    ? newElementWith(element, { isDeleted: true }) : element));
  const created = order.flatMap((id, index) => {
    const node = scene.find((element) => element.id === id);
    return node ? skeletonToElements([badgeSkeleton(index + 1, node.x - SIZE / 2, node.y - SIZE / 2, id)], style) : [];
  });
  api.updateScene({ elements: [...kept, ...created], captureUpdate: "IMMEDIATELY" });
  return order.length;
}
