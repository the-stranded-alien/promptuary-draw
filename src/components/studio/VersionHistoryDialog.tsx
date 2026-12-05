"use client";

// Timeline of a board's saved versions with thumbnails, preview, restore, and named checkpoints.

import { useMemo, useState } from "react";
import { Bookmark, Clock3, History, RotateCcw, Trash2 } from "@/icons";
import type { BoardSnapshot, LocalBoard } from "@/lib/localWorkspace";
import type { ThemeBase } from "@/lib/preferences";
import { SceneThumb } from "./SceneThumb";
import { Button, Dialog, IconButton } from "./ui";
import styles from "./VersionHistoryDialog.module.css";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  board?: LocalBoard;
  base: ThemeBase;
  onSave: (name: string) => Promise<void>;
  onRestore: (updatedAt: number) => Promise<void>;
  onDelete: (updatedAt: number) => Promise<void>;
};

const CURRENT = -1;
const when = (time: number) => {
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const date = new Date(time);
  const sameDay = new Date().toDateString() === date.toDateString();
  return sameDay ? `Today, ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
};

export function VersionHistoryDialog({ open, onOpenChange, board, base, onSave, onRestore, onDelete }: Props) {
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<number>(CURRENT);
  const [busy, setBusy] = useState(false);
  const versions = useMemo<BoardSnapshot[]>(() => [...(board?.snapshots ?? [])].sort((a, b) => b.updatedAt - a.updatedAt), [board?.snapshots]);
  const current = selected === CURRENT ? null : versions.find((version) => version.updatedAt === selected) ?? null;
  const previewScene = current?.scene ?? board?.scene ?? "";
  const previewKey = current ? `${board?.id}-v-${current.updatedAt}` : `${board?.id}-${board?.updatedAt}`;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try { await action(); } finally { setBusy(false); }
  };

  return (
    <Dialog icon={<History size={16} />}
      open={open}
      onOpenChange={(next) => { onOpenChange(next); if (!next) setSelected(CURRENT); }}
      title="Version history"
      description={board ? `Versions of “${board.name}”, saved in this browser. Promptuary Draw keeps automatic versions every few minutes while you work, plus any you name.` : undefined}
      width={860}
    >
      <form className={styles.saveRow} onSubmit={(event) => { event.preventDefault(); void run(async () => { await onSave(name); setName(""); }); }}>
        <Bookmark size={15} aria-hidden />
        <input className={styles.input} value={name} onChange={(event) => setName(event.target.value)} placeholder="Name this version, e.g. “Reviewed with security”" aria-label="Version name" maxLength={80} />
        <Button type="submit" disabled={busy}>Save version</Button>
      </form>
      <div className={styles.layout}>
        <ol className={styles.timeline} aria-label="Versions">
          <li>
            <button type="button" className={styles.entry} aria-current={selected === CURRENT || undefined} onClick={() => setSelected(CURRENT)}>
              <span className={styles.dot} data-kind="current" />
              <span className={styles.entryText}><strong>Current board</strong><small>{board ? when(board.updatedAt) : ""}</small></span>
            </button>
          </li>
          {versions.map((version) => (
            <li key={version.updatedAt}>
              <button type="button" className={styles.entry} aria-current={selected === version.updatedAt || undefined} onClick={() => setSelected(version.updatedAt)}>
                <span className={styles.dot} data-kind={version.name ? "named" : "auto"} />
                <span className={styles.entryText}>
                  <strong>{version.name ?? "Automatic version"}</strong>
                  <small>{when(version.updatedAt)}</small>
                </span>
              </button>
            </li>
          ))}
          {!versions.length && <li className={styles.none}><Clock3 size={14} />No earlier versions yet.</li>}
        </ol>
        <div className={styles.preview}>
          <div className={styles.frame}>
            {open && board && <SceneThumb scene={previewScene} cacheKey={previewKey} theme={base} label={current ? `Preview of ${current.name ?? "automatic version"}` : "Preview of the current board"} />}
          </div>
          <div className={styles.previewBar}>
            <span className={styles.previewLabel}>
              <History size={14} aria-hidden />
              {current ? `${current.name ?? "Automatic version"} · ${new Date(current.updatedAt).toLocaleString()}` : "Current board"}
            </span>
            {current && (
              <>
                <IconButton label="Delete this version" disabled={busy} onClick={() => void run(async () => { await onDelete(current.updatedAt); setSelected(CURRENT); })}><Trash2 size={15} /></IconButton>
                <Button disabled={busy} onClick={() => void run(async () => { await onRestore(current.updatedAt); setSelected(CURRENT); onOpenChange(false); })}><RotateCcw size={14} />Restore this version</Button>
              </>
            )}
          </div>
          {current && <p className={styles.hint}>Restoring keeps the current board as a version, so you can switch back.</p>}
        </div>
      </div>
    </Dialog>
  );
}
