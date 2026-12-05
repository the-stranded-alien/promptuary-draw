// Animated export (plan 5, M4): connector flow as an animated SVG, a GIF (gifenc, MIT,
// loaded only when used) or a WebM video (MediaRecorder). Everything runs in the browser.

import { exportToCanvas, getCommonBounds } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { downloadBlob, exportBackgroundColor, slug } from "@/lib/fileIO";
import { animatedSvgOverlay, drawFlows, exportTransform, flowItems } from "@/lib/flow";
import { renderSvg, scopeContent } from "@/lib/imageExport";
import type { ImageScope } from "@/lib/imageExport";

export type AnimatedFormat = "svg" | "gif" | "webm";
export type AnimatedOptions = {
  format: AnimatedFormat;
  /** Seconds of animation (GIF and WebM). */
  duration: number;
  fps: 12 | 20 | 30;
  scale: 1 | 2;
  /** GIF only: loop forever, or play once. */
  loop: boolean;
  transparent: boolean;
  dark: boolean;
};

/** Pixels × frames above which a GIF gets slow and large. */
export const GIF_BUDGET = 1600 * 1000 * 90;

const accent = () => (typeof document === "undefined" ? "" : getComputedStyle(document.documentElement).getPropertyValue("--fb-accent").trim()) || "#d41a75";

function prepare(api: ExcalidrawImperativeAPI, scope: ImageScope) {
  const { elements, frame, name } = scopeContent(api, scope);
  if (!elements.length) throw new Error(scope.kind === "selection" ? "Select something to export first." : "There's nothing to export.");
  const items = flowItems(elements);
  if (!items.length) throw new Error("No animated connectors here. Select an arrow and choose Flow first.");
  const [minX, minY] = getCommonBounds(frame ? [frame] : elements);
  return { elements, frame, name, items, minX, minY, padding: frame ? 0 : 24 };
}

/** Width × height × frames, to warn before a heavy GIF. */
export function animatedCost(api: ExcalidrawImperativeAPI, scope: ImageScope, options: AnimatedOptions) {
  const { elements, frame } = scopeContent(api, scope);
  if (!elements.length) return { width: 0, height: 0, frames: 0, flows: 0 };
  const [minX, minY, maxX, maxY] = getCommonBounds(frame ? [frame] : elements);
  const pad = frame ? 0 : 48;
  return { width: Math.round((maxX - minX + pad) * options.scale), height: Math.round((maxY - minY + pad) * options.scale), frames: Math.round(options.duration * options.fps), flows: flowItems(elements).length };
}

async function baseCanvas(api: ExcalidrawImperativeAPI, scope: ImageScope, options: AnimatedOptions, solid: boolean) {
  const { elements, frame } = scopeContent(api, scope);
  return exportToCanvas({
    elements, exportingFrame: frame, files: api.getFiles(), exportPadding: frame ? 0 : 24,
    appState: { ...api.getAppState(), exportBackground: solid || !options.transparent, exportWithDarkMode: options.dark, viewBackgroundColor: options.dark ? "#121212" : exportBackgroundColor(api), exportScale: options.scale },
    getDimensions: (width: number, height: number) => ({ width: width * options.scale, height: height * options.scale, scale: options.scale }),
  } as Parameters<typeof exportToCanvas>[0]);
}

const fileBase = (boardName: string, name: string) => [slug(boardName), name && slug(name)].filter(Boolean).join("-");

/** Renders and downloads; returns the message for the toast. `onProgress` gets 0–1. */
export async function downloadAnimated(api: ExcalidrawImperativeAPI, scope: ImageScope, options: AnimatedOptions, boardName: string, onProgress?: (value: number) => void) {
  const plan = prepare(api, scope);
  const base = fileBase(boardName, plan.name);

  if (options.format === "svg") {
    const svg = await renderSvg(api, scope, { format: "svg", scale: 1, transparent: options.transparent, dark: options.dark });
    const overlay = animatedSvgOverlay(plan.items, exportTransform(plan.minX, plan.minY, plan.padding, 1), accent(), options.dark);
    const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${overlay}</svg>`, "image/svg+xml");
    for (const node of Array.from(doc.documentElement.childNodes)) svg.appendChild(svg.ownerDocument.importNode(node, true));
    downloadBlob(`${base}-animated.svg`, new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
    return "Animated SVG downloaded. It plays in browsers and README files";
  }

  const solid = options.format !== "webm" || !options.transparent;
  const still = await baseCanvas(api, scope, options, options.format === "gif" || solid);
  const canvas = document.createElement("canvas");
  canvas.width = still.width; canvas.height = still.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: options.format === "gif" })!;
  const t = exportTransform(plan.minX, plan.minY, plan.padding, options.scale);
  const frames = Math.max(1, Math.round(options.duration * options.fps));
  const paint = (seconds: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(still, 0, 0);
    drawFlows(ctx, plan.items, seconds, t, { accent: accent(), dark: options.dark });
  };

  if (options.format === "gif") {
    const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
    const gif = GIFEncoder();
    const delay = Math.round(1000 / options.fps);
    for (let i = 0; i < frames; i++) {
      paint(i / options.fps);
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const palette = quantize(data, 256);
      gif.writeFrame(applyPalette(data, palette), canvas.width, canvas.height, { palette, delay, repeat: options.loop ? 0 : -1 });
      onProgress?.((i + 1) / frames);
      // Yield so the dialog stays responsive and shows progress.
      if (i % 3 === 2) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    gif.finish();
    downloadBlob(`${base}.gif`, new Blob([gif.bytes() as BlobPart], { type: "image/gif" }));
    return `GIF downloaded (${frames} frames)`;
  }

  // WebM: record the canvas in real time.
  if (typeof MediaRecorder === "undefined" || !canvas.captureStream) throw new Error("This browser can't record video. Try GIF or animated SVG.");
  const type = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((candidate) => MediaRecorder.isTypeSupported(candidate));
  if (!type) throw new Error("This browser can't record WebM. Try GIF or animated SVG.");
  const stream = canvas.captureStream(options.fps);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
  const done = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
  paint(0);
  recorder.start();
  const started = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const seconds = (performance.now() - started) / 1000;
      paint(seconds);
      onProgress?.(Math.min(1, seconds / options.duration));
      if (seconds >= options.duration) resolve();
      else setTimeout(tick, 1000 / options.fps);
    };
    tick();
  });
  recorder.stop();
  stream.getTracks().forEach((track) => track.stop());
  await done;
  downloadBlob(`${base}.webm`, new Blob(chunks, { type: "video/webm" }));
  return `WebM video downloaded (${options.duration} s)`;
}
