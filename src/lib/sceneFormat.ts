// The Promptuary Draw save format (plan 6, Q2). Every saved scene carries `pdrawFormat`,
// and older saves are brought up to date by the migrations below, in order, on load.
// Scenes from 0.x have no marker and count as format 0.

import { dedupeFiles } from "@/lib/fileIds";

export const SCENE_FORMAT = 1;

type SceneData = { pdrawFormat?: number; elements?: unknown[]; files?: Record<string, { id: string; dataURL: string }>; [key: string]: unknown };
type Migration = (scene: SceneData) => SceneData;

/** MIGRATIONS[n] upgrades format n to n + 1. */
const MIGRATIONS: Migration[] = [
  // 0 → 1: 0.x boards stored one copy of an icon per insert. Keep one per content.
  (scene) => {
    if (!Array.isArray(scene.elements) || !scene.files || typeof scene.files !== "object") return scene;
    const { elements, files } = dedupeFiles(scene.elements as { type: string; fileId?: string | null }[], scene.files);
    return { ...scene, elements, files };
  },
];

/** Upgrades parsed scene data to the current format. Never downgrades a newer file. */
export function migrateScene<T extends object>(input: T): T & { pdrawFormat: number } {
  let scene = { ...(input as SceneData) };
  const from = typeof scene.pdrawFormat === "number" && scene.pdrawFormat >= 0 ? Math.floor(scene.pdrawFormat) : 0;
  for (let version = from; version < SCENE_FORMAT; version++) scene = MIGRATIONS[version](scene);
  return { ...scene, pdrawFormat: Math.max(from, SCENE_FORMAT) } as T & { pdrawFormat: number };
}

/** True when a file was saved by a newer version of the app. */
export const isNewerFormat = (input: object) => typeof (input as SceneData).pdrawFormat === "number" && (input as SceneData).pdrawFormat! > SCENE_FORMAT;

/** Adds the format marker to serialized scene JSON without re-parsing it. */
export const markScene = (json: string) => (json.startsWith("{") ? `{"pdrawFormat":${SCENE_FORMAT},${json.slice(1).replace(/^\s*/, "")}` : json);
