// Saved library items: export, import, folders, and ordering. Pure functions so
// the hook and tests share them.

import type { LibraryItem, LibraryItems } from "@excalidraw/excalidraw/types";

/** Per-item extras the engine's library doesn't store. */
export type LibraryMeta = Record<string, { folder?: string }>;

export type LibraryFile = {
  format: "forgeboard-library";
  version: 1;
  exportedAt: number;
  items: { id: string; name?: string; folder?: string; created: number; elements: readonly unknown[] }[];
};

export const LIBRARY_EXTENSION = ".pdraw-library";
/** Library files saved before the rename to Promptuary Draw; still opened. */
export const LEGACY_LIBRARY_EXTENSION = ".forgeboard-library";

export function exportLibraryFile(items: LibraryItems, meta: LibraryMeta): string {
  const file: LibraryFile = {
    format: "forgeboard-library",
    version: 1,
    exportedAt: Date.now(),
    items: items.map((item) => ({
      id: item.id, created: item.created, elements: item.elements,
      ...(item.name ? { name: item.name } : {}),
      ...(meta[item.id]?.folder ? { folder: meta[item.id].folder } : {}),
    })),
  };
  return JSON.stringify(file, null, 2);
}

const isItem = (value: unknown): value is { id?: unknown; name?: unknown; folder?: unknown; created?: unknown; elements: unknown[] } =>
  Boolean(value) && typeof value === "object" && Array.isArray((value as { elements?: unknown }).elements);

/**
 * Reads a library file: Promptuary Draw's own format, or the engine's library format
 * ({ libraryItems } or the older { library: elements[][] }).
 */
export function parseLibraryFile(source: string): { items: LibraryItems; meta: LibraryMeta } {
  let data: unknown;
  try { data = JSON.parse(source); } catch { throw new Error("This library file isn't valid JSON."); }
  if (!data || typeof data !== "object") throw new Error("This isn't a library file.");
  const record = data as { format?: unknown; items?: unknown; libraryItems?: unknown; library?: unknown };
  const raw: unknown[] = record.format === "forgeboard-library" && Array.isArray(record.items) ? record.items
    : Array.isArray(record.libraryItems) ? record.libraryItems
      : Array.isArray(record.library) ? record.library.map((elements) => ({ elements }))
        : [];
  const meta: LibraryMeta = {};
  const items = raw.filter(isItem).filter((item) => item.elements.length > 0).map((item): LibraryItem => {
    const id = typeof item.id === "string" && item.id ? item.id : crypto.randomUUID();
    if (typeof item.folder === "string" && item.folder.trim()) meta[id] = { folder: item.folder.trim() };
    return {
      id, status: "unpublished",
      created: typeof item.created === "number" ? item.created : Date.now(),
      elements: item.elements as LibraryItem["elements"],
      ...(typeof item.name === "string" && item.name.trim() ? { name: item.name.trim() } : {}),
    };
  });
  if (!items.length) throw new Error("No library items were found in this file.");
  return { items, meta };
}

/** Adds incoming items; an item with an existing id replaces it in place. */
export function mergeLibraryItems(current: LibraryItems, incoming: LibraryItems): { items: LibraryItems; added: number; updated: number } {
  const byId = new Map(incoming.map((item) => [item.id, item]));
  let updated = 0;
  const kept = current.map((item) => {
    const replacement = byId.get(item.id);
    if (!replacement) return item;
    byId.delete(item.id);
    updated += 1;
    return replacement;
  });
  return { items: [...kept, ...byId.values()], added: byId.size, updated };
}

/** Moves one item to a new index. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= items.length) return [...items];
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
  return next;
}

/** Folder names in use, sorted. */
export function folderNames(items: LibraryItems, meta: LibraryMeta): string[] {
  return [...new Set(items.flatMap((item) => (meta[item.id]?.folder ? [meta[item.id].folder!] : [])))].sort((a, b) => a.localeCompare(b));
}
