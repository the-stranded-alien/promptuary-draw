"use client";

// Generate: text to diagram plus the sequence, ER, table, mind map, and timeline generators.
// Type or paste on the left, see a live preview on the right, then insert editable elements.

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarRange, GitCommitHorizontal, Network, Rows3, Sparkles, Table2, Type } from "@/icons";
import { exportToSvg } from "@excalidraw/excalidraw";
import type { BinaryFiles } from "@excalidraw/excalidraw/types";
import { insertGenerated, resolveIconSources, skeletonToElements } from "@/lib/canvas";
import type { InsertStyle } from "@/lib/canvas";
import { GENERATORS, GENERATORS_BY_ID } from "@/lib/generators";
import type { Generated, GeneratorId, IconLookup } from "@/lib/generators";
import { makeIconLookup } from "@/lib/iconLookup";
import type { ThemeBase } from "@/lib/preferences";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Button, Dialog, Segmented } from "./ui";
import styles from "./GenerateDialog.module.css";
import type { Notify, ToastAction } from "./Toasts";

const ICONS: Record<GeneratorId, React.ReactNode> = {
  text: <Type size={15} />, sequence: <GitCommitHorizontal size={15} />, erd: <Rows3 size={15} />,
  table: <Table2 size={15} />, mindmap: <Network size={15} />, timeline: <CalendarRange size={15} />,
};
const DRAFT_KEY = "forgeboard-generate-drafts";

function loadDrafts(): Partial<Record<GeneratorId, string>> {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}"); } catch { return {}; }
}

export function GenerateDialog({ open, onOpenChange, initial, api, style, theme, techLogos, notify, undoAction }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: GeneratorId;
  api: ExcalidrawImperativeAPI;
  style: InsertStyle;
  theme: ThemeBase;
  techLogos: boolean;
  notify: Notify;
  undoAction: ToastAction;
}) {
  const [kind, setKind] = useState<GeneratorId>(initial);
  const [drafts, setDrafts] = useState<Partial<Record<GeneratorId, string>>>(loadDrafts);
  const [layout, setLayout] = useState<"balanced" | "right">("balanced");
  const [lookup, setLookup] = useState<{ source: string; fn: IconLookup } | null>(null);
  const [preview, setPreview] = useState<{ svg: string; for: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastOpen, setLastOpen] = useState(open);
  if (open !== lastOpen) { setLastOpen(open); if (open) setKind(initial); }

  const generator = GENERATORS_BY_ID.get(kind)!;
  const source = drafts[kind] ?? generator.example;
  const setSource = (value: string) => setDrafts((current) => {
    const next = { ...current, [kind]: value };
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
    return next;
  });

  // Icons need the generic (and maybe tech) pack, so build the lookup asynchronously, debounced.
  useEffect(() => {
    if (!open || kind !== "text") return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void makeIconLookup(source, techLogos).then((fn) => { if (!cancelled) setLookup({ source, fn }); });
    }, 200);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [open, kind, source, techLogos]);

  const result: Generated = useMemo(
    () => generator.run(source, { iconFor: lookup?.fn, mindMapLayout: layout }),
    [generator, source, lookup, layout],
  );
  const resultKey = `${kind}|${layout}|${source}|${lookup ? "icons" : "plain"}|${style.roughness}|${style.fontFamily}|${theme}`;

  const latest = useRef(resultKey);
  useEffect(() => {
    latest.current = resultKey;
    if (!open || !result.items.length) return;
    const timer = window.setTimeout(async () => {
      try {
        const { items, files } = await resolveIconSources(result.items);
        const elements = skeletonToElements(items, style);
        const svg = await exportToSvg({
          elements,
          files: Object.fromEntries(files.map((file) => [file.id, file])) as BinaryFiles,
          appState: { exportBackground: false, exportWithDarkMode: theme === "dark", viewBackgroundColor: "transparent" },
          exportPadding: 12,
          skipInliningFonts: true,
        });
        svg.removeAttribute("width");
        svg.removeAttribute("height");
        if (latest.current === resultKey) setPreview({ svg: new XMLSerializer().serializeToString(svg), for: resultKey });
      } catch {
        if (latest.current === resultKey) setPreview(null);
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [open, result, resultKey, style, theme]);

  const insert = async () => {
    if (!result.items.length) return;
    setBusy(true);
    try {
      await insertGenerated(api, result.items, style);
      onOpenChange(false);
      notify(`Inserted ${generator.label.toLowerCase()}: ${result.summary}`, { tone: "success", action: undoAction });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Couldn't insert the diagram.", { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const stale = !preview || preview.for !== resultKey;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      icon={<Sparkles size={16} />}
      title="Generate a diagram"
      description="Write or paste text and get editable shapes and connectors."
      width={1080}
      footer={(
        <>
          <span className={styles.status} role="status">{result.summary}</span>
          <Button variant="ghost" onClick={() => setSource(generator.example)}>Show example</Button>
          <Button variant="primary" onClick={() => void insert()} disabled={!result.items.length || busy}>Insert</Button>
        </>
      )}
    >
      <div className={styles.layout}>
        <nav className={styles.rail} aria-label="Diagram type">
          {GENERATORS.map((entry) => (
            <button key={entry.id} type="button" className={styles.railItem} aria-pressed={entry.id === kind} onClick={() => setKind(entry.id)}>
              {ICONS[entry.id]}{entry.label}
            </button>
          ))}
        </nav>
        <div className={styles.editor}>
          <p className={styles.help}>{generator.description}</p>
          <textarea
            className={styles.source}
            value={source}
            onChange={(event) => setSource(event.target.value)}
            spellCheck={false}
            aria-label={`${generator.label} source`}
            onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void insert(); } }}
          />
          {kind === "mindmap" && (
            <Segmented<"balanced" | "right"> label="Mind map layout" value={layout} onChange={setLayout}
              options={[{ value: "balanced", label: "Balanced" }, { value: "right", label: "Right" }]} />
          )}
          {result.warnings.length > 0 && (
            <ul className={styles.warnings}>{result.warnings.slice(0, 4).map((warning) => <li key={warning}>{warning}</li>)}</ul>
          )}
          <p className={styles.hint}><kbd>⌘</kbd> <kbd>Enter</kbd> inserts</p>
        </div>
        <div className={styles.preview} aria-label="Preview" role="img" data-stale={stale || undefined}>
          {result.items.length && preview ? <div className={styles.svg} dangerouslySetInnerHTML={{ __html: preview.svg }} /> : <p className={styles.empty}>{result.summary}</p>}
        </div>
      </div>
    </Dialog>
  );
}
