"use client";

// Presents the board full screen, frame by frame, or step by step when the board has a
// build (plan 5, M2–M3). Keyboard navigation, a laser pointer, and slide, fade or zoom
// transitions. Builds hide elements with display-only scene updates (never captured in
// history, never saved: Studio pauses autosave while presenting) and restore them on exit.

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pointer, X } from "@/icons";
import { CaptureUpdateAction, newElementWith } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { buildPlan } from "@/lib/build";
import type { BuildMode } from "@/lib/build";
import { arrowPath, pathLength, subPath, viewportTransform } from "@/lib/flow";
import { frameTitle, orderedFrames } from "@/lib/frames";
import { Menu, MenuCheckItem, MenuLabel } from "./ui";
import styles from "./Presentation.module.css";

export type Transition = "zoom" | "slide" | "fade";
export const TRANSITIONS: { id: Transition; label: string }[] = [
  { id: "zoom", label: "Zoom" }, { id: "slide", label: "Slide" }, { id: "fade", label: "Fade" },
];
const TRANSITION_KEY = "forgeboard-present-transition";

type Slide = { target: ExcalidrawElement | null; title: string; reveal?: string[] };
type ViewState = Pick<AppState, "scrollX" | "scrollY" | "zoom">;

const readTransition = (): Transition => {
  try { const value = localStorage.getItem(TRANSITION_KEY); return value === "slide" || value === "fade" ? value : "zoom"; } catch { return "zoom"; }
};
const ease = (t: number) => 1 - (1 - t) ** 3;

