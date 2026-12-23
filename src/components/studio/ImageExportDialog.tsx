"use client";

// Image export: choose what (board, selection, or a frame), the format, scale, and background,
// with a live preview. Download or copy to the clipboard. "Animated" exports connector flow
// as an animated SVG, a GIF or a WebM video (lib/animatedExport.ts).

import { useEffect, useMemo, useState } from "react";
import { ClipboardCopy, FileDown, FileImage } from "@/icons";
import { getCommonBounds } from "@excalidraw/excalidraw";
import { animatedCost, downloadAnimated, GIF_BUDGET } from "@/lib/animatedExport";
import type { AnimatedFormat, AnimatedOptions } from "@/lib/animatedExport";
import { animatedSvgOverlay, exportTransform, flowItems } from "@/lib/flow";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { frameTitle, orderedFrames } from "@/lib/frames";
import { copyImage, downloadImage, renderSvg, scopeContent } from "@/lib/imageExport";
import type { ImageOptions, ImageScope } from "@/lib/imageExport";
import { Button, Dialog, Segmented, Switch } from "./ui";
import styles from "./ImageExportDialog.module.css";
import type { Notify } from "./Toasts";

export type ImageExportRequest = { format: ImageOptions["format"] | "animated"; scope?: ImageScope };
type ScopeKind = ImageScope["kind"];

export function ImageExportDialog({ request, onClose, api, boardName, dark, notify }: {
  request: ImageExportRequest | null; onClose: () => void; api: ExcalidrawImperativeAPI | null; boardName: string; dark: boolean; notify: Notify;
}) {
  return request && api ? <Content request={request} onClose={onClose} api={api} boardName={boardName} dark={dark} notify={notify} /> : null;
}

