"use client";

// Options for exporting frames as a PDF or a ZIP of PNGs.

import { useState } from "react";
import { FileDown, FileStack } from "@/icons";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { exportFrames, exportPages } from "@/lib/frameExport";
import type { FrameExportOptions } from "@/lib/frameExport";
import { readPref, writePref } from "@/lib/preferences";
import { Button, Dialog, Segmented, Switch } from "./ui";
import styles from "./ExportFramesDialog.module.css";
import type { Notify } from "./Toasts";

const AUTHOR_KEY = "forgeboard-export-author";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  api: ExcalidrawImperativeAPI | null;
  boardName: string;
  dark: boolean;
  notify: Notify;
};

/** Mounted only while open, so each opening starts from the board's current frames. */
export function ExportFramesDialog(props: Props) {
  return props.open && props.api ? <ExportFramesContent {...props} api={props.api} /> : null;
}

function ExportFramesContent({ open, onOpenChange, api, boardName, dark, notify }: Props & { api: ExcalidrawImperativeAPI }) {
  const [format, setFormat] = useState<FrameExportOptions["format"]>("pdf");
  const [titleBlock, setTitleBlock] = useState(true);
  const [legend, setLegend] = useState(true);
  const [darkPages, setDarkPages] = useState(dark);
  const [author, setAuthor] = useState(() => readPref(AUTHOR_KEY) ?? "");
  const [busy, setBusy] = useState(false);
  const [pages] = useState(() => {
    const list = exportPages(api.getSceneElements());
    return { count: list.length, frames: Boolean(list[0]?.frame) };
  });

  const run = async () => {
    setBusy(true);
    writePref(AUTHOR_KEY, author.trim());
    try {
      notify(await exportFrames(api, { format, boardName, titleBlock, author, legend, dark: darkPages }));
      onOpenChange(false);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Export failed.", { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog icon={<FileStack size={16} />}
      open={open}
      onOpenChange={onOpenChange}
      title="Export frames"
      description={pages.frames
        ? `${pages.count} frame${pages.count === 1 ? "" : "s"} on this board, in reading order (top to bottom, left to right).`
        : "This board has no frames, so the whole board becomes one page. Draw frames (F) to split it into pages."}
      width={480}
      footer={(
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" disabled={busy} onClick={() => void run()}><FileDown size={14} />{busy ? "Exporting…" : `Export ${format === "pdf" ? "PDF" : "ZIP"}`}</Button>
        </>
      )}
    >
      <div className={styles.rows}>
        <div className={styles.row}>
          <span className={styles.label} id="export-format">Format</span>
          <Segmented label="Format" value={format} onChange={setFormat} options={[{ value: "pdf", label: "PDF" }, { value: "zip", label: "PNGs in a ZIP" }]} />
        </div>
        <div className={styles.row}>
          <span className={styles.label}><strong>Title block</strong><small>Board name, page, author, and date along the bottom</small></span>
          <Switch checked={titleBlock} onChange={setTitleBlock} label="Title block" />
        </div>
        {titleBlock && (
          <label className={styles.row}>
            <span className={styles.label}>Author</span>
            <input className={styles.input} value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Optional" maxLength={60} />
          </label>
        )}
        <div className={styles.row}>
          <span className={styles.label}><strong>Legend</strong><small>Icons and connector styles used on each page</small></span>
          <Switch checked={legend} onChange={setLegend} label="Legend" />
        </div>
        <div className={styles.row}>
          <span className={styles.label}><strong>Dark pages</strong><small>Export on a dark background</small></span>
          <Switch checked={darkPages} onChange={setDarkPages} label="Dark pages" />
        </div>
      </div>
    </Dialog>
  );
}
