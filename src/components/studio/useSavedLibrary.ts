"use client";

import { useCallback, useMemo, useState } from "react";
import type { ExcalidrawImperativeAPI, LibraryItems } from "@excalidraw/excalidraw/types";
import { downloadTextFile } from "@/lib/diagramFormats";
import { BUILT_IN_SHAPE_IDS } from "@/lib/libraryCatalog";
import type { ShapeItem } from "@/lib/libraryCatalog";
import { LIBRARY_EXTENSION, exportLibraryFile, folderNames, mergeLibraryItems, moveItem, parseLibraryFile } from "@/lib/libraryFile";
import type { LibraryMeta } from "@/lib/libraryFile";
import { PREF_KEYS, readJsonPref, writePref } from "@/lib/preferences";
import type { Notify } from "./Toasts";

export function loadSavedLibrary(): LibraryItems {
  const parsed = readJsonPref<unknown[]>(PREF_KEYS.libraryItems, [], Array.isArray);
  // Earlier versions stored the built-in shapes here too; keep only user items.
  return (parsed as LibraryItems).filter((item) => item && typeof item === "object" && Array.isArray(item.elements) && !BUILT_IN_SHAPE_IDS.has(item.id));
}

const isMeta = (value: unknown): value is LibraryMeta => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const loadMeta = () => readJsonPref<LibraryMeta>(PREF_KEYS.libraryMeta, {}, isMeta);

/** The user's saved shapes. The engine's library holds them; this mirrors it for the panel. */
export function useSavedLibrary(apiRef: React.RefObject<ExcalidrawImperativeAPI | null>, notify: Notify) {
  const [savedLibrary, setSavedLibrary] = useState<LibraryItems>(loadSavedLibrary);
  const [meta, setMetaState] = useState<LibraryMeta>(loadMeta);

  const setMeta = useCallback((update: (current: LibraryMeta) => LibraryMeta) => {
    setMetaState((current) => {
      const next = update(current);
      writePref(PREF_KEYS.libraryMeta, JSON.stringify(next));
      return next;
    });
  }, []);

  const savedShapes = useMemo<ShapeItem[]>(() => savedLibrary.map((item, index) => ({
    id: item.id, elements: item.elements, custom: true,
    section: meta[item.id]?.folder ?? "Saved",
    name: item.name || `Saved item ${savedLibrary.length - index}`,
  })), [meta, savedLibrary]);

  const folders = useMemo(() => folderNames(savedLibrary, meta), [meta, savedLibrary]);

  const onLibraryChange = useCallback((items: LibraryItems) => {
    const userItems = items.filter((item) => !BUILT_IN_SHAPE_IDS.has(item.id));
    setSavedLibrary(userItems);
    writePref(PREF_KEYS.libraryItems, JSON.stringify(userItems));
  }, []);

  /** Replaces the user's items in the engine library, leaving built-in shapes alone. */
  const replaceUserItems = useCallback((update: (userItems: LibraryItems) => LibraryItems) => {
    void apiRef.current?.updateLibrary({
      libraryItems: (items) => [...items.filter((item) => BUILT_IN_SHAPE_IDS.has(item.id)), ...update(items.filter((item) => !BUILT_IN_SHAPE_IDS.has(item.id)))],
    });
  }, [apiRef]);

  const saveSelection = useCallback(() => {
    const editor = apiRef.current;
    if (!editor) return;
    const selectedIds = editor.getAppState().selectedElementIds;
    const selected = editor.getSceneElements().filter((element) => selectedIds[element.id]);
    if (!selected.length) {
      notify("Select shapes on the canvas first.");
      return;
    }
    const boundText = editor.getSceneElements().filter((element) => element.type === "text" && element.containerId && selectedIds[element.containerId] && !selectedIds[element.id]);
    void editor.updateLibrary({
      libraryItems: [{ id: crypto.randomUUID(), status: "unpublished", created: Date.now(), elements: [...selected, ...boundText] }],
      merge: true,
      openLibraryMenu: false,
    });
    notify("Saved to your library");
  }, [apiRef, notify]);

  const removeSaved = useCallback((id: string) => {
    const index = savedLibrary.findIndex((item) => item.id === id);
    const item = savedLibrary[index];
    const itemMeta = meta[id];
    replaceUserItems((items) => items.filter((item) => item.id !== id));
    setMeta((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    if (item) notify(`Removed “${item.name || "a saved item"}”`, { action: { label: "Undo", run: () => {
      replaceUserItems((items) => (items.some((entry) => entry.id === id) ? items : [...items.slice(0, index), item, ...items.slice(index)]));
      if (itemMeta) setMeta((current) => ({ ...current, [id]: itemMeta }));
    } } });
  }, [meta, notify, replaceUserItems, savedLibrary, setMeta]);

  /** Reads the library again after another tab changed it, or after a restore. */
  const reload = useCallback(() => {
    replaceUserItems(() => loadSavedLibrary());
    setMetaState(loadMeta());
  }, [replaceUserItems]);

  const renameSaved = useCallback((id: string, name: string) => {
    replaceUserItems((items) => items.map((item) => (item.id === id ? { ...item, name: name.trim() || undefined } : item)));
  }, [replaceUserItems]);

  const setFolder = useCallback((id: string, folder: string) => {
    const trimmed = folder.trim();
    setMeta((current) => ({ ...current, [id]: trimmed ? { folder: trimmed } : {} }));
  }, [setMeta]);

  const moveSaved = useCallback((id: string, toIndex: number) => {
    replaceUserItems((items) => moveItem(items, items.findIndex((item) => item.id === id), toIndex));
  }, [replaceUserItems]);

  const exportLibrary = useCallback(() => {
    if (!savedLibrary.length) {
      notify("Your library is empty.");
      return;
    }
    downloadTextFile(`promptuary-draw-library-${new Date().toLocaleDateString("en-CA")}${LIBRARY_EXTENSION}`, exportLibraryFile(savedLibrary, meta), "application/json");
    notify(`Exported ${savedLibrary.length} saved item${savedLibrary.length === 1 ? "" : "s"}.`);
  }, [meta, notify, savedLibrary]);

  const importLibrary = useCallback(async (file: File) => {
    try {
      const parsed = parseLibraryFile(await file.text());
      const { added, updated } = mergeLibraryItems(savedLibrary, parsed.items);
      replaceUserItems((items) => mergeLibraryItems(items, parsed.items).items);
      setMeta((current) => ({ ...current, ...parsed.meta }));
      notify(`Imported ${added} new item${added === 1 ? "" : "s"}${updated ? ` and updated ${updated}` : ""}.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Couldn't import this library.", { tone: "error" });
    }
  }, [notify, replaceUserItems, savedLibrary, setMeta]);

  return { savedShapes, folders, onLibraryChange, saveSelection, removeSaved, renameSaved, setFolder, moveSaved, reload, exportLibrary, importLibrary };
}

export type SavedLibraryController = ReturnType<typeof useSavedLibrary>;
