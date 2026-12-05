// Diagram hygiene checks: overlapping shapes, unlabeled or dangling arrows, off-grid items,
// and icons at inconsistent sizes. Pure, so it's unit-tested; fixes live in lintFixes.ts.

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

export type LintKind = "overlap" | "dangling-arrow" | "unlabeled-arrows" | "off-grid" | "icon-size";
export type LintFinding = { id: string; kind: LintKind; message: string; relatedIds: string[]; fix: string; data?: Record<string, number> };

const SHAPES = new Set(["rectangle", "ellipse", "diamond", "image"]);
type Bindable = ExcalidrawElement & { startBinding?: { elementId: string } | null; endBinding?: { elementId: string } | null; containerId?: string | null };

const isIcon = (element: ExcalidrawElement) => element.type === "image" && Boolean((element.customData as { cloudIcon?: string; packIcon?: string } | undefined)?.cloudIcon || (element.customData as { packIcon?: string } | undefined)?.packIcon);
const sharesGroup = (a: ExcalidrawElement, b: ExcalidrawElement) => a.groupIds.some((group) => b.groupIds.includes(group));
const invisible = (element: ExcalidrawElement) => element.strokeColor === "transparent" && (element.backgroundColor === "transparent" || element.type !== "image");
const area = (element: ExcalidrawElement) => element.width * element.height;
const contains = (outer: ExcalidrawElement, inner: ExcalidrawElement) =>
  outer.x <= inner.x && outer.y <= inner.y && outer.x + outer.width >= inner.x + inner.width && outer.y + outer.height >= inner.y + inner.height;

function overlapArea(a: ExcalidrawElement, b: ExcalidrawElement) {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

export function lintDiagram(all: readonly ExcalidrawElement[], options: { gridSize?: number | null } = {}): LintFinding[] {
  const elements = all.filter((element) => !element.isDeleted);
  const findings: LintFinding[] = [];
  const label = (element: ExcalidrawElement) => {
    const text = elements.find((candidate) => (candidate as Bindable).containerId === element.id) as (ExcalidrawElement & { text?: string }) | undefined;
    return text?.text?.split("\n")[0] ?? (element.type === "image" ? "icon" : element.type);
  };

  // Overlaps: two visible shapes covering a third of the smaller one, not grouped, neither containing the other.
  const shapes = elements.filter((element) => SHAPES.has(element.type) && !invisible(element));
  for (let i = 0; i < shapes.length; i += 1) {
    for (let j = i + 1; j < shapes.length; j += 1) {
      const [a, b] = [shapes[i], shapes[j]];
      if (sharesGroup(a, b) || contains(a, b) || contains(b, a)) continue;
      if (overlapArea(a, b) > 0.33 * Math.min(area(a), area(b))) {
        findings.push({ id: `overlap-${a.id}-${b.id}`, kind: "overlap", message: `“${label(a)}” and “${label(b)}” overlap.`, relatedIds: [a.id, b.id], fix: "Nudge apart" });
      }
    }
  }

  // Arrows: dangling ends, and (as one finding) arrows without labels.
  const arrows = elements.filter((element) => element.type === "arrow") as Bindable[];
  const unlabeled: string[] = [];
  for (const arrow of arrows) {
    const ends = [arrow.startBinding, arrow.endBinding].filter(Boolean).length;
    if (ends < 2) {
      findings.push({ id: `dangling-${arrow.id}`, kind: "dangling-arrow", message: ends ? "An arrow has one end that isn't attached to anything." : "An arrow isn't attached at either end.", relatedIds: [arrow.id], fix: ends ? "Attach to nearest" : "Show" });
    } else if (!elements.some((candidate) => (candidate as Bindable).containerId === arrow.id)) {
      unlabeled.push(arrow.id);
    }
  }
  if (unlabeled.length && unlabeled.length < arrows.length) {
    findings.push({ id: "unlabeled-arrows", kind: "unlabeled-arrows", message: `${unlabeled.length} connected arrow${unlabeled.length === 1 ? " has" : "s have"} no label, while others do.`, relatedIds: unlabeled, fix: "Select them" });
  }

  // Off-grid: only when the grid is on.
  const grid = options.gridSize;
  if (grid) {
    const off = shapes.filter((element) => !element.groupIds.length && !element.frameId && (Math.abs(element.x % grid) > 0.5 || Math.abs(element.y % grid) > 0.5));
    if (off.length) findings.push({ id: "off-grid", kind: "off-grid", message: `${off.length} shape${off.length === 1 ? " is" : "s are"} off the ${grid} px grid.`, relatedIds: off.map((element) => element.id), fix: "Snap to grid", data: { grid } });
  }

  // Icon sizes: icons that differ from the most common size.
  const icons = elements.filter(isIcon);
  if (icons.length >= 3) {
    const counts = new Map<number, number>();
    for (const icon of icons) counts.set(Math.round(icon.width), (counts.get(Math.round(icon.width)) ?? 0) + 1);
    const [common, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    const odd = icons.filter((icon) => Math.round(icon.width) !== common);
    if (odd.length && count > odd.length) {
      findings.push({ id: "icon-size", kind: "icon-size", message: `${odd.length} icon${odd.length === 1 ? " differs" : "s differ"} from the usual ${common} px size.`, relatedIds: odd.map((icon) => icon.id), fix: `Resize to ${common} px`, data: { size: common } });
    }
  }
  return findings;
}
