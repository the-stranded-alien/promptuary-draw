import { cleanMyIcons, listMyIcons, restoreMyIcons } from "@/lib/myIcons";
import type { MyIcon } from "@/lib/myIcons";
import { tellOtherTabs } from "@/lib/tabs";

export type LocalBoard = {
  id: string;
  name: string;
  scene: string;
  updatedAt: number;
  snapshots?: BoardSnapshot[];
  snapshotAt?: number;
  tags?: string[];
};

/** A saved version of a board. Named versions are checkpoints the user made on purpose. */
export type BoardSnapshot = { scene: string; updatedAt: number; name?: string };

const AUTO_SNAPSHOTS = 10;
const NAMED_SNAPSHOTS = 30;

/** Keeps every named version (up to 30) and the 10 most recent automatic ones, oldest first. */
export function pruneSnapshots(input: BoardSnapshot[]): BoardSnapshot[] {
  // One entry per moment; a named version wins over an automatic one.
  const byTime = new Map<number, BoardSnapshot>();
  input.forEach((snapshot) => {
    const existing = byTime.get(snapshot.updatedAt);
    if (!existing || (!existing.name && snapshot.name)) byTime.set(snapshot.updatedAt, snapshot);
  });
  const snapshots = [...byTime.values()].sort((a, b) => a.updatedAt - b.updatedAt);
  const named = snapshots.filter((snapshot) => snapshot.name).slice(-NAMED_SNAPSHOTS);
  const auto = snapshots.filter((snapshot) => !snapshot.name).slice(-AUTO_SNAPSHOTS);
  return [...named, ...auto].sort((a, b) => a.updatedAt - b.updatedAt);
}

/** Normalizes tags: trimmed, lower case, unique, at most 8. */
export function cleanTags(tags: readonly string[]): string[] {
  return [...new Set(tags.map((tag) => tag.trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean))].slice(0, 8);
}

type WorkspaceDatabase = {
  boards: LocalBoard[];
  activeBoardId: string;
};

/** When the last workspace backup was downloaded (ms), for the 30-day reminder. */
export const LAST_BACKUP_KEY = "forgeboard-last-backup";

/** Backup format: 1 had boards and preferences; 2 adds your own icons. */
export const BACKUP_VERSION = 2;

export type LocalWorkspaceBackup = {
  format: "forgeboard-workspace";
  version: 1 | 2;
  /** Your own icons (version 2). */
  myIcons?: MyIcon[];
  exportedAt: number;
  activeBoardId: string;
  boards: LocalBoard[];
  preferences: Record<string, string>;
};

const DB_NAME = "forgeboard-workspace";
const DB_VERSION = 1;
const STORE_NAME = "boards";
const ACTIVE_KEY = "forgeboard-active-board";
// Read once to migrate scenes saved by the single-board version of the app.
const LEGACY_KEY = "draw-excalidraw-scene";
const DEFAULT_BOARD_ID = "board-default";
const BACKUP_PREFERENCE_KEYS = [
  "forgeboard-custom-styles",
  "forgeboard-usage",
  "forgeboard-favorite-aws-icons",
  "forgeboard-recent-aws-icons",
  "forgeboard-settings",
  "forgeboard-library-items",
  "forgeboard-library-meta",
];

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllBoards(database: IDBDatabase): Promise<LocalBoard[]> {
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve((request.result as LocalBoard[]).sort((a, b) => b.updatedAt - a.updatedAt));
    request.onerror = () => reject(request.error);
  });
}

