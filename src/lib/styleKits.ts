// Board style kits, text styles, and the connector legend. Kits restyle a whole board (or the
// selection) in one undoable step: strokes, fills, text, connectors, roughness, font, background.

import { newElementWith, restoreElements } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { FONT_IDS } from "@/lib/canvas";
import { STYLE_PRESETS } from "@/lib/stylePresets";

export type BoardKit = {
  id: string;
  name: string;
  description: string;
  /** 0 for clean lines, 1 for hand-drawn. */
  roughness: number;
  font: keyof typeof FONT_IDS;
  stroke: string;
  text: string;
  connector: string;
  background: string;
  /** Fills, assigned in order to the distinct fills already on the board, so groups stay distinct. */
  palette: string[];
  strokeWidth?: number;
};

export const BOARD_KITS: BoardKit[] = [
  { id: "clean", name: "Clean", description: "Crisp lines, soft blues, white page", roughness: 0, font: "sans", stroke: "#1e293b", text: "#0f172a", connector: "#475569", background: "#ffffff",
    palette: ["#e0f2fe", "#ede9fe", "#dcfce7", "#fef3c7", "#fce7f3", "#f1f5f9"] },
  { id: "blueprint", name: "Blueprint", description: "Navy ink on pale blue", roughness: 0, font: "code", stroke: "#1e3a8a", text: "#1e3a8a", connector: "#1d4ed8", background: "#eff6ff",
    palette: ["#dbeafe", "#bfdbfe", "#e0e7ff", "#cffafe", "#f0f9ff", "#c7d2fe"] },
  { id: "whiteboard", name: "Whiteboard", description: "Hand-drawn marker on white", roughness: 1, font: "hand", stroke: "#1e1e1e", text: "#1e1e1e", connector: "#1e1e1e", background: "#ffffff",
    palette: ["#ffec99", "#a5d8ff", "#b2f2bb", "#ffc9c9", "#d0bfff", "#ffd8a8"], strokeWidth: 2 },
  { id: "midnight", name: "Midnight", description: "Light lines on a dark page", roughness: 0, font: "sans", stroke: "#cbd5e1", text: "#f1f5f9", connector: "#94a3b8", background: "#0f172a",
    palette: ["#1e3a5f", "#312e81", "#134e4a", "#4a1d3f", "#3f3f46", "#422006"] },
  { id: "pastel", name: "Pastel workshop", description: "Friendly fills for workshops", roughness: 1, font: "hand", stroke: "#57534e", text: "#44403c", connector: "#78716c", background: "#fffbf5",
    palette: ["#fde68a", "#bbf7d0", "#bfdbfe", "#fbcfe8", "#ddd6fe", "#fed7aa"] },
  { id: "executive", name: "Executive", description: "Muted greys, one accent, no clutter", roughness: 0, font: "sans", stroke: "#374151", text: "#111827", connector: "#6b7280", background: "#fafafa",
    palette: ["#f3f4f6", "#e5e7eb", "#dbeafe", "#f9fafb", "#e5e7eb", "#f3f4f6"], strokeWidth: 1 },
  { id: "contrast", name: "High contrast", description: "Black and white, thick lines, for projectors", roughness: 0, font: "sans", stroke: "#000000", text: "#000000", connector: "#000000", background: "#ffffff",
    palette: ["#ffffff", "#fff3bf", "#e7f5ff", "#ebfbee", "#ffe3e3", "#f3f0ff"], strokeWidth: 3 },
];

const SKIP = new Set(["image", "frame", "magicframe", "embeddable", "iframe"]);
const isTransparent = (color: string) => color === "transparent" || color === "";

/** The elements a kit changes, with the changes applied (text re-measured), plus the new background. */
export function kitElements(elements: readonly ExcalidrawElement[], kit: BoardKit, only?: ReadonlySet<string>): ExcalidrawElement[] {
  const fills = new Map<string, string>();
  const fillFor = (color: string) => {
    if (isTransparent(color)) return color;
    if (!fills.has(color)) fills.set(color, kit.palette[fills.size % kit.palette.length]);
    return fills.get(color)!;
  };
  const inScope = (element: ExcalidrawElement) => !only || only.has(element.id) || (element.type === "text" && element.containerId !== null && only.has(element.containerId));
  const next = elements.map((element) => {
    if (element.isDeleted || SKIP.has(element.type) || !inScope(element)) return element;
    const meaning = (element.customData as { meaning?: string } | undefined)?.meaning;
    if (element.type === "text") return newElementWith(element, { strokeColor: kit.text, fontFamily: FONT_IDS[kit.font] } as never);
    const patch: Record<string, unknown> = { roughness: kit.roughness };
    // Connectors with a meaning keep their legend colors; borderless label boxes stay borderless.
    if (element.type === "arrow") { if (!meaning) patch.strokeColor = kit.connector; }
    else if (!isTransparent(element.strokeColor)) patch.strokeColor = kit.stroke;
    if (element.type !== "arrow" && element.type !== "freedraw") patch.backgroundColor = fillFor(element.backgroundColor);
    if (kit.strokeWidth && element.type !== "freedraw" && element.strokeWidth >= 1.5) patch.strokeWidth = kit.strokeWidth;
    return newElementWith(element, patch as never);
  });
  return restoreElements(next, null, { refreshDimensions: true, repairBindings: true });
}

