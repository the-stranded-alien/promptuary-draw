// Finding text on the board: labels, free text, and frame names. Pure, so it's unit-tested.

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

export type FindOptions = { matchCase: boolean; wholeWord: boolean };
export type Match = { id: string; kind: "text" | "frame"; text: string; count: number };

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function findPattern(query: string, options: FindOptions) {
  if (!query) return null;
  const source = options.wholeWord ? `(?<![\\p{L}\\p{N}_])${escape(query)}(?![\\p{L}\\p{N}_])` : escape(query);
  return new RegExp(source, `gu${options.matchCase ? "" : "i"}`);
}

/** The text an element shows: the unwrapped text for text elements, the name for frames. */
export function searchableText(element: ExcalidrawElement): { kind: "text" | "frame"; text: string } | null {
  if (element.isDeleted) return null;
  if (element.type === "text") {
    const text = element as ExcalidrawElement & { originalText?: string; text: string };
    return { kind: "text", text: text.originalText ?? text.text };
  }
  if (element.type === "frame" || element.type === "magicframe") {
    const name = (element as ExcalidrawElement & { name: string | null }).name;
    return name ? { kind: "frame", text: name } : null;
  }
  return null;
}

/** Matching elements in reading order (top to bottom, then left to right). */
export function findMatches(elements: readonly ExcalidrawElement[], query: string, options: FindOptions): Match[] {
  const pattern = findPattern(query, options);
  if (!pattern) return [];
  const byId = new Map(elements.map((element) => [element.id, element]));
  const anchor = (element: ExcalidrawElement) => {
    const container = (element as { containerId?: string | null }).containerId;
    return (container && byId.get(container)) || element;
  };
  return elements
    .flatMap((element) => {
      const found = searchableText(element);
      if (!found) return [];
      const count = found.text.match(pattern)?.length ?? 0;
      return count ? [{ id: element.id, kind: found.kind, text: found.text, count, at: anchor(element) }] : [];
    })
    .sort((a, b) => a.at.y - b.at.y || a.at.x - b.at.x)
    .map((match): Match => ({ id: match.id, kind: match.kind, text: match.text, count: match.count }));
}

export function replaceText(text: string, query: string, replacement: string, options: FindOptions) {
  const pattern = findPattern(query, options);
  return pattern ? text.replace(pattern, () => replacement) : text;
}
