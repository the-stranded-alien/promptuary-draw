// Exports every frame (or the whole board) as pages of a PDF or numbered PNGs in a ZIP,
// with an optional legend panel and title block drawn onto each page.

import { exportToCanvas } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement, ExcalidrawFrameLikeElement } from "@excalidraw/excalidraw/element/types";
import { loadSvgDataUrl } from "@/lib/canvas";
import { downloadBlob, slug } from "@/lib/fileIO";
import { frameTitle, orderedFrames } from "@/lib/frames";
import { legendEntries } from "@/lib/legend";
import type { Legend } from "@/lib/legend";
import { createPdf } from "@/lib/pdf";
import type { PdfPage } from "@/lib/pdf";
import { createZip } from "@/lib/zip";

export type FrameExportOptions = {
  format: "pdf" | "zip";
  boardName: string;
  titleBlock: boolean;
  author: string;
  legend: boolean;
  dark: boolean;
};

const SCALE = 2;
const COLORS = {
  light: { page: "#ffffff", text: "#11141a", muted: "#6b7380", rule: "#e1e4e9", panel: "#f6f7f9" },
  dark: { page: "#121212", text: "#eef0f4", muted: "#9aa1ad", rule: "#2b2f36", panel: "#1b1d22" },
};

/** The pages an export will contain: one per frame, or the whole board when there are no frames. */
export function exportPages(elements: readonly ExcalidrawElement[]): { frame: ExcalidrawFrameLikeElement | null; title: string; members: ExcalidrawElement[] }[] {
  const live = elements.filter((element) => !element.isDeleted);
  const frames = orderedFrames(live);
  if (!frames.length) return [{ frame: null, title: "", members: live }];
  return frames.map((frame, index) => ({ frame, title: frameTitle(frame, index), members: live.filter((element) => element.frameId === frame.id) }));
}

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error("Couldn't load an icon for the legend."));
  image.src = src;
});

const toBytes = async (canvas: HTMLCanvasElement, type: string, quality?: number) => {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new Error("Couldn't render a page.");
  return new Uint8Array(await blob.arrayBuffer());
};

async function compose(diagram: HTMLCanvasElement, legend: Legend | null, footer: { left: string; middle: string; right: string } | null, dark: boolean) {
  const colors = dark ? COLORS.dark : COLORS.light;
  const s = SCALE;
  const legendRows = legend ? legend.icons.length + legend.connectors.length : 0;
  const panelWidth = legendRows ? 240 * s : 0;
  const footerHeight = footer ? 52 * s : 0;
  const legendHeight = legendRows ? (52 + legendRows * 30) * s : 0;
  const width = diagram.width + panelWidth;
  const height = Math.max(diagram.height, legendHeight) + footerHeight;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.fillStyle = colors.page;
  context.fillRect(0, 0, width, height);
  context.drawImage(diagram, 0, 0);
  const font = (size: number, weight = 400) => `${weight} ${size * s}px Inter, ui-sans-serif, system-ui, sans-serif`;

  if (legend && legendRows) {
    const x0 = diagram.width;
    context.fillStyle = colors.panel;
    context.fillRect(x0, 0, panelWidth, height - footerHeight);
    context.fillStyle = colors.rule;
    context.fillRect(x0, 0, 1 * s, height - footerHeight);
    context.fillStyle = colors.text;
    context.font = font(14, 650);
    context.textBaseline = "middle";
    context.fillText("Legend", x0 + 18 * s, 28 * s);
    let y = 58 * s;
    const images = await Promise.all(legend.icons.map(async (icon) => loadImage(await loadSvgDataUrl(icon.src)).catch(() => null)));
    context.font = font(12);
    legend.icons.forEach((icon, index) => {
      const image = images[index];
      if (image) context.drawImage(image, x0 + 18 * s, y - 11 * s, 22 * s, 22 * s);
      context.fillStyle = colors.text;
      context.fillText(fit(context, icon.name, panelWidth - 70 * s), x0 + 50 * s, y);
      y += 30 * s;
    });
    legend.connectors.forEach((connector) => {
      context.strokeStyle = connector.strokeColor;
      context.lineWidth = 2 * s;
      context.setLineDash(connector.strokeStyle === "dashed" ? [8 * s, 6 * s] : connector.strokeStyle === "dotted" ? [2 * s, 5 * s] : []);
      context.beginPath();
      context.moveTo(x0 + 18 * s, y);
      context.lineTo(x0 + 42 * s, y);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = connector.strokeColor;
      const head = (tipX: number, direction: 1 | -1) => {
        context.beginPath();
        context.moveTo(tipX, y);
        context.lineTo(tipX - direction * 7 * s, y - 4 * s);
        context.lineTo(tipX - direction * 7 * s, y + 4 * s);
        context.closePath();
        context.fill();
      };
      if (connector.endArrowhead) head(x0 + 44 * s, 1);
      if (connector.startArrowhead) head(x0 + 16 * s, -1);
      context.fillStyle = colors.text;
      context.fillText(fit(context, connector.label, panelWidth - 70 * s), x0 + 50 * s, y);
      y += 30 * s;
    });
  }

  if (footer) {
    const y0 = height - footerHeight;
    context.fillStyle = colors.rule;
    context.fillRect(0, y0, width, 1 * s);
    context.textBaseline = "middle";
    const mid = y0 + footerHeight / 2;
    context.fillStyle = colors.text;
    context.font = font(14, 650);
    context.textAlign = "left";
    context.fillText(fit(context, footer.left, width / 2.4), 20 * s, mid);
    context.fillStyle = colors.muted;
    context.font = font(12);
    context.textAlign = "center";
    context.fillText(fit(context, footer.middle, width / 4), width / 2, mid);
    context.textAlign = "right";
    context.fillText(fit(context, footer.right, width / 3), width - 20 * s, mid);
    context.textAlign = "left";
  }
  return canvas;
}

