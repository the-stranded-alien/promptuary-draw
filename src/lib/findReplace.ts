// Replacing text across the board in one undoable step. Bound labels are re-wrapped to fit
// their containers by the engine's restore pass.

import { newElementWith, restoreElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { findMatches, replaceText } from "@/lib/findMatches";
import type { FindOptions } from "@/lib/findMatches";

/** Replaces matches in the given element ids (or every match). Returns how many occurrences changed. */
export function replaceMatches(api: ExcalidrawImperativeAPI, query: string, replacement: string, options: FindOptions, onlyIds?: string[]) {
  const scene = api.getSceneElements();
  const matches = findMatches(scene, query, options).filter((match) => !onlyIds || onlyIds.includes(match.id));
  if (!matches.length) return 0;
  const changed = new Map<string, ExcalidrawElement>();
  for (const match of matches) {
    const element = scene.find((candidate) => candidate.id === match.id)!;
    const next = replaceText(match.text, query, replacement, options);
    changed.set(element.id, match.kind === "frame"
      ? newElementWith(element as ExcalidrawElement & { name: string | null }, { name: next })
      : newElementWith(element as ExcalidrawElement & { text: string; originalText: string }, { text: next, originalText: next }));
  }
  const updated = scene.map((element) => changed.get(element.id) ?? element);
  // refreshDimensions re-measures and re-wraps text, using containers from the same list.
  const refreshed = new Map(restoreElements(updated, null, { refreshDimensions: true }).map((element) => [element.id, element]));
  api.updateScene({
    elements: updated.map((element) => (changed.has(element.id) ? refreshed.get(element.id) ?? element : element)),
    captureUpdate: "IMMEDIATELY",
  });
  return matches.reduce((sum, match) => sum + match.count, 0);
}
