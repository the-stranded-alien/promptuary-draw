"use client";

// Local boards: loading, autosave, switching, and backups. Boards live in
// IndexedDB with a per-board localStorage copy as a fallback.

import { useCallback, useEffect, useRef, useState } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  createBoardId, exportLocalWorkspaceBackup, importLocalWorkspaceBackup, loadLocalWorkspace,
  removeLocalBoard, saveLocalBoard, setActiveLocalBoard,
  cleanTags, getLocalBoard, listLocalBoards, pruneSnapshots, LAST_BACKUP_KEY,
} from "@/lib/localWorkspace";
import type { LocalBoard } from "@/lib/localWorkspace";
import { downloadTextFile } from "@/lib/diagramFormats";
import { isEditing, loadSceneInto, serializeScene, syncSceneInto } from "@/lib/fileIO";
import { mergeScenes } from "@/lib/sceneMerge";
import { onOtherTab } from "@/lib/tabs";
import type { Notify } from "./Toasts";

export type SaveState = { kind: "loading" | "saving" | "saved" | "error"; at?: number };

const AUTOSAVE_MS = 300;
/** How often to look again when another tab's change arrives while a shape is being drawn. */
const RETRY_MS = 400;
const localDay = () => new Date().toLocaleDateString("en-CA");
const fallbackKey = (id: string) => `forgeboard-backup-${id}`;
/** Set while the app is open; cleared when the page is hidden cleanly. Still set on load = the last tab crashed. */
const SESSION_KEY = "forgeboard-session-open";

