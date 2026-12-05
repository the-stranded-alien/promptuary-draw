"use client";

// Data safety nudges (plan 6, Q2): a backup reminder after 30 days without one, and a
// storage warning before the browser's quota runs out. Both are shown at most once a
// session; dismissing the reminder snoozes it for another 30 days.

import { useEffect, useRef } from "react";
import { LAST_BACKUP_KEY } from "@/lib/localWorkspace";
import type { LocalBoard } from "@/lib/localWorkspace";
import type { Notify } from "./Toasts";

const DAY = 24 * 60 * 60 * 1000;
export const REMINDER_DAYS = 30;
const FIRST_SEEN_KEY = "forgeboard-first-seen";
const SNOOZE_KEY = "forgeboard-backup-snooze";
/** Warn when this share of the quota is used. */
export const STORAGE_WARN_AT = 0.8;

/** Whether to remind: boards with content, and no backup (or snooze) for REMINDER_DAYS. Pure, for tests. */
export function needsBackupReminder(now: number, boards: Pick<LocalBoard, "scene">[], stored: { lastBackup?: number; firstSeen?: number; snoozeUntil?: number }) {
  if (!boards.some((board) => board.scene.length > 200)) return false;
  if (stored.snoozeUntil && stored.snoozeUntil > now) return false;
  const since = stored.lastBackup ?? stored.firstSeen ?? now;
  return now - since >= REMINDER_DAYS * DAY;
}

const readNumber = (key: string) => { try { const value = Number(localStorage.getItem(key)); return Number.isFinite(value) && value > 0 ? value : undefined; } catch { return undefined; } };

export function useDataSafety(boards: LocalBoard[], loaded: boolean, notify: Notify, onBackup: () => void) {
  const done = useRef(false);
  const latest = useRef({ notify, onBackup });
  useEffect(() => { latest.current = { notify, onBackup }; }, [notify, onBackup]);

  useEffect(() => {
    if (!loaded || done.current || (typeof navigator !== "undefined" && navigator.webdriver)) return;
    done.current = true;
    const now = Date.now();
    try { if (!localStorage.getItem(FIRST_SEEN_KEY)) localStorage.setItem(FIRST_SEEN_KEY, String(now)); } catch { /* reminder needs storage */ }
    const backupNow = { label: "Back up now", run: () => latest.current.onBackup() };

    if (needsBackupReminder(now, boards, { lastBackup: readNumber(LAST_BACKUP_KEY), firstSeen: readNumber(FIRST_SEEN_KEY), snoozeUntil: readNumber(SNOOZE_KEY) })) {
      try { localStorage.setItem(SNOOZE_KEY, String(now + REMINDER_DAYS * DAY)); } catch { /* shown once */ }
      latest.current.notify("Your boards live only in this browser, and they haven't been backed up in 30 days.", { id: "backup-reminder", action: backupNow });
    }

    // Ask the browser to keep this site's storage, then check how full it is.
    void navigator.storage?.persist?.().catch(() => false);
    void navigator.storage?.estimate?.().then(({ usage = 0, quota = 0 }) => {
      if (quota && usage / quota >= STORAGE_WARN_AT) {
        latest.current.notify(`Browser storage is ${Math.round((usage / quota) * 100)}% full. Back up, then delete boards or versions you don't need.`, { id: "storage-full", tone: "error", action: backupNow });
      }
    }).catch(() => undefined);
  }, [boards, loaded]);
}