export function Presentation({ api, boardName, onExit, startFrameId, build, reduceMotion }: {
  api: ExcalidrawImperativeAPI;
  boardName: string;
  onExit: () => void;
  startFrameId?: string;
  /** Present step by step with this build mode. */
  build?: BuildMode | null;
  reduceMotion: boolean;
}) {
  const [slides] = useState<Slide[]>(() => {
    const elements = api.getSceneElements();
    if (build) {
      const plan = buildPlan(elements, build);
      const frames = build === "frames" ? orderedFrames(elements) : [];
      if (plan.steps.length) {
        return [
          ...(plan.always.size ? [{ target: null, title: boardName, reveal: [] }] : []),
          ...plan.steps.map((reveal, index) => ({ target: frames[index] ?? null, title: frames[index] ? frameTitle(frames[index], index) : `Step ${index + 1} of ${plan.steps.length}`, reveal })),
        ];
      }
    }
    const frames = orderedFrames(elements);
    return frames.length ? frames.map((frame, index) => ({ target: frame, title: frameTitle(frame, index) })) : [{ target: null, title: boardName }];
  });
  const building = slides.some((slide) => slide.reveal);
  const [index, setIndex] = useState(() => Math.max(0, slides.findIndex((slide) => slide.target?.id === startFrameId)));
  const [laser, setLaser] = useState(false);
  const [idle, setIdle] = useState(false);
  const [transition, setTransition] = useState<Transition>(readTransition);
  const [fading, setFading] = useState(false);
  const saved = useRef<Pick<AppState, "scrollX" | "scrollY" | "zoom" | "viewModeEnabled" | "zenModeEnabled" | "frameRendering"> | null>(null);
  const opacity = useRef(new Map<string, number>());
  const shown = useRef(-1);
  const revealCanvas = useRef<HTMLCanvasElement>(null);
  const animation = useRef(0);
  const exitRef = useRef(onExit);
  useEffect(() => { exitRef.current = onExit; }, [onExit]);

  // ── Builds: hide, reveal, restore (display only) ─────────────────────────
  const setOpacity = useCallback((values: Map<string, number>) => {
    if (!values.size) return;
    api.updateScene({
      elements: api.getSceneElements().map((element) => (values.has(element.id) ? newElementWith(element, { opacity: values.get(element.id)! }) : element)),
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  }, [api]);

  const drawReveal = useCallback((arrows: ExcalidrawElement[], nodes: ExcalidrawElement[], progress: number) => {
    const canvas = revealCanvas.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const state = api.getAppState();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = state.width * dpr; canvas.height = state.height * dpr;
    canvas.style.left = `${state.offsetLeft}px`; canvas.style.top = `${state.offsetTop}px`;
    canvas.style.width = `${state.width}px`; canvas.style.height = `${state.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, state.width, state.height);
    if (progress >= 1) return;
    const t = viewportTransform(state.scrollX, state.scrollY, state.zoom.value);
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--fb-accent").trim() || "#d41a75";
    // Highlight what the step touches: a soft accent ring that fades out.
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.globalAlpha = 0.55 * (1 - progress);
    for (const node of nodes) {
      const pad = 8;
      ctx.beginPath();
      ctx.roundRect((node.x - pad) * t.scale + t.offsetX, (node.y - pad) * t.scale + t.offsetY, (node.width + pad * 2) * t.scale, (node.height + pad * 2) * t.scale, 10 * t.scale);
      ctx.stroke();
    }
    // Draw each new arrow along its path.
    ctx.globalAlpha = 1; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const arrow of arrows) {
      const path = arrowPath(arrow);
      const part = subPath(path, 0, pathLength(path) * Math.min(1, progress * 1.6));
      if (part.length < 2) continue;
      ctx.strokeStyle = arrow.strokeColor; ctx.lineWidth = Math.max(1.5, arrow.strokeWidth * t.scale);
      ctx.beginPath();
      part.forEach(([x, y], i) => (i ? ctx.lineTo(x * t.scale + t.offsetX, y * t.scale + t.offsetY) : ctx.moveTo(x * t.scale + t.offsetX, y * t.scale + t.offsetY)));
      ctx.stroke();
    }
  }, [api]);

  const showBuild = useCallback((target: number) => {
    if (!building) return;
    cancelAnimationFrame(animation.current);
    const from = shown.current;
    shown.current = target;
    const appear: ExcalidrawElement[] = [];
    const hide = new Map<string, number>();
    const byId = new Map(api.getSceneElements().map((element) => [element.id, element]));
    slides.forEach((slide, i) => slide.reveal?.forEach((id) => {
      const full = opacity.current.get(id);
      if (full === undefined) return;
      const element = byId.get(id);
      if (i > target) hide.set(id, 0);
      else if (i === target && from >= 0 && target > from && element) appear.push(element); // animate in
      else hide.set(id, full); // earlier steps (or a jump) appear at once
    }));
    setOpacity(hide);
    if (!appear.length) { drawReveal([], [], 1); return; }
    if (reduceMotion) { setOpacity(new Map(appear.map((element) => [element.id, opacity.current.get(element.id)!]))); return; }
    const arrows = appear.filter((element) => element.type === "arrow" || element.type === "line");
    const nodes = appear.filter((element) => element.type !== "arrow" && element.type !== "line" && element.type !== "text");
    const started = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - started) / 700);
      const fade = ease(Math.min(1, progress / 0.45));
      const values = new Map<string, number>();
      for (const element of appear) {
        const full = opacity.current.get(element.id)!;
        const isLine = element.type === "arrow" || element.type === "line";
        values.set(element.id, isLine ? (progress >= 0.62 ? full : 0) : Math.round(full * fade));
      }
      setOpacity(values);
      drawReveal(arrows, nodes, progress);
      if (progress < 1) animation.current = requestAnimationFrame(step);
    };
    animation.current = requestAnimationFrame(step);
  }, [api, building, drawReveal, reduceMotion, setOpacity, slides]);

  // ── Camera and transitions ───────────────────────────────────────────────
  const fit = useCallback((slide: Slide, animate: boolean) => {
    // During a build the camera frames the finished board, so it stays still between steps.
    const content = slide.target ? [slide.target] : api.getSceneElements().filter((element) => !element.isDeleted);
    if (!content.length) return;
    api.scrollToContent(content, { fitToViewport: true, viewportZoomFactor: slide.target ? 0.94 : 0.9, animate, duration: 320 });
  }, [api]);

  const show = useCallback((target: number, animate = true) => {
    const slide = slides[target];
    if (!slide) return;
    const before: ViewState = api.getAppState();
    const motion = animate && !reduceMotion;
    if (!motion || transition === "zoom") { fit(slide, motion); showBuild(target); return; }
    if (transition === "fade") {
      setFading(true);
      window.setTimeout(() => { fit(slide, false); showBuild(target); setFading(false); }, 180);
      return;
    }
    // Slide: settle the target zoom first, then pan there at a constant zoom.
    fit(slide, false);
    const after: ViewState = api.getAppState();
    if (Math.abs(after.scrollX - before.scrollX) < 1 && Math.abs(after.scrollY - before.scrollY) < 1) { showBuild(target); return; }
    const z = after.zoom.value;
    const w = api.getAppState().width / z;
    const h = api.getAppState().height / z;
    const startX = -(-before.scrollX + api.getAppState().width / before.zoom.value / 2) + w / 2;
    const startY = -(-before.scrollY + api.getAppState().height / before.zoom.value / 2) + h / 2;
    const started = performance.now();
    cancelAnimationFrame(animation.current);
    const step = (now: number) => {
      const t = ease(Math.min(1, (now - started) / 420));
      api.updateScene({ appState: { scrollX: startX + (after.scrollX - startX) * t, scrollY: startY + (after.scrollY - startY) * t, zoom: after.zoom }, captureUpdate: CaptureUpdateAction.NEVER });
      if (t < 1) animation.current = requestAnimationFrame(step);
      else showBuild(target);
    };
    animation.current = requestAnimationFrame(step);
  }, [api, fit, reduceMotion, showBuild, slides, transition]);

  // Enter: view mode, no chrome, frames clipped without names or outlines, build hidden.
  // Exit restores everything, including every element's opacity.
  useEffect(() => {
    const state = api.getAppState();
    saved.current = { scrollX: state.scrollX, scrollY: state.scrollY, zoom: state.zoom, viewModeEnabled: state.viewModeEnabled, zenModeEnabled: state.zenModeEnabled, frameRendering: state.frameRendering };
    api.updateScene({ appState: { viewModeEnabled: true, zenModeEnabled: true, selectedElementIds: {}, frameRendering: { enabled: true, name: false, outline: false, clip: true } } });
    const original = opacity.current;
    if (building) {
      const ids = new Set(slides.flatMap((slide) => slide.reveal ?? []));
      for (const element of api.getSceneElements()) if (ids.has(element.id)) original.set(element.id, element.opacity);
      setOpacity(new Map([...original.keys()].map((id) => [id, 0])));
    }
    document.documentElement.requestFullscreen?.().catch(() => { /* Fullscreen is optional; the chrome is hidden either way. */ });
    const restore = saved.current;
    const frame = animation;
    return () => {
      cancelAnimationFrame(frame.current);
      setOpacity(new Map(original));
      original.clear();
      api.setActiveTool({ type: "selection" });
      api.updateScene({ appState: restore });
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, [api, building, setOpacity, slides]);

  // Navigate when the slide changes (on the next frame, so state updates stay out of the effect body).
  const showRef = useRef(show);
  useEffect(() => { showRef.current = show; }, [show]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => showRef.current(index, index !== 0));
    return () => cancelAnimationFrame(frame);
  }, [index]);

  useEffect(() => {
    const onResize = () => fit(slides[index], false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fit, index, slides]);

  // Leaving fullscreen with the browser's own Esc ends the presentation too.
  useEffect(() => {
    let entered = false;
    const onChange = () => {
      if (document.fullscreenElement) entered = true;
      else if (entered) exitRef.current();
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleLaser = useCallback(() => {
    setLaser((on) => {
      api.setActiveTool({ type: on ? "hand" : "laser" });
      return !on;
    });
  }, [api]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key;
      let handled = true;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(key)) setIndex((current) => Math.min(slides.length - 1, current + 1));
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(key)) setIndex((current) => Math.max(0, current - 1));
      else if (key === "Home") setIndex(0);
      else if (key === "End") setIndex(slides.length - 1);
      else if (key === "Escape") exitRef.current();
      else if (key.toLowerCase() === "l") toggleLaser();
      else handled = false;
      if (handled) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [slides.length, toggleLaser]);

  // The controls fade out while the pointer rests.
  useEffect(() => {
    let timer = window.setTimeout(() => setIdle(true), 2500);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIdle(true), 2500);
    };
    window.addEventListener("pointermove", wake);
    return () => { window.clearTimeout(timer); window.removeEventListener("pointermove", wake); };
  }, []);

  const pickTransition = (value: Transition) => {
    setTransition(value);
    try { localStorage.setItem(TRANSITION_KEY, value); } catch { /* keep it for this session */ }
  };

  const slide = slides[index];
  return (
    <>
      <canvas ref={revealCanvas} className={styles.reveal} aria-hidden="true" />
      <div className={styles.fade} data-on={fading || undefined} aria-hidden="true" />
      <div className={styles.hud} data-idle={idle || undefined} role="toolbar" aria-label="Presentation controls">
        <button type="button" className={styles.button} onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} aria-label={building ? "Previous step" : "Previous frame"}><ChevronLeft size={18} /></button>
        <span className={styles.status} aria-live="polite">
          <strong>{index + 1} / {slides.length}</strong>
          <span>{slide.title}</span>
        </span>
        <button type="button" className={styles.button} onClick={() => setIndex(Math.min(slides.length - 1, index + 1))} disabled={index === slides.length - 1} aria-label={building ? "Next step" : "Next frame"}><ChevronRight size={18} /></button>
        <span className={styles.divider} aria-hidden />
        <Menu align="end" width={180} trigger={<button type="button" className={styles.text} aria-label={`Transition: ${transition}`} data-tooltip="Transition between slides">{TRANSITIONS.find((entry) => entry.id === transition)?.label}</button>}>
          <MenuLabel>Transition</MenuLabel>
          {TRANSITIONS.map((entry) => (
            <MenuCheckItem key={entry.id} checked={transition === entry.id} onCheckedChange={() => pickTransition(entry.id)}>{entry.label}</MenuCheckItem>
          ))}
        </Menu>
        <button type="button" className={styles.button} aria-pressed={laser} onClick={toggleLaser} aria-label="Laser pointer (L)" data-tooltip="Laser pointer (L)"><Pointer size={16} /></button>
        <button type="button" className={styles.button} onClick={onExit} aria-label="End presentation (Esc)" data-tooltip="End presentation (Esc)"><X size={18} /></button>
      </div>
    </>
  );
}
