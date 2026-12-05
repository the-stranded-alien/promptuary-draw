// Step-by-step builds (plan 5, M2): reveal a diagram in order while presenting.
// Order comes from numbered step badges, from frame order, or from a custom order
// stored in customData.buildStep. Pure functions; the presenter applies them.

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { orderedFrames } from "@/lib/frames";

export type BuildMode = "steps" | "frames" | "custom";
export const BUILD_MODES: { id: BuildMode; label: string; hint: string }[] = [
  { id: "steps", label: "Numbered steps", hint: "Each numbered badge and the shape it marks appear in turn." },
  { id: "frames", label: "Frame order", hint: "Each frame appears with everything inside it." },
  { id: "custom", label: "Custom order", hint: "Select items on the canvas, then add them as the next step." },
];

export type BuildPlan = {
  /** Element ids revealed at each step, in order. */
  steps: string[][];
  /** Elements visible from the start (not part of any step). */
  always: Set<string>;
};

type Data = { stepBadge?: boolean; stepFor?: string; buildStep?: number };
const data = (element: ExcalidrawElement) => (element.customData ?? {}) as Data;
const live = (elements: readonly ExcalidrawElement[]) => elements.filter((element) => !element.isDeleted);

export const buildStepOf = (element: ExcalidrawElement): number | null => {
  const value = data(element).buildStep;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

/** Which build modes have something to reveal on this board. */
export function availableBuildModes(elements: readonly ExcalidrawElement[]): BuildMode[] {
  const all = live(elements);
  const modes: BuildMode[] = [];
  if (all.some((element) => data(element).stepBadge)) modes.push("steps");
  if (orderedFrames(all).length > 1) modes.push("frames");
  if (all.some((element) => buildStepOf(element) !== null)) modes.push("custom");
  return modes;
}

/** The mode a board uses by default: custom if set, then numbered steps, then none. */
export function defaultBuildMode(elements: readonly ExcalidrawElement[]): BuildMode | null {
  const modes = availableBuildModes(elements);
  return modes.includes("custom") ? "custom" : modes.includes("steps") ? "steps" : null;
}

/** Adds bound text, frame contents and grouped siblings to a set of ids. */
function expand(ids: Set<string>, all: ExcalidrawElement[]) {
  let grew = true;
  while (grew) {
    grew = false;
    for (const element of all) {
      if (ids.has(element.id)) continue;
      const container = (element as { containerId?: string | null }).containerId;
      const inGroup = element.groupIds.some((group) => all.some((other) => ids.has(other.id) && other.groupIds.includes(group)));
      if ((container && ids.has(container)) || (element.frameId && ids.has(element.frameId)) || inGroup) {
        ids.add(element.id);
        grew = true;
      }
    }
  }
}

const bindingOf = (element: ExcalidrawElement, end: "startBinding" | "endBinding") =>
  ((element as unknown as Record<string, { elementId?: string } | null>)[end])?.elementId ?? null;

/** Splits the board into reveal steps for a mode. */
export function buildPlan(elements: readonly ExcalidrawElement[], mode: BuildMode): BuildPlan {
  const all = live(elements);
  const seeds: Set<string>[] = [];

  if (mode === "frames") {
    for (const frame of orderedFrames(all)) seeds.push(new Set([frame.id]));
  } else if (mode === "steps") {
    const entries = all.filter((element) => data(element).stepBadge).map((badge) => {
      const label = all.find((element) => (element as { containerId?: string | null }).containerId === badge.id) as { text?: string } | undefined;
      return { badge, number: Number(label?.text) || 0 };
    }).sort((a, b) => a.number - b.number);
    for (const { badge } of entries) {
      const ids = new Set([badge.id]);
      const target = data(badge).stepFor;
      if (target && all.some((element) => element.id === target)) ids.add(target);
      seeds.push(ids);
    }
  } else {
    const byStep = new Map<number, Set<string>>();
    for (const element of all) {
      const step = buildStepOf(element);
      if (step === null) continue;
      if (!byStep.has(step)) byStep.set(step, new Set());
      byStep.get(step)!.add(element.id);
    }
    for (const step of [...byStep.keys()].sort((a, b) => a - b)) seeds.push(byStep.get(step)!);
  }

  const assigned = new Set<string>();
  const steps = seeds.map((seed) => {
    const ids = new Set([...seed].filter((id) => !assigned.has(id)));
    expand(ids, all);
    for (const id of [...ids]) { if (assigned.has(id)) ids.delete(id); else assigned.add(id); }
    return ids;
  });

  // Connectors that weren't placed appear once both of their ends are on screen.
  const stepIndex = new Map<string, number>();
  steps.forEach((ids, index) => ids.forEach((id) => stepIndex.set(id, index)));
  for (const element of all) {
    if (assigned.has(element.id) || (element.type !== "arrow" && element.type !== "line")) continue;
    const ends = [bindingOf(element, "startBinding"), bindingOf(element, "endBinding")].filter((id): id is string => Boolean(id));
    const placed = ends.map((id) => stepIndex.get(id)).filter((index): index is number => index !== undefined);
    if (!placed.length) continue;
    const index = Math.max(...placed);
    const ids = new Set([element.id]);
    expand(ids, all);
    ids.forEach((id) => { if (!assigned.has(id)) { steps[index].add(id); assigned.add(id); } });
  }

  const always = new Set(all.filter((element) => !assigned.has(element.id)).map((element) => element.id));
  return { steps: steps.filter((ids) => ids.size).map((ids) => [...ids]), always };
}

/** customData for an element added to (or removed from) the custom build order. */
export function withBuildStep(element: ExcalidrawElement, step: number | null): Record<string, unknown> {
  const next = { ...(element.customData ?? {}) } as Record<string, unknown>;
  if (step === null) delete next.buildStep;
  else next.buildStep = step;
  return next;
}

/** The next free custom step number. */
export const nextBuildStep = (elements: readonly ExcalidrawElement[]) =>
  Math.max(0, ...live(elements).map((element) => buildStepOf(element) ?? 0)) + 1;
