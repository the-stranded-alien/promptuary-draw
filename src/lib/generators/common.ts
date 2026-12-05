// Shared pieces for the diagram generators. Every generator is a pure function from text to
// element skeletons, so it can be previewed, tested, and inserted through lib/canvas.ts.

import type { Skeleton } from "@/lib/shapes/kit";

/** An icon a generated node can show. `src` is loaded and embedded on insert. */
export type IconRef = { name: string; src: string; tag: Record<string, unknown> };
export type IconLookup = (hint: string) => IconRef | null;

export type Generated = {
  items: Skeleton[];
  /** One line describing what was generated, or why nothing was. */
  summary: string;
  warnings: string[];
};

export const empty = (summary: string): Generated => ({ items: [], summary, warnings: [] });

/** A group id that won't collide across separate inserts (ids are regenerated, group ids aren't). */
export const groupId = () => `gen-${Math.random().toString(36).slice(2, 10)}`;

/** Non-empty lines without comments (# or //), with their indentation kept. */
export function sourceLines(source: string) {
  return source.split(/\r?\n/).map((line) => line.replace(/\s+(#|\/\/).*$/, "").replace(/^\s*(#|\/\/).*$/, "")).filter((line) => line.trim());
}

/** Rough text width, for sizing boxes before the engine measures the text. */
export const textWidth = (value: string, fontSize: number) => Math.ceil(value.length * fontSize * 0.56);

/** Splits on `separator` outside brackets and quotes. */
export function splitOutside(value: string, separator: string) {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let current = "";
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (quote) { if (char === quote) quote = ""; current += char; continue; }
    if (char === "\"" || char === "'") { quote = char; current += char; continue; }
    if ("[({".includes(char)) depth += 1;
    if ("])}".includes(char)) depth = Math.max(0, depth - 1);
    if (!depth && value.startsWith(separator, index)) { parts.push(current); current = ""; index += separator.length - 1; continue; }
    current += char;
  }
  parts.push(current);
  return parts;
}