async function writeBoards(database: IDBDatabase, boards: LocalBoard[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    boards.forEach((board) => store.put(board));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function writeOneBoard(database: IDBDatabase, board: LocalBoard): Promise<LocalBoard> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    let savedBoard: LocalBoard = board;
    const request = store.get(board.id);
    request.onsuccess = () => {
      const previous = request.result as LocalBoard | undefined;
      // The caller's list wins (it may add, rename, or remove versions); otherwise keep the stored one.
      const snapshots = [...(board.snapshots ?? previous?.snapshots ?? [])];
      const lastSnapshotAt = previous?.snapshotAt ?? previous?.updatedAt ?? board.updatedAt;
      if (previous?.scene && board.scene !== previous.scene && board.updatedAt - lastSnapshotAt >= 5 * 60 * 1000) {
        snapshots.push({ scene: previous.scene, updatedAt: previous.updatedAt });
      }
      savedBoard = {
        ...board,
        snapshots: pruneSnapshots(snapshots),
        snapshotAt: previous?.scene && board.scene !== previous.scene && board.updatedAt - lastSnapshotAt >= 5 * 60 * 1000
          ? board.updatedAt
          : lastSnapshotAt,
      };
      store.put(savedBoard);
    };
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => resolve(savedBoard);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function loadLocalWorkspace(): Promise<WorkspaceDatabase> {
  const database = await openDatabase();
  let boards = await getAllBoards(database);
  let activeBoardId = localStorage.getItem(ACTIVE_KEY) ?? boards[0]?.id ?? DEFAULT_BOARD_ID;

  if (!boards.length) {
    const legacyScene = localStorage.getItem(LEGACY_KEY) ?? "";
    const initialBoard = {
      id: DEFAULT_BOARD_ID,
      name: "My first board",
      scene: legacyScene,
      updatedAt: Date.now(),
    };
    await writeBoards(database, [initialBoard]);
    boards = [initialBoard];
    activeBoardId = initialBoard.id;
  }

  if (!boards.some((board) => board.id === activeBoardId)) activeBoardId = boards[0].id;
  localStorage.setItem(ACTIVE_KEY, activeBoardId);
  database.close();
  return { boards, activeBoardId };
}

export async function saveLocalBoard(board: LocalBoard): Promise<LocalBoard> {
  const database = await openDatabase();
  const savedBoard = await writeOneBoard(database, board);
  database.close();
  tellOtherTabs("boards");
  return savedBoard;
}

export async function removeLocalBoard(id: string): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  database.close();
  localStorage.removeItem(`forgeboard-backup-${id}`);
  tellOtherTabs("boards");
}

/** One board as it is stored now, which can be newer than what this tab last saw. */
export async function getLocalBoard(id: string): Promise<LocalBoard | undefined> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result as LocalBoard | undefined);
      request.onerror = () => reject(request.error);
    });
  } finally { database.close(); }
}

export async function listLocalBoards(): Promise<LocalBoard[]> {
  const database = await openDatabase();
  const boards = await getAllBoards(database);
  database.close();
  return boards;
}

export async function exportLocalWorkspaceBackup(): Promise<LocalWorkspaceBackup> {
  const boards = await listLocalBoards();
  const preferences: Record<string, string> = {};
  BACKUP_PREFERENCE_KEYS.forEach((key) => {
    const value = localStorage.getItem(key);
    if (value !== null) preferences[key] = value;
  });
  return {
    format: "forgeboard-workspace",
    version: BACKUP_VERSION,
    myIcons: await listMyIcons().catch(() => []),
    exportedAt: Date.now(),
    activeBoardId: localStorage.getItem(ACTIVE_KEY) ?? boards[0]?.id ?? DEFAULT_BOARD_ID,
    boards,
    preferences,
  };
}

/** Validates a backup file and returns its boards as new copies. Pure: no storage access. */
export function parseWorkspaceBackup(source: string): { backup: Partial<LocalWorkspaceBackup>; incoming: LocalBoard[]; icons: MyIcon[] } {
  let payload: unknown;
  try {
    payload = JSON.parse(source);
  } catch {
    throw new Error("This file is not valid workspace backup JSON.");
  }
  if (!payload || typeof payload !== "object") throw new Error("This file is not a Promptuary Draw workspace backup.");
  const backup = payload as Partial<LocalWorkspaceBackup>;
  if (backup.format !== "forgeboard-workspace" || (backup.version !== 1 && backup.version !== 2) || !Array.isArray(backup.boards) || !backup.boards.length) {
    throw new Error("This workspace backup is missing its format marker, version, or boards.");
  }

  const incoming = backup.boards.map((candidate, index): LocalBoard => {
    if (!candidate || typeof candidate !== "object" || typeof candidate.name !== "string" || typeof candidate.scene !== "string") {
      throw new Error(`Workspace backup contains an invalid board at position ${index + 1}.`);
    }
    if (candidate.scene) {
      let scene: unknown;
      try { scene = JSON.parse(candidate.scene); }
      catch { throw new Error(`Workspace backup contains invalid scene data for “${candidate.name}”.`); }
      if (!scene || typeof scene !== "object" || !Array.isArray((scene as { elements?: unknown }).elements)) {
        throw new Error(`Workspace backup contains unsupported scene data for “${candidate.name}”.`);
      }
    }
    const snapshots: NonNullable<LocalBoard["snapshots"]> = [];
    if (Array.isArray(candidate.snapshots)) {
      candidate.snapshots.forEach((snapshot) => {
        if (!snapshot || typeof snapshot.scene !== "string" || typeof snapshot.updatedAt !== "number") return;
        try {
          const parsed = JSON.parse(snapshot.scene) as { elements?: unknown };
          if (Array.isArray(parsed.elements)) snapshots.push({ scene: snapshot.scene, updatedAt: snapshot.updatedAt, ...(typeof snapshot.name === "string" && snapshot.name.trim() ? { name: snapshot.name.trim() } : {}) });
        } catch { /* Skip invalid recovery points while retaining the valid board. */ }
      });
    }
    return {
      id: createBoardId(),
      name: candidate.name.trim() ? `Imported · ${candidate.name.trim()}` : `Imported board ${index + 1}`,
      scene: candidate.scene,
      updatedAt: Date.now(),
      snapshots: pruneSnapshots(snapshots),
      snapshotAt: Date.now(),
      ...(Array.isArray(candidate.tags) ? { tags: cleanTags(candidate.tags.filter((tag): tag is string => typeof tag === "string")) } : {}),
    };
  });

  // Version 1 backups have no icons; version 2 icons are validated one by one.
  return { backup, incoming, icons: backup.version === 2 ? cleanMyIcons(backup.myIcons) : [] };
}

