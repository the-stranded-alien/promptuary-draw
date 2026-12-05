"use client";

import { useCallback, useState } from "react";
import type { DragPayload } from "@/lib/canvas";
import { PREF_KEYS, isStringArray, readJsonPref, writePref } from "@/lib/preferences";
import type { Usage } from "@/lib/ranking";

const RECENT_LIMIT = 40;
const USAGE_KEY = "forgeboard-usage";

/**
 * One key per library item. Cloud and pack icon ids are already unique ("aws-…", "tech:…"),
 * and stay bare so favorites saved before other kinds existed keep working.
 */
export const itemKey = (payload: DragPayload | { kind: "style"; id: string }) =>
  payload.kind === "icon" || payload.kind === "pack-icon" ? payload.id : `${payload.kind}:${payload.id}`;

const isUsage = (value: unknown): value is Usage => Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** Favorites, recents, and use counts for every kind of library item, kept on this device. */
export function useIconPrefs() {
  const [favorites, setFavorites] = useState<string[]>(() => readJsonPref(PREF_KEYS.favoriteIcons, [], isStringArray));
  const [recents, setRecents] = useState<string[]>(() => readJsonPref(PREF_KEYS.recentIcons, [], isStringArray));
  const [usage, setUsage] = useState<Usage>(() => readJsonPref(USAGE_KEY, {}, isUsage));

  const toggleFavorite = useCallback((key: string) => {
    setFavorites((current) => {
      const next = current.includes(key) ? current.filter((entry) => entry !== key) : [key, ...current];
      writePref(PREF_KEYS.favoriteIcons, JSON.stringify(next));
      return next;
    });
  }, []);

  const pushRecent = useCallback((key: string) => {
    setRecents((current) => {
      const next = [key, ...current.filter((entry) => entry !== key)].slice(0, RECENT_LIMIT);
      writePref(PREF_KEYS.recentIcons, JSON.stringify(next));
      return next;
    });
    setUsage((current) => {
      const next = { ...current, [key]: (current[key] ?? 0) + 1 };
      writePref(USAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  /** Re-reads every list, e.g. after restoring a backup. */
  const reload = useCallback(() => {
    setFavorites(readJsonPref(PREF_KEYS.favoriteIcons, [], isStringArray));
    setRecents(readJsonPref(PREF_KEYS.recentIcons, [], isStringArray));
    setUsage(readJsonPref(USAGE_KEY, {}, isUsage));
  }, []);

  return { favorites, recents, usage, toggleFavorite, pushRecent, reload };
}