export function useBoards(api: ExcalidrawImperativeAPI | null, notify: Notify) {
  const [boards, setBoardsState] = useState<LocalBoard[]>([]);
  const [activeId, setActiveIdState] = useState<string>("");
  const [saveState, setSaveState] = useState<SaveState>({ kind: "loading" });
  const boardsRef = useRef<LocalBoard[]>([]);
  const activeIdRef = useRef("");
  const ready = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The board as this editor last wrote it: anything else on the canvas is unsaved. */
  const lastSaved = useRef("");
  /** The board as it was last seen in storage. If storage holds something else, another tab changed it. */
  const stored = useRef("");
  const markSaved = useCallback((scene: string) => { lastSaved.current = scene; stored.current = scene; }, []);
  /** Saves run one after another, so two never compare with the same starting point. */
  const queue = useRef<Promise<void>>(Promise.resolve());
  const notifyRef = useRef(notify);
  useEffect(() => { notifyRef.current = notify; }, [notify]);
  /** While paused (presenting with a build), changes are display-only and never saved. */
  const paused = useRef(false);

  const setBoards = useCallback((next: LocalBoard[] | ((current: LocalBoard[]) => LocalBoard[])) => {
    boardsRef.current = typeof next === "function" ? next(boardsRef.current) : next;
    setBoardsState(boardsRef.current);
  }, []);
  const setActive = useCallback((id: string) => {
    activeIdRef.current = id;
    setActiveIdState(id);
    setActiveLocalBoard(id);
  }, []);

  // Initial load, once the editor is ready.
  useEffect(() => {
    if (!api) return;
    let cancelled = false;
    loadLocalWorkspace().then(({ boards: saved, activeBoardId }) => {
      if (cancelled) return;
      setBoards(saved);
      setActive(activeBoardId);
      const board = saved.find((entry) => entry.id === activeBoardId);
      markSaved(board?.scene ?? "");
      // Crash recovery: the localStorage copy is written before IndexedDB, so after a crash
      // it can hold the last changes that never reached IndexedDB.
      let crashed = false;
      try { crashed = localStorage.getItem(SESSION_KEY) === "1"; localStorage.setItem(SESSION_KEY, "1"); } catch { /* no recovery marker */ }
      let recovered = "";
      if (crashed && board) {
        try { const copy = localStorage.getItem(fallbackKey(board.id)); if (copy && copy !== board.scene) { JSON.parse(copy); recovered = copy; } } catch { recovered = ""; }
      }
      const scene = recovered || board?.scene;
      if (scene) loadSceneInto(api, scene);
      ready.current = true;
      setSaveState({ kind: "saved", at: board?.updatedAt });
      if (recovered && board) {
        const keep = (scene: string) => {
          markSaved(scene);
          void saveLocalBoard({ ...board, scene, updatedAt: Date.now() }).then((stored) => setBoards((current) => current.map((entry) => (entry.id === stored.id ? stored : entry))));
        };
        keep(recovered);
        notify("Recovered changes that weren't saved before the tab closed.", { tone: "success", action: { label: "Undo", run: () => { loadSceneInto(api, board.scene); keep(board.scene); } } });
      }
    }).catch(() => {
      if (cancelled) return;
      const scene = localStorage.getItem(fallbackKey("board-default")) ?? localStorage.getItem("draw-excalidraw-scene") ?? "";
      setBoards([{ id: "board-default", name: "Untitled board", scene, updatedAt: Date.now() }]);
      setActive("board-default");
      if (scene) loadSceneInto(api, scene);
      ready.current = true;
      setSaveState({ kind: "error" });
      notify("Browser storage is unavailable. Export a backup to keep your work.");
    });
    return () => { cancelled = true; };
  }, [api, markSaved, notify, setActive, setBoards]);

  const save = useCallback(async () => {
    if (!api || !ready.current || paused.current) return;
    let scene = serializeScene(api);
    const id = activeIdRef.current;
    if (scene === lastSaved.current) {
      setSaveState((current) => (current.kind === "saving" ? { kind: "saved", at: Date.now() } : current));
      return;
    }
    const previous = boardsRef.current.find((board) => board.id === id);
    try {
      const now = await getLocalBoard(id);
      if (now && now.scene !== stored.current) {
        // Another tab saved this board since: keep both sets of changes.
        syncSceneInto(api, mergeScenes(stored.current, scene, now.scene));
        scene = serializeScene(api);
      }
      const board: LocalBoard = { ...previous, ...now, id, name: now?.name ?? previous?.name ?? "Untitled board", scene, updatedAt: Date.now() };
      try { localStorage.setItem(fallbackKey(id), scene); } catch { /* IndexedDB is the primary store. */ }
      const saved = await saveLocalBoard(board);
      markSaved(scene);
      setBoards((current) => (current.some((entry) => entry.id === id) ? current.map((entry) => (entry.id === id ? saved : entry)) : [saved, ...current]));
      setSaveState({ kind: "saved", at: saved.updatedAt });
    } catch (error) {
      setSaveState({ kind: "error" });
      const full = error instanceof DOMException && (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED");
      notifyRef.current(full
        ? "Browser storage is full, so this change wasn't saved. Export a backup, then delete old boards or versions."
        : "Couldn't save this board. Keep the tab open and export a backup.", { tone: "error", id: "save-error" });
    }
  }, [api, markSaved, setBoards]);
  const persist = useCallback(() => (queue.current = queue.current.then(save, save)), [save]);

  /** Call on every editor change; saves after a short pause. */
  const scheduleSave = useCallback(() => {
    if (!ready.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { void persist(); }, AUTOSAVE_MS);
  }, [persist]);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    await persist();
  }, [persist]);

  // Another tab changed something: read it back, and bring it into the open board.
  useEffect(() => {
    if (!api) return;
    let retry = 0;
    let stopped = false;
    const refresh = async () => {
      window.clearTimeout(retry);
      if (!ready.current || paused.current || isEditing(api)) { retry = window.setTimeout(() => void refresh(), RETRY_MS); return; }
      const next = await listLocalBoards().catch(() => []);
      if (stopped || !next.length) return;
      const id = activeIdRef.current;
      const mine = boardsRef.current.find((board) => board.id === id);
      const theirs = next.find((board) => board.id === id);
      const unsaved = serializeScene(api) !== lastSaved.current;
      if (!theirs && mine) {
        // Deleted over there. Unsaved work here keeps it; otherwise move to another board.
        if (unsaved) { setBoards([mine, ...next]); await persist(); return; }
        setBoards(next);
        setActive(next[0].id);
        markSaved(next[0].scene);
        loadSceneInto(api, next[0].scene);
        notifyRef.current(`“${mine.name}” was deleted in another tab.`);
        return;
      }
      setBoards(next);
      if (!theirs || theirs.scene === stored.current) return;
      if (unsaved) { await persist(); return; }
      syncSceneInto(api, theirs.scene);
      stored.current = theirs.scene;
      lastSaved.current = serializeScene(api);
      setSaveState({ kind: "saved", at: theirs.updatedAt });
    };
    const off = onOtherTab((change) => { if (change === "boards") void refresh(); });
    return () => { stopped = true; window.clearTimeout(retry); off(); };
  }, [api, markSaved, persist, setActive, setBoards]);

  /** Stops (or resumes) saving. Resuming does not save by itself. */
  const pause = useCallback((on: boolean) => {
    if (on && timer.current) clearTimeout(timer.current);
    paused.current = on;
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // Save before the tab closes.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") void flush(); };
    const onLeave = () => { try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ } };
    const onShow = () => { try { localStorage.setItem(SESSION_KEY, "1"); } catch { /* ignore */ } };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("pageshow", onShow);
    };
  }, [flush]);

  const open = useCallback(async (id: string) => {
    if (!api || id === activeIdRef.current) return;
    await flush();
    const board = (await getLocalBoard(id).catch(() => undefined)) ?? boardsRef.current.find((entry) => entry.id === id);
    if (!board) return;
    setActive(id);
    markSaved(board.scene);
    loadSceneInto(api, board.scene);
    setSaveState({ kind: "saved", at: board.updatedAt });
  }, [api, flush, markSaved, setActive]);

  const create = useCallback(async (name?: string) => {
    if (!api) return;
    await flush();
    const board: LocalBoard = { id: createBoardId(), name: name?.trim() || `Untitled board ${boardsRef.current.length + 1}`, scene: "", updatedAt: Date.now() };
    await saveLocalBoard(board);
    setBoards((current) => [board, ...current]);
    setActive(board.id);
    markSaved("");
    loadSceneInto(api, "");
    setSaveState({ kind: "saved", at: board.updatedAt });
  }, [api, flush, markSaved, setActive, setBoards]);

  const rename = useCallback(async (id: string, name: string) => {
    const existing = boardsRef.current.find((board) => board.id === id);
    const trimmed = name.trim();
    if (!existing || !trimmed || trimmed === existing.name) return;
    const updated = { ...existing, name: trimmed };
    setBoards((current) => current.map((board) => (board.id === id ? updated : board)));
    await saveLocalBoard(updated);
  }, [setBoards]);

  const duplicate = useCallback(async (id: string) => {
    if (id === activeIdRef.current) await flush();
    const original = boardsRef.current.find((board) => board.id === id);
    if (!original) return;
    const copy: LocalBoard = { ...original, id: createBoardId(), name: `${original.name} copy`, updatedAt: Date.now(), snapshots: [] };
    await saveLocalBoard(copy);
    setBoards((current) => [copy, ...current]);
    notify(`Duplicated “${original.name}”`);
  }, [flush, notify, setBoards]);

  /** Puts deleted boards back exactly as they were, and opens the one that was open. */
  const putBack = useCallback(async (deleted: LocalBoard[], activate?: string) => {
    for (const board of deleted) await saveLocalBoard(board);
    setBoards((current) => [...deleted, ...current.filter((board) => !deleted.some((entry) => entry.id === board.id))].sort((a, b) => b.updatedAt - a.updatedAt));
    if (activate) await open(activate);
  }, [open, setBoards]);

  const remove = useCallback(async (id: string) => {
    if (id === activeIdRef.current) await flush();
    const board = (await getLocalBoard(id).catch(() => undefined)) ?? boardsRef.current.find((entry) => entry.id === id);
    const remaining = boardsRef.current.filter((entry) => entry.id !== id);
    if (!board || !remaining.length) return;
    const wasOpen = activeIdRef.current === id;
    if (wasOpen) await open(remaining[0].id);
    await removeLocalBoard(id);
    setBoards(remaining);
    notify(`Deleted “${board.name}”`, { duration: 0, action: { label: "Undo", run: () => void putBack([board], wasOpen ? id : undefined) } });
  }, [flush, notify, open, putBack, setBoards]);

  /** Deletes every board and starts with an empty one. */
  const removeAll = useCallback(async () => {
    if (!api) return;
    await flush();
    const deleted = await listLocalBoards();
    const wasOpen = activeIdRef.current;
    await create("My first board");
    const fresh = activeIdRef.current;
    for (const board of deleted) await removeLocalBoard(board.id);
    setBoards((current) => current.filter((board) => board.id === fresh));
    notify(`Deleted ${deleted.length} board${deleted.length === 1 ? "" : "s"}`, { duration: 0, action: { label: "Undo", run: () => void putBack(deleted, wasOpen) } });
  }, [api, create, flush, notify, putBack, setBoards]);

  /** Saves the current board as a named version. */
  const saveVersion = useCallback(async (name: string) => {
    await flush();
    const board = boardsRef.current.find((entry) => entry.id === activeIdRef.current);
    if (!board) return;
    const label = name.trim() || `Version ${new Date().toLocaleString()}`;
    const now = Date.now();
    const saved = await saveLocalBoard({ ...board, snapshots: pruneSnapshots([...(board.snapshots ?? []), { scene: board.scene, updatedAt: now, name: label }]) });
    setBoards((current) => current.map((entry) => (entry.id === board.id ? saved : entry)));
    notify(`Saved version “${label}”`);
  }, [flush, notify, setBoards]);

  /** Restores a version of the active board, keeping the current state as a version so the restore can be undone. */
  const restoreVersion = useCallback(async (updatedAt: number) => {
    await flush();
    const board = boardsRef.current.find((entry) => entry.id === activeIdRef.current);
    const snapshot = board?.snapshots?.find((entry) => entry.updatedAt === updatedAt);
    if (!board || !snapshot || !api) return;
    const now = Date.now();
    const snapshots = board.scene && board.scene !== snapshot.scene
      ? pruneSnapshots([...(board.snapshots ?? []), { scene: board.scene, updatedAt: board.updatedAt, name: `Before restoring ${snapshot.name ? `“${snapshot.name}”` : new Date(snapshot.updatedAt).toLocaleString()}` }])
      : board.snapshots ?? [];
    const saved = await saveLocalBoard({ ...board, scene: snapshot.scene, updatedAt: now, snapshots, snapshotAt: now });
    setBoards((current) => current.map((entry) => (entry.id === board.id ? saved : entry)));
    markSaved(snapshot.scene);
    loadSceneInto(api, snapshot.scene, false);
    notify(`Restored ${snapshot.name ? `“${snapshot.name}”` : `the version from ${new Date(snapshot.updatedAt).toLocaleString()}`}`);
  }, [api, flush, markSaved, notify, setBoards]);

  const deleteVersion = useCallback(async (updatedAt: number) => {
    const id = activeIdRef.current;
    const change = async (edit: (versions: NonNullable<LocalBoard["snapshots"]>) => NonNullable<LocalBoard["snapshots"]>) => {
      const board = boardsRef.current.find((entry) => entry.id === id);
      if (!board) return;
      const saved = await saveLocalBoard({ ...board, snapshots: edit(board.snapshots ?? []) });
      setBoards((current) => current.map((entry) => (entry.id === id ? saved : entry)));
    };
    const version = boardsRef.current.find((entry) => entry.id === id)?.snapshots?.find((entry) => entry.updatedAt === updatedAt);
    if (!version) return;
    await change((versions) => versions.filter((entry) => entry.updatedAt !== updatedAt));
    notify(`Deleted ${version.name ? `“${version.name}”` : "an automatic version"}`, { action: { label: "Undo", run: () => void change((versions) => pruneSnapshots([...versions, version])) } });
  }, [notify, setBoards]);

  const setTags = useCallback(async (id: string, tags: string[]) => {
    const board = boardsRef.current.find((entry) => entry.id === id);
    if (!board) return;
    const updated = { ...board, tags: cleanTags(tags) };
    setBoards((current) => current.map((entry) => (entry.id === id ? updated : entry)));
    await saveLocalBoard(updated);
  }, [setBoards]);

  const exportBackup = useCallback(async () => {
    try {
      await flush();
      const backup = await exportLocalWorkspaceBackup();
      downloadTextFile(`promptuary-draw-backup-${localDay()}.json`, JSON.stringify(backup, null, 2), "application/json");
      try { localStorage.setItem(LAST_BACKUP_KEY, String(Date.now())); } catch { /* reminder only */ }
      const icons = backup.myIcons?.length ?? 0;
      notify(`Backup downloaded (${backup.boards.length} board${backup.boards.length === 1 ? "" : "s"}${icons ? `, ${icons} icon${icons === 1 ? "" : "s"}` : ""})`, { tone: "success" });
    } catch {
      notify("Couldn't create the backup. Try again, or save each board as a .pdraw file.", { tone: "error" });
    }
  }, [flush, notify]);

  const importBackup = useCallback(async (file: File) => {
    if (!api) return;
    try {
      await flush();
      const imported = await importLocalWorkspaceBackup(await file.text());
      setBoards(imported.boards);
      setActive(imported.activeBoardId);
      const board = imported.boards.find((entry) => entry.id === imported.activeBoardId);
      markSaved(board?.scene ?? "");
      loadSceneInto(api, board?.scene ?? "");
      notify(`Restored ${imported.addedCount} board${imported.addedCount === 1 ? "" : "s"}${imported.iconCount ? ` and ${imported.iconCount} icon${imported.iconCount === 1 ? "" : "s"}` : ""} from backup`, { tone: "success" });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Couldn't read this backup.", { tone: "error" });
    }
  }, [api, flush, markSaved, notify, setActive, setBoards]);

  const activeBoard = boards.find((board) => board.id === activeId);

  return {
    boards, activeBoard, saveState, scheduleSave, open, create, rename, duplicate, remove, removeAll,
    saveVersion, restoreVersion, deleteVersion, setTags, exportBackup, importBackup, flush, pause,
  };
}

export type BoardsController = ReturnType<typeof useBoards>;
