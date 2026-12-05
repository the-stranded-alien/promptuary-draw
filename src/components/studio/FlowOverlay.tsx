"use client";

// Draws connector flow (plan 5, M1) on a layer above the engine's canvas, synced to
// pan and zoom. It runs only while Play is on or a presentation is showing, and costs
// nothing otherwise. With reduced motion it draws a still pattern instead (M6).

import { useEffect, useRef } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { drawFlows, flowItems, viewportTransform } from "@/lib/flow";
import type { FlowItem } from "@/lib/flow";
import styles from "./FlowOverlay.module.css";

export function FlowOverlay({ api, active, reduceMotion, dark }: { api: ExcalidrawImperativeAPI; active: boolean; reduceMotion: boolean; dark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let items: FlowItem[] = [];
    let frame = 0;
    let disposed = false;
    const start = performance.now();
    const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--fb-accent").trim() || "#d41a75";

    const measure = () => {
      const state = api.getAppState();
      const dpr = window.devicePixelRatio || 1;
      const width = state.width;
      const height = state.height;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      canvas.style.left = `${state.offsetLeft}px`;
      canvas.style.top = `${state.offsetTop}px`;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const zoom = state.zoom.value;
      items = flowItems(api.getSceneElements(), { minX: -state.scrollX, minY: -state.scrollY, maxX: -state.scrollX + width / zoom, maxY: -state.scrollY + height / zoom });
      return { state, dpr };
    };

    const paint = (now: number) => {
      if (disposed) return;
      const { state, dpr } = measure();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, state.width, state.height);
      drawFlows(ctx, items, (now - start) / 1000, viewportTransform(state.scrollX, state.scrollY, state.zoom.value), { accent: accent(), still: reduceMotion, dark });
      if (!reduceMotion && items.length && !document.hidden) frame = requestAnimationFrame(paint);
    };

    const repaint = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(paint); };
    repaint();
    const offChange = api.onChange(repaint);
    const offScroll = api.onScrollChange(repaint);
    const onVisible = () => { if (!document.hidden) repaint(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("resize", repaint);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      offChange();
      offScroll();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("resize", repaint);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active, api, dark, reduceMotion]);

  return <canvas ref={canvasRef} className={styles.overlay} aria-hidden="true" data-active={active || undefined} />;
}
