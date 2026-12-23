"use client";

// Settings → Storage: space used, keeping the data, backing up, restoring, deleting every board.

import { useEffect, useState } from "react";
import { Check, Download, HardDrive, ShieldCheck, Trash2, Upload } from "@/icons";
import { LAST_BACKUP_KEY } from "@/lib/localWorkspace";
import { readPref } from "@/lib/preferences";
import type { SaveState } from "./useBoards";
import { Row } from "./SettingsRow";
import { Button, ConfirmDialog } from "./ui";
import styles from "./SettingsDialog.module.css";

const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : bytes < 1e9 ? `${(bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0)} MB` : `${(bytes / 1e9).toFixed(bytes < 1e10 ? 1 : 0)} GB`);
const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export type StorageActions = {
  saveState: SaveState;
  boardCount: number;
  onExportBackup: () => Promise<void>;
  onImportBackup: () => void;
  onDeleteAll: () => void;
};

export function StoragePanel({ saveState, boardCount, onExportBackup, onImportBackup, onDeleteAll }: StorageActions) {
  const [space, setSpace] = useState<{ used: number; quota: number } | null>(null);
  const [kept, setKept] = useState(false);
  const [message, setMessage] = useState("");
  const [asking, setAsking] = useState(false);
  const [last, setLast] = useState(() => Number(readPref(LAST_BACKUP_KEY)) || 0);
  const canKeep = typeof navigator !== "undefined" && Boolean(navigator.storage?.persist);
  const boards = `${boardCount} ${boardCount === 1 ? "board" : "boards"}`;

  useEffect(() => {
    navigator.storage?.estimate?.().then(({ usage = 0, quota = 0 }) => setSpace({ used: usage, quota })).catch(() => undefined);
    navigator.storage?.persisted?.().then(setKept).catch(() => undefined);
  }, [boardCount]);

  const keep = async () => {
    const yes = await navigator.storage.persist().catch(() => false);
    setKept(yes);
    setMessage(yes ? "" : "The browser said no for now. Browsers often agree once you install Draw or use it more. Until then, keep a backup.");
  };
  const backUp = async () => { await onExportBackup(); setLast(Number(readPref(LAST_BACKUP_KEY)) || 0); };
  const share = space?.quota ? Math.min(100, (space.used / space.quota) * 100) : 0;

  return (
    <>
      <div className={styles.callout}>
        <HardDrive size={16} />
        <p>Your boards are saved only in this browser, as you work. Nothing is uploaded. Clearing this site’s data removes them, so download a backup now and then.</p>
      </div>
      {space && (
        <div className={styles.space}>
          <p><strong>Space used</strong><span>{size(space.used)}{space.quota ? ` of ${size(space.quota)}` : ""}, including icons and the offline copy</span></p>
          <div role="progressbar" aria-label="Space used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share)}><i style={{ width: `${Math.max(1, share)}%` }} /></div>
        </div>
      )}
      <Row title={`${boards} on this device`} description={saveState.kind === "error" ? "The last change couldn't be saved." : saveState.at ? `Last saved ${new Date(saveState.at).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })}` : "Saved automatically as you work."} />
      <Row title="Keep my data" description={kept ? "The browser won’t clear your boards by itself." : canKeep ? "Browsers may clear site data when the disk is nearly full. Ask this one not to." : "This browser can’t promise to keep site data, so keep a backup."}>
        {kept ? <span className={styles.done}><Check size={14} />Protected</span> : canKeep && <Button onClick={() => void keep()}><ShieldCheck size={14} />Keep my data</Button>}
      </Row>
      <Row title="Back up" description={last ? `Last backup: ${day(last)}.` : "One file with every board and its versions, saved shapes, your icons and styles, and settings."}>
        <Button variant="primary" onClick={() => void backUp()}><Download size={14} />Back up</Button>
      </Row>
      <Row title="Restore" description="Adds the boards from a backup as copies. Nothing you have is overwritten.">
        <Button onClick={onImportBackup}><Upload size={14} />Restore…</Button>
      </Row>
      <p role="status" className={styles.result}>{message}</p>
      <Row title="Delete all boards" description="Removes every board and its versions from this browser. Your library and settings stay.">
        <Button onClick={() => setAsking(true)}><Trash2 size={14} />Delete all…</Button>
      </Row>
      <ConfirmDialog
        open={asking}
        title={`Delete ${boards}?`}
        message="Every board and its versions will be removed from this browser. You can undo it until you close the message that follows."
        confirmLabel={`Delete ${boards}`}
        extra={<Button onClick={() => void backUp()}><Download size={14} />Back up first</Button>}
        onCancel={() => setAsking(false)}
        onConfirm={() => { setAsking(false); onDeleteAll(); }}
      />
    </>
  );
}
