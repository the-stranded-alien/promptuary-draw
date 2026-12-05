"use client";

// Canvas extras the engine lacks: a backdrop pattern that pans and zooms with the board,
// a zoom-to-fit control, and a minimap.

import { useCallback, useEffect, useRef } from "react";
import { Map as MapIcon, Maximize } from "@/icons";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { Settings } from "@/lib/preferences";
import styles from "./CanvasChrome.module.css";

const PATTERN_STEP = 24;

/** Keeps the backdrop aligned with the scene by writing its offset and scale as CSS variables. */
export function useBackdrop(api: ExcalidrawImperativeAPI | null, target: React.RefObject<HTMLElement | null>, pattern: Settings["canvasPattern"]) {
  useEffect(() => {
    const node = target.current;
    if (!api || !node || pattern === "plain") return;
    const apply = (scrollX: number, scrollY: number, zoom: number) => {
      const size = PATTERN_STEP * zoom;
      node.style.setProperty("--backdrop-size", `${size}px`);
      node.style.setProperty("--backdrop-x", `${(scrollX * zoom) % size}px`);
      node.style.setProperty("--backdrop-y", `${(scrollY * zoom) % size}px`);
    };
    const state = api.getAppState();
    apply(state.scrollX, state.scrollY, state.zoom.value);
    return api.onScrollChange((scrollX, scrollY, zoom) => apply(scrollX, scrollY, zoom.value));
  }, [api, pattern, target]);
}

export function CanvasHud({ api, minimap, onToggleMinimap, onFit }: { api: ExcalidrawImperativeAPI; minimap: boolean; onToggleMinimap: () => void; onFit: () => void }) {
  return (
    <div className={styles.hud}>
      {minimap && <Minimap api={api} />}
      <div className={styles.bar} role="toolbar" aria-label="Canvas view">
        <button type="button" className={styles.button} onClick={onFit} data-tooltip="Zoom to fit (Shift+1)" aria-label="Zoom to fit"><Maximize size={15} /></button>
        <button type="button" className={styles.button} onClick={onToggleMinimap} aria-pressed={minimap} data-tooltip="Minimap" aria-label="Minimap"><MapIcon size={15} /></button>
      </div>
    </div>
  );
}

const MAP_W = 200;
const MAP_H = 132;

type Box = { minX: number; minY: number; maxX: number; maxY: number };

/** A small overview of the board with the visible area outlined. Click or drag to move the view. */
function Minimap({ api }: { api: ExcalidrawImperativeAPI }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const layout = useRef<{ box: Box; scale: number; offsetX: number; offsetY: number } | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = MAP_W * ratio;
    canvas.height = MAP_H * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, MAP_W, MAP_H);

    const state = api.getAppState();
    const view = viewport(state);
    const elements = api.getSceneElements().filter((element) => !element.isDeleted);
    const box: Box = { ...view };
    for (const element of elements) {
      box.minX = Math.min(box.minX, element.x);
      box.minY = Math.min(box.minY, element.y);
      box.maxX = Math.max(box.maxX, element.x + element.width);
      box.maxY = Math.max(box.maxY, element.y + element.height);
    }
    const pad = 8;
    const scale = Math.min((MAP_W - pad * 2) / (box.maxX - box.minX || 1), (MAP_H - pad * 2) / (box.maxY - box.minY || 1));
    const offsetX = (MAP_W - (box.maxX - box.minX) * scale) / 2;
    const offsetY = (MAP_H - (box.maxY - box.minY) * scale) / 2;
    layout.current = { box, scale, offsetX, offsetY };
    const sx = (x: number) => offsetX + (x - box.minX) * scale;
    const sy = (y: number) => offsetY + (y - box.minY) * scale;

    const computed = getComputedStyle(canvas);
    context.fillStyle = computed.getPropertyValue("--map-shape").trim() || "#a6a1c9";
    for (const element of elements) {
      if (element.type === "arrow" || element.type === "line" || element.type === "freedraw") continue;
      context.globalAlpha = element.type === "frame" ? 0.25 : 0.7;
      context.fillRect(sx(element.x), sy(element.y), Math.max(1.5, element.width * scale), Math.max(1.5, element.height * scale));
    }
    context.globalAlpha = 1;
    context.strokeStyle = computed.getPropertyValue("--map-view").trim() || "#d41a75";
    context.lineWidth = 1.5;
    context.strokeRect(sx(view.minX), sy(view.minY), (view.maxX - view.minX) * scale, (view.maxY - view.minY) * scale);
  }, [api]);

  useEffect(() => {
    const schedule = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(draw);
    };
    schedule();
    const offChange = api.onChange(schedule);
    const offScroll = api.onScrollChange(schedule);
    return () => { cancelAnimationFrame(frame.current); offChange(); offScroll(); };
  }, [api, draw]);

  const moveTo = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const current = layout.current;
    if (!current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = current.box.minX + (event.clientX - rect.left - current.offsetX) / current.scale;
    const y = current.box.minY + (event.clientY - rect.top - current.offsetY) / current.scale;
    const state = api.getAppState();
    const zoom = state.zoom.value;
    api.updateScene({ appState: { scrollX: -(x - state.width / zoom / 2), scrollY: -(y - state.height / zoom / 2) } });
  };

  return (
    <canvas
      ref={canvasRef}
      className={styles.minimap}
      style={{ width: MAP_W, height: MAP_H }}
      aria-label="Minimap: click to move the view"
      role="img"
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); moveTo(event); }}
      onPointerMove={(event) => { if (event.buttons) moveTo(event); }}
    />
  );
}

function viewport(state: AppState): Box {
  const zoom = state.zoom.value;
  return { minX: -state.scrollX, minY: -state.scrollY, maxX: -state.scrollX + state.width / zoom, maxY: -state.scrollY + state.height / zoom };
}
