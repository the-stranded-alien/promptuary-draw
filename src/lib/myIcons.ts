// "My icons": SVG and image files people add themselves, stored on this device in IndexedDB.
// They load as the "mine" icon pack, so search, favorites, recents, and insert work as for any pack.

import { tellOtherTabs } from "@/lib/tabs";

export type MyIcon = { id: string; name: string; src: string; added: number };

const DB_NAME = "forgeboard-my-icons";
const STORE = "icons";
export const MY_ICONS_EVENT = "forgeboard-my-icons";
/** Larger files are usually photos or exports with embedded bitmaps; they make boards heavy. */
export const MAX_ICON_BYTES = 512 * 1024;
export const ACCEPTED_TYPES = ["image/svg+xml", "image/png", "image/jpeg", "image/webp", "image/gif"];

/** Refreshes the library here and in other open tabs. */
function changed() {
  window.dispatchEvent(new Event(MY_ICONS_EVENT));
  tellOtherTabs("my-icons");
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" }); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return open().then((database) => new Promise<T | undefined>((resolve, reject) => {
    const transaction = database.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => { database.close(); resolve(request ? request.result : undefined); };
    transaction.onerror = () => { database.close(); reject(transaction.error); };
  }));
}

export async function listMyIcons(): Promise<MyIcon[]> {
  if (typeof indexedDB === "undefined") return [];
  const all = (await run<MyIcon[]>("readonly", (store) => store.getAll())) ?? [];
  return all.sort((a, b) => b.added - a.added);
}

/** "aws-lambda_dark.svg" → "Aws lambda dark" */
export const nameFromFile = (file: string) => {
  const base = file.replace(/\.[a-z0-9]+$/i, "").replace(/[-_.]+/g, " ").replace(/\s+/g, " ").trim();
  return base ? base[0].toUpperCase() + base.slice(1) : "Icon";
};

const readAsDataUrl = (file: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

/** Adds the files that are images of an accepted type and size; returns what was added and what was skipped. */
export async function addMyIcons(files: File[]): Promise<{ added: MyIcon[]; skipped: string[] }> {
  const added: MyIcon[] = [];
  const skipped: string[] = [];
  for (const file of files) {
    const type = file.type || (file.name.toLowerCase().endsWith(".svg") ? "image/svg+xml" : "");
    if (!ACCEPTED_TYPES.includes(type) || file.size > MAX_ICON_BYTES) { skipped.push(file.name); continue; }
    const src = await readAsDataUrl(type === file.type ? file : new Blob([await file.arrayBuffer()], { type }));
    added.push({ id: `mine:${crypto.randomUUID()}`, name: nameFromFile(file.name), src, added: Date.now() + added.length });
  }
  if (added.length) await run("readwrite", (store) => { for (const icon of added) store.put(icon); });
  changed();
  return { added, skipped };
}

/** Removes an icon and returns it, for Undo. */
export async function removeMyIcon(id: string): Promise<MyIcon | undefined> {
  const icon = (await listMyIcons()).find((entry) => entry.id === id);
  await run("readwrite", (store) => store.delete(id));
  changed();
  return icon;
}

export async function renameMyIcon(id: string, name: string) {
  const icon = (await listMyIcons()).find((entry) => entry.id === id);
  if (!icon || !name.trim()) return;
  await run("readwrite", (store) => store.put({ ...icon, name: name.trim() }));
  changed();
}

/** Valid icons from a backup: an id, a name, and an image data URL within the size limit. */
export function cleanMyIcons(input: unknown): MyIcon[] {
  if (!Array.isArray(input)) return [];
  return input.flatMap((entry): MyIcon[] => {
    if (!entry || typeof entry !== "object") return [];
    const { id, name, src, added } = entry as Partial<MyIcon>;
    if (typeof id !== "string" || !id.startsWith("mine:") || typeof src !== "string" || !/^data:image\/(svg\+xml|png|jpeg|webp|gif)[;,]/.test(src)) return [];
    if (src.length > MAX_ICON_BYTES * 1.4) return [];
    return [{ id, name: typeof name === "string" && name.trim() ? name.trim() : "Icon", src, added: typeof added === "number" ? added : Date.now() }];
  });
}

/** Adds icons from a backup. Icons already here (same id) are kept as they are. Returns how many were added. */
export async function restoreMyIcons(icons: MyIcon[]): Promise<number> {
  if (!icons.length || typeof indexedDB === "undefined") return 0;
  const existing = new Set((await listMyIcons()).map((icon) => icon.id));
  const fresh = icons.filter((icon) => !existing.has(icon.id));
  if (fresh.length) await run("readwrite", (store) => { for (const icon of fresh) store.put(icon); });
  changed();
  return fresh.length;
}