export type KitSnapshot = { elements: readonly ExcalidrawElement[]; background: string };

export const snapshotBoard = (api: ExcalidrawImperativeAPI): KitSnapshot => ({ elements: api.getSceneElements(), background: api.getAppState().viewBackgroundColor });

/** Shows a kit on the canvas without touching undo history (for hover previews). */
export function previewKit(api: ExcalidrawImperativeAPI, snapshot: KitSnapshot, kit: BoardKit, only?: ReadonlySet<string>) {
  api.updateScene({
    elements: kitElements(snapshot.elements, kit, only),
    appState: only ? undefined : ({ viewBackgroundColor: kit.background } as Partial<AppState> as AppState),
    captureUpdate: "NEVER",
  });
}

export function restoreSnapshot(api: ExcalidrawImperativeAPI, snapshot: KitSnapshot) {
  api.updateScene({ elements: snapshot.elements, appState: { viewBackgroundColor: snapshot.background } as Partial<AppState> as AppState, captureUpdate: "NEVER" });
}

/** Applies a kit as one undoable step. Restyles the selection if there is one, otherwise the board. */
export function applyKit(api: ExcalidrawImperativeAPI, kit: BoardKit, snapshot = snapshotBoard(api)): string {
  const selected = Object.keys(api.getAppState().selectedElementIds ?? {});
  const only = selected.length ? new Set(selected) : undefined;
  // Start from the unpreviewed board so undo returns to it.
  restoreSnapshot(api, snapshot);
  api.updateScene({
    elements: kitElements(snapshot.elements, kit, only),
    appState: only ? undefined : ({ viewBackgroundColor: kit.background } as Partial<AppState> as AppState),
    captureUpdate: "IMMEDIATELY",
  });
  return only ? `Applied “${kit.name}” to ${selected.length} item${selected.length === 1 ? "" : "s"}` : `Applied the “${kit.name}” kit to the board`;
}

// ── Text styles ──────────────────────────────────────────────────────────────

export type TextStyle = { id: string; name: string; fontSize: number; font: keyof typeof FONT_IDS; color?: string; sample: string };

export const TEXT_STYLES: TextStyle[] = [
  { id: "title", name: "Title", fontSize: 36, font: "sans", sample: "Title" },
  { id: "heading", name: "Heading", fontSize: 24, font: "sans", sample: "Heading" },
  { id: "body", name: "Body", fontSize: 16, font: "sans", sample: "Body text" },
  { id: "caption", name: "Caption", fontSize: 13, font: "sans", color: "#868e96", sample: "Caption" },
  { id: "code", name: "Code", fontSize: 14, font: "code", sample: "code()" },
];

/** Applies a text style to selected text, including labels inside selected shapes. */
export function applyTextStyle(api: ExcalidrawImperativeAPI, style: TextStyle): string {
  const selected = new Set(Object.keys(api.getAppState().selectedElementIds ?? {}));
  const elements = api.getSceneElements();
  let count = 0;
  const next = elements.map((element) => {
    if (element.isDeleted || element.type !== "text" || !(selected.has(element.id) || (element.containerId && selected.has(element.containerId)))) return element;
    count += 1;
    return newElementWith(element, { fontSize: style.fontSize, fontFamily: FONT_IDS[style.font], ...(style.color ? { strokeColor: style.color } : {}) } as never);
  });
  if (!count) return "Select text, or a shape with a label, to apply a text style.";
  api.updateScene({ elements: restoreElements(next, null, { refreshDimensions: true, repairBindings: true }), captureUpdate: "IMMEDIATELY" });
  return `Applied “${style.name}” to ${count} text item${count === 1 ? "" : "s"}`;
}

// ── Connector legend ─────────────────────────────────────────────────────────

/** The connector meanings used on the board, in preset order. */
export function usedMeanings(elements: readonly ExcalidrawElement[]) {
  const used = new Set(elements.filter((element) => !element.isDeleted && element.type === "arrow").map((element) => (element.customData as { meaning?: string } | undefined)?.meaning).filter(Boolean));
  return STYLE_PRESETS.filter((preset) => preset.group === "connector" && used.has(preset.id));
}