/**
 * Merges one preference from a backup with the current value. Favorites, recents, and saved
 * library items are combined so a restore never drops local data; other keys are replaced.
 * Returns the value to store, or null to leave the current value untouched.
 */
export function mergePreference(key: string, incomingValue: string, currentValue: string | null): string | null {
  if (key === "forgeboard-favorite-aws-icons" || key === "forgeboard-recent-aws-icons") {
    try {
      const incomingIds: unknown = JSON.parse(incomingValue);
      const currentIds: unknown = JSON.parse(currentValue ?? "[]");
      if (!Array.isArray(incomingIds) || !Array.isArray(currentIds)) return null;
      const merged = [...new Set([...incomingIds, ...currentIds].filter((id): id is string => typeof id === "string"))];
      return JSON.stringify(key === "forgeboard-recent-aws-icons" ? merged.slice(0, 24) : merged);
    } catch { return null; }
  }
  if (key === "forgeboard-library-items") {
    try {
      const incomingItems: unknown = JSON.parse(incomingValue);
      const currentItems: unknown = JSON.parse(currentValue ?? "[]");
      if (!Array.isArray(incomingItems) || !Array.isArray(currentItems)) return null;
      const byId = new Map<string, unknown>();
      [...currentItems, ...incomingItems].forEach((item) => {
        if (item && typeof item === "object" && typeof (item as { id?: unknown }).id === "string") byId.set((item as { id: string }).id, item);
      });
      return JSON.stringify([...byId.values()]);
    } catch { return null; }
  }
  if (key === "forgeboard-custom-styles") {
    // Checked again whenever it is read (customStyles.ts), so merging by id is enough here.
    try {
      type Styles = { presets?: { id: string }[]; kits?: { id: string }[] };
      const incoming = JSON.parse(incomingValue) as Styles;
      const current = JSON.parse(currentValue ?? "{}") as Styles;
      const merge = (theirs: { id: string }[] = [], mine: { id: string }[] = []) => [...theirs, ...mine.filter((item) => !theirs.some((entry) => entry.id === item.id))];
      return JSON.stringify({ presets: merge(incoming.presets, current.presets), kits: merge(incoming.kits, current.kits) });
    } catch { return null; }
  }
  if (key === "forgeboard-usage") {
    try {
      const incoming = JSON.parse(incomingValue) as Record<string, unknown>;
      const merged = JSON.parse(currentValue ?? "{}") as Record<string, number>;
      if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return null;
      for (const [id, count] of Object.entries(incoming)) if (typeof count === "number") merged[id] = Math.max(merged[id] ?? 0, count);
      return JSON.stringify(merged);
    } catch { return null; }
  }
  if (key === "forgeboard-library-meta") {
    try {
      const incoming: unknown = JSON.parse(incomingValue);
      const current: unknown = JSON.parse(currentValue ?? "{}");
      if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return null;
      return JSON.stringify({ ...(current && typeof current === "object" ? current : {}), ...incoming });
    } catch { return null; }
  }
  return incomingValue;
}

export async function importLocalWorkspaceBackup(source: string): Promise<{ boards: LocalBoard[]; activeBoardId: string; addedCount: number; iconCount: number }> {
  const { backup, incoming, icons } = parseWorkspaceBackup(source);
  const database = await openDatabase();
  const currentBoards = await getAllBoards(database);
  const boards = [...incoming, ...currentBoards].sort((left, right) => right.updatedAt - left.updatedAt);
  await writeBoards(database, boards);
  database.close();
  tellOtherTabs("boards");

  const oldActive = (backup.boards ?? []).findIndex((board) => board.id === backup.activeBoardId);
  const activeBoardId = incoming[oldActive >= 0 ? oldActive : 0].id;
  setActiveLocalBoard(activeBoardId);

  if (backup.preferences && typeof backup.preferences === "object") {
    BACKUP_PREFERENCE_KEYS.forEach((key) => {
      const value = backup.preferences?.[key];
      if (typeof value !== "string") return;
      const merged = mergePreference(key, value, localStorage.getItem(key));
      if (merged !== null) localStorage.setItem(key, merged);
    });
  }
  const iconCount = await restoreMyIcons(icons).catch(() => 0);
  return { boards, activeBoardId, addedCount: incoming.length, iconCount };
}

export function setActiveLocalBoard(id: string): void {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function createBoardId(): string {
  return `board-${crypto.randomUUID()}`;
}
