// One-click styles for shapes and connectors. With a selection, a preset
// restyles the selected elements; with nothing selected it becomes the default
// for newly drawn shapes.

import { newElementWith } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

type Arrowhead = "arrow" | "triangle" | "dot" | "bar" | null;

export type StylePreset = {
  id: string;
  name: string;
  group: "shape" | "provider" | "connector";
  stroke: string;
  fill: string;
  fillStyle?: "solid" | "hachure" | "cross-hatch";
  strokeWidth?: number;
  strokeStyle?: "solid" | "dashed" | "dotted";
  start?: Arrowhead;
  end?: Arrowhead;
  /** For connectors: what the line means, as written in a board legend. */
  legend?: string;
};

const shape = (id: string, name: string, stroke: string, fill: string, extra: Partial<StylePreset> = {}): StylePreset =>
  ({ id, name, group: "shape", stroke, fill, fillStyle: "solid", strokeWidth: 2, strokeStyle: "solid", ...extra });
const brand = (id: string, name: string, stroke: string, fill: string): StylePreset =>
  ({ id, name, group: "provider", stroke, fill, fillStyle: "solid", strokeWidth: 2, strokeStyle: "solid" });
const connector = (id: string, name: string, extra: Partial<StylePreset>): StylePreset =>
  ({ id, name, group: "connector", stroke: "#1e1e1e", fill: "transparent", strokeWidth: 2, strokeStyle: "solid", start: null, end: "arrow", ...extra });

export const STYLE_PRESETS: StylePreset[] = [
  shape("blueprint", "Blueprint", "#1d4ed8", "#dbeafe"),
  shape("ink", "Ink", "#111827", "transparent"),
  shape("pastel", "Pastel", "#7c3aed", "#ede9fe"),
  shape("vibrant", "Vibrant", "#db2777", "#fce7f3", { strokeWidth: 3 }),
  shape("neon", "Neon", "#0891b2", "#cffafe", { strokeWidth: 4 }),
  shape("mint", "Mint", "#0f766e", "#ccfbf1"),
  shape("muted", "Muted", "#64748b", "#f1f5f9", { strokeWidth: 1 }),
  shape("success", "Success", "#15803d", "#dcfce7"),
  shape("warning", "Warning", "#b45309", "#fef3c7"),
  shape("danger", "Danger", "#b91c1c", "#fee2e2"),
  shape("sketchy", "Sketch fill", "#1e1e1e", "#ffd8a8", { fillStyle: "hachure" }),
  shape("boundary", "Boundary", "#7c3aed", "transparent", { strokeStyle: "dashed" }),
  brand("aws-orange", "AWS compute", "#ed7100", "#fff1e5"),
  brand("aws-ink", "AWS squid ink", "#232f3e", "#e9ebed"),
  brand("aws-purple", "AWS network", "#8c4fff", "#f3edff"),
  brand("azure-blue", "Azure", "#0078d4", "#e5f1fb"),
  brand("azure-cyan", "Azure light", "#0e8ab4", "#e0f6fd"),
  brand("gcp-blue", "Google blue", "#4285f4", "#e8f0fe"),
  brand("gcp-red", "Google red", "#ea4335", "#fce8e6"),
  brand("gcp-yellow", "Google yellow", "#e37400", "#fef7e0"),
  brand("gcp-green", "Google green", "#34a853", "#e6f4ea"),
  connector("request", "Sync request", { legend: "Synchronous request (waits for a response)" }),
  connector("async", "Async event", { strokeStyle: "dashed", stroke: "#7c3aed", legend: "Asynchronous message or event" }),
  connector("dataflow", "Data flow", { stroke: "#1c7ed6", end: "triangle", legend: "Data flow" }),
  connector("stream", "Data stream", { strokeWidth: 4, end: "triangle", stroke: "#0f766e", legend: "Continuous data stream" }),
  connector("replication", "Replication", { strokeStyle: "dashed", stroke: "#0ca678", start: "dot", end: "dot", legend: "Replication or sync" }),
  connector("bidirectional", "Bidirectional", { start: "arrow", legend: "Two-way communication" }),
  connector("dependency", "Dependency", { strokeStyle: "dotted", end: null, stroke: "#64748b", legend: "Depends on" }),
  connector("optional", "Optional", { strokeStyle: "dashed", stroke: "#868e96", strokeWidth: 1, legend: "Optional or conditional" }),
  connector("failure", "Failure path", { strokeStyle: "dashed", stroke: "#dc2626", end: "bar", legend: "Failure or fallback path" }),
];

const isConnector = (element: ExcalidrawElement) => element.type === "arrow" || element.type === "line";

/** Applies a preset and returns a short status message for a toast. */
export function applyStylePreset(api: ExcalidrawImperativeAPI, preset: StylePreset): string {
  const appState = api.getAppState();
  const elements = api.getSceneElements();
  const selected = elements.filter((element) => appState.selectedElementIds[element.id] && !element.isDeleted);

  if (!selected.length) {
    api.updateScene({
      appState: {
        currentItemStrokeColor: preset.stroke,
        currentItemStrokeWidth: preset.strokeWidth ?? appState.currentItemStrokeWidth,
        currentItemStrokeStyle: preset.strokeStyle ?? appState.currentItemStrokeStyle,
        ...(preset.group === "connector"
          ? { currentItemStartArrowhead: preset.start ?? null, currentItemEndArrowhead: preset.end ?? null }
          : { currentItemBackgroundColor: preset.fill, currentItemFillStyle: preset.fillStyle ?? appState.currentItemFillStyle }),
      } as Partial<AppState> as AppState,
    });
    return `New ${preset.group === "connector" ? "arrows" : "shapes"} will use “${preset.name}”`;
  }

  const targets = new Set(selected.filter((element) => (preset.group === "connector" ? isConnector(element) : !isConnector(element) && element.type !== "image")).map((element) => element.id));
  if (!targets.size) return preset.group === "connector" ? "Select an arrow or line to restyle it." : "Select a shape to restyle it.";

  const next = elements.map((element) => {
    if (element.type === "text" && element.containerId && targets.has(element.containerId)) {
      // Labels follow the shape's stroke, except on connectors, where they stay readable.
      return preset.group === "connector" ? element : newElementWith(element, { strokeColor: preset.stroke });
    }
    if (!targets.has(element.id)) return element;
    if (element.type === "text") return newElementWith(element, { strokeColor: preset.stroke });
    const common = { strokeColor: preset.stroke, strokeWidth: preset.strokeWidth ?? element.strokeWidth, strokeStyle: preset.strokeStyle ?? element.strokeStyle };
    // Arrows remember what they mean, so "Add legend" can describe the board.
    if (element.type === "arrow") return newElementWith(element, { ...common, startArrowhead: preset.start ?? null, endArrowhead: preset.end ?? null, customData: { ...element.customData, meaning: preset.id } });
    if (preset.group === "connector") return newElementWith(element, common);
    return newElementWith(element, { ...common, backgroundColor: preset.fill, fillStyle: preset.fillStyle ?? element.fillStyle });
  });
  api.updateScene({ elements: next, captureUpdate: "IMMEDIATELY" });
  return `Applied “${preset.name}” to ${targets.size} item${targets.size === 1 ? "" : "s"}`;
}