function Content({ request, onClose, api, boardName, dark, notify }: { request: ImageExportRequest; onClose: () => void; api: ExcalidrawImperativeAPI; boardName: string; dark: boolean; notify: Notify }) {
  const frames = useMemo(() => orderedFrames(api.getSceneElements()), [api]);
  const hasSelection = useMemo(() => Object.values(api.getAppState().selectedElementIds).some(Boolean), [api]);
  const [format, setFormat] = useState(request.format);
  const [scopeKind, setScopeKind] = useState<ScopeKind>(request.scope?.kind ?? (hasSelection ? "selection" : "board"));
  const [frameId, setFrameId] = useState(request.scope?.kind === "frame" ? request.scope.id : frames[0]?.id ?? "");
  const [scale, setScale] = useState<ImageOptions["scale"]>(2);
  const [transparent, setTransparent] = useState(false);
  const [darkImage, setDarkImage] = useState(dark);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [animated, setAnimated] = useState<Omit<AnimatedOptions, "transparent" | "dark">>({ format: "gif", duration: 4, fps: 20, scale: 1, loop: true });
  const isAnimated = format === "animated";

  const scope: ImageScope = scopeKind === "frame" ? { kind: "frame", id: frameId } : { kind: scopeKind };
  const options: ImageOptions = { format: format === "animated" ? "svg" : format, scale, transparent, dark: darkImage };
  const animatedOptions: AnimatedOptions = { ...animated, transparent: animated.format === "gif" ? false : transparent, dark: darkImage };
  const cost = isAnimated ? animatedCost(api, scope, animatedOptions) : null;
  const heavy = Boolean(cost && animated.format === "gif" && cost.width * cost.height * cost.frames > GIF_BUDGET);
  const count = scopeContent(api, scope).elements.length;
  const scopeKey = JSON.stringify(scope);

  useEffect(() => {
    let cancelled = false;
    const parsed = JSON.parse(scopeKey) as ImageScope;
    renderSvg(api, parsed, { format: "svg", scale: 1, transparent, dark: darkImage }, false)
      .then((svg) => {
        svg.removeAttribute("width"); svg.removeAttribute("height");
        let markup = new XMLSerializer().serializeToString(svg);
        if (isAnimated) {
          // Preview the flow too: the same overlay the animated SVG export adds.
          const { elements, frame } = scopeContent(api, parsed);
          const items = flowItems(elements);
          if (items.length) {
            const [minX, minY] = getCommonBounds(frame ? [frame] : elements);
            const accent = getComputedStyle(document.documentElement).getPropertyValue("--fb-accent").trim() || "#d41a75";
            markup = markup.replace(/<\/svg>\s*$/, `${animatedSvgOverlay(items, exportTransform(minX, minY, frame ? 0 : 24, 1), accent, darkImage)}</svg>`);
          }
        }
        if (!cancelled) setPreview(markup);
      })
      .catch(() => { if (!cancelled) setPreview(""); });
    return () => { cancelled = true; };
  }, [api, scopeKey, transparent, darkImage, isAnimated]);

  const run = async (action: "download" | "copy") => {
    setBusy(true);
    try {
      if (isAnimated) {
        setProgress(0);
        notify(await downloadAnimated(api, scope, animatedOptions, boardName, setProgress), { tone: "success" });
      } else {
        notify(action === "copy" ? await copyImage(api, scope, options) : await downloadImage(api, scope, options, boardName), { tone: "success" });
      }
      onClose();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Export failed.", { tone: "error" });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const scopes: { value: ScopeKind; label: string }[] = [
    { value: "board", label: "Whole board" },
    ...(hasSelection ? [{ value: "selection" as const, label: "Selection" }] : []),
    ...(frames.length ? [{ value: "frame" as const, label: "One frame" }] : []),
  ];

  return (
    <Dialog
      open onOpenChange={(open) => !open && onClose()} icon={<FileImage size={16} />} title={isAnimated ? "Export animation" : "Export image"} width={720}
      description="PNG for slides and documents, SVG for crisp scaling, Animated for connector flow. SVG files embed their fonts."
      footer={(
        <>
          {progress !== null && <span className={styles.progress} role="status">{animated.format === "webm" ? "Recording" : "Rendering"} {Math.round(progress * 100)}%</span>}
          {!isAnimated && <Button variant="ghost" disabled={busy || !count} onClick={() => void run("copy")}><ClipboardCopy size={14} />Copy {format.toUpperCase()}</Button>}
          <Button variant="primary" disabled={busy || !count || (isAnimated && !cost?.flows)} onClick={() => void run("download")}>
            <FileDown size={14} />Download {isAnimated ? (animated.format === "svg" ? "animated SVG" : animated.format.toUpperCase()) : format.toUpperCase()}
          </Button>
        </>
      )}
    >
      <div className={styles.layout}>
        <div className={styles.rows}>
          <div className={styles.row}>
            <span className={styles.label}>Format</span>
            <Segmented label="Format" value={format} onChange={setFormat} options={[{ value: "png", label: "PNG" }, { value: "svg", label: "SVG" }, { value: "animated", label: "Animated" }]} />
          </div>
          <div className={styles.row}>
            <span className={styles.label}>Export</span>
            <Segmented label="What to export" value={scopeKind} onChange={setScopeKind} options={scopes} />
          </div>
          {scopeKind === "frame" && (
            <label className={styles.row}>
              <span className={styles.label}>Frame</span>
              <select className={styles.select} value={frameId} onChange={(event) => setFrameId(event.target.value)}>
                {frames.map((frame, index) => <option key={frame.id} value={frame.id}>{frameTitle(frame, index)}</option>)}
              </select>
            </label>
          )}
          {isAnimated && (
            <>
              <div className={styles.row}>
                <span className={styles.label}><strong>Animation</strong><small>{animated.format === "svg" ? "Small, sharp, plays in browsers" : animated.format === "gif" ? "Plays everywhere, larger file" : "Video for slides and social posts"}</small></span>
                <Segmented label="Animation format" value={animated.format} onChange={(value: AnimatedFormat) => setAnimated((current) => ({ ...current, format: value }))}
                  options={[{ value: "svg", label: "SVG" }, { value: "gif", label: "GIF" }, { value: "webm", label: "WebM" }]} />
              </div>
              {animated.format !== "svg" && (
                <>
                  <div className={styles.row}>
                    <span className={styles.label}>Duration</span>
                    <Segmented label="Duration" value={String(animated.duration) as "2" | "4" | "8"} onChange={(value) => setAnimated((current) => ({ ...current, duration: Number(value) }))}
                      options={[{ value: "2", label: "2 s" }, { value: "4", label: "4 s" }, { value: "8", label: "8 s" }]} />
                  </div>
                  <div className={styles.row}>
                    <span className={styles.label}>Frame rate</span>
                    <Segmented label="Frame rate" value={String(animated.fps) as "12" | "20" | "30"} onChange={(value) => setAnimated((current) => ({ ...current, fps: Number(value) as AnimatedOptions["fps"] }))}
                      options={[{ value: "12", label: "12" }, { value: "20", label: "20" }, { value: "30", label: "30" }]} />
                  </div>
                  <div className={styles.row}>
                    <span className={styles.label}>Scale</span>
                    <Segmented label="Animation scale" value={String(animated.scale) as "1" | "2"} onChange={(value) => setAnimated((current) => ({ ...current, scale: Number(value) as 1 | 2 }))}
                      options={[{ value: "1", label: "1×" }, { value: "2", label: "2×" }]} />
                  </div>
                </>
              )}
              {animated.format === "gif" && (
                <div className={styles.row}>
                  <span className={styles.label}><strong>Loop</strong><small>Off plays once and stops</small></span>
                  <Switch checked={animated.loop} onChange={(loop) => setAnimated((current) => ({ ...current, loop }))} label="Loop the GIF" />
                </div>
              )}
              <p className={styles.note} data-warn={heavy || !cost?.flows || undefined}>
                {!cost?.flows ? "No animated connectors here. Select an arrow and choose Flow first."
                  : `${cost.flows} animated connector${cost.flows === 1 ? "" : "s"}${animated.format === "svg" ? "" : ` · ${cost.width}×${cost.height} · ${cost.frames} frames`}.${heavy ? " This GIF will be large and slow: try 1×, fewer seconds, or WebM." : ""}`}
              </p>
            </>
          )}
          {format === "png" && (
            <div className={styles.row}>
              <span className={styles.label}><strong>Scale</strong><small>2× is sharp on most screens</small></span>
              <Segmented label="Scale" value={String(scale) as "1" | "2" | "4"} onChange={(value) => setScale(Number(value) as ImageOptions["scale"])}
                options={[{ value: "1", label: "1×" }, { value: "2", label: "2×" }, { value: "4", label: "4×" }]} />
            </div>
          )}
          <div className={styles.row} hidden={isAnimated && animated.format === "gif"}>
            <span className={styles.label}><strong>Transparent background</strong><small>For placing on coloured slides</small></span>
            <Switch checked={transparent} onChange={setTransparent} label="Transparent background" />
          </div>
          <div className={styles.row}>
            <span className={styles.label}><strong>Dark</strong><small>Light lines on a dark background</small></span>
            <Switch checked={darkImage} onChange={setDarkImage} label="Dark image" />
          </div>
        </div>
        <div className={styles.preview} data-transparent={transparent || undefined} aria-label="Preview" role="img">
          {preview ? <div className={styles.svg} dangerouslySetInnerHTML={{ __html: preview }} /> : <p>{count ? "Rendering…" : "Nothing to export."}</p>}
        </div>
      </div>
    </Dialog>
  );
}