/** Shortens text with an ellipsis to fit a width. */
function fit(context: CanvasRenderingContext2D, text: string, max: number) {
  if (context.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}

export async function exportFrames(api: ExcalidrawImperativeAPI, options: FrameExportOptions): Promise<string> {
  const elements = api.getSceneElements();
  const pages = exportPages(elements);
  if (!pages[0].members.length && !pages[0].frame) throw new Error("This board is empty. Add something before exporting.");
  const appState = api.getAppState();
  const date = new Date().toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" });
  const files = api.getFiles();
  const rendered: { canvas: HTMLCanvasElement; title: string }[] = [];
  for (const [index, page] of pages.entries()) {
    const diagram = await exportToCanvas({
      elements: elements.filter((element) => !element.isDeleted),
      appState: { ...appState, exportBackground: true, exportWithDarkMode: options.dark, viewBackgroundColor: options.dark ? COLORS.dark.page : COLORS.light.page },
      files,
      exportingFrame: page.frame,
      exportPadding: page.frame ? 0 : 32,
      getDimensions: (width: number, height: number) => ({ width: width * SCALE, height: height * SCALE, scale: SCALE }),
    });
    const legend = options.legend ? legendEntries(page.members) : null;
    const footer = options.titleBlock ? {
      left: options.boardName,
      middle: pages.length > 1 ? `${page.title} · ${index + 1} of ${pages.length}` : page.title,
      right: [options.author.trim(), date].filter(Boolean).join(" · "),
    } : null;
    rendered.push({ canvas: legend || footer ? await compose(diagram, legend, footer, options.dark) : diagram, title: page.title });
  }

  const base = slug(options.boardName);
  if (options.format === "pdf") {
    const pdfPages: PdfPage[] = [];
    for (const { canvas } of rendered) {
      pdfPages.push({ jpeg: await toBytes(canvas, "image/jpeg", 0.92), width: canvas.width, height: canvas.height, widthPt: (canvas.width / SCALE) * 0.75, heightPt: (canvas.height / SCALE) * 0.75 });
    }
    downloadBlob(`${base}.pdf`, new Blob([createPdf(pdfPages, options.boardName) as BlobPart], { type: "application/pdf" }));
    return `PDF downloaded (${rendered.length} page${rendered.length === 1 ? "" : "s"})`;
  }
  const entries = [];
  for (const [index, { canvas, title }] of rendered.entries()) {
    entries.push({ name: `${String(index + 1).padStart(2, "0")}-${slug(title || options.boardName)}.png`, data: await toBytes(canvas, "image/png") });
  }
  downloadBlob(`${base}-frames.zip`, new Blob([createZip(entries) as BlobPart], { type: "application/zip" }));
  return `ZIP downloaded (${rendered.length} image${rendered.length === 1 ? "" : "s"})`;
}
