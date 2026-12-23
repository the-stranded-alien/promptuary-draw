// Import and export for the current board. The native `.pdraw` file (formerly `.forgeboard`) is
// the editor's JSON scene format, so older `.excalidraw` files still open.

import { isNewerFormat, markScene, migrateScene } from "@/lib/sceneFormat";
import { exportToBlob, exportToClipboard, exportToSvg, newElementWith, restore, serializeAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { parseMermaidToExcalidraw } from "@excalidraw/mermaid-to-excalidraw";
import {
  addSkeletonToScene, downloadTextFile, exportDrawio, exportMermaid, exportPlantUml,
  detectInfrastructureSource, importDrawio, importInfrastructureWithSummary, importPlantUml, shapesToSceneData, shapesToSkeleton,
} from "@/lib/diagramFormats";
import { detectProvider, iconsForLabel } from "@/lib/cloudIcons/labelMatching";
import { makeIconLookup } from "@/lib/iconLookup";

export const IMPORT_ACCEPT = ".pdraw,.forgeboard,.excalidraw,.json,.drawio,.xml,.mmd,.mermaid,.puml,.plantuml,.tf,.bicep,.yaml,.yml,.template";

export type ExportFormat = "forgeboard" | "png" | "svg" | "clipboard" | "drawio" | "mermaid" | "plantuml" | "html";

const TRANSIENT_UI_RESET = {
  openDialog: null,
  openMenu: null,
  openPopup: null,
  openSidebar: null,
  contextMenu: null,
  selectedElementIds: {},
  selectedGroupIds: {},
  editingTextElement: null,
} as const;

export const slug = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "diagram";

export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Backdrop patterns make the canvas transparent while editing; exports use a solid page instead. */
export const exportBackgroundColor = (api: ExcalidrawImperativeAPI) => {
  const color = api.getAppState().viewBackgroundColor;
  return color === "transparent" ? "#ffffff" : color;
};

const imageInput = (api: ExcalidrawImperativeAPI) => ({
  elements: api.getSceneElements(),
  appState: { ...api.getAppState(), exportBackground: true, viewBackgroundColor: exportBackgroundColor(api) },
  files: api.getFiles(),
});

export const serializeScene = (api: ExcalidrawImperativeAPI) =>
  markScene(serializeAsJSON(api.getSceneElements(), api.getAppState(), api.getFiles(), "local"));

/** Exports the board and returns a short confirmation message. */
export async function exportBoard(api: ExcalidrawImperativeAPI, format: ExportFormat, boardName: string): Promise<string> {
  if (!api.getSceneElements().length) throw new Error("This board is empty. Add something before exporting.");
  const base = slug(boardName);
  switch (format) {
    case "forgeboard":
      downloadTextFile(`${base}.pdraw`, serializeScene(api), "application/json");
      return "Board saved as a Promptuary Draw file";
    case "png":
      downloadBlob(`${base}.png`, await exportToBlob({ ...imageInput(api), exportPadding: 24 }));
      return "PNG downloaded";
    case "svg": {
      const svg = await exportToSvg({ ...imageInput(api), exportPadding: 24 });
      downloadBlob(`${base}.svg`, new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
      return "SVG downloaded";
    }
    case "clipboard":
      await exportToClipboard({ ...imageInput(api), type: "png" });
      return "Image copied to clipboard";
    case "drawio":
      downloadTextFile(`${base}.drawio`, exportDrawio(api.getSceneElements(), api.getFiles()), "application/xml");
      return "diagrams.net file downloaded";
    case "mermaid":
      downloadTextFile(`${base}.mmd`, exportMermaid(api.getSceneElements()), "text/plain");
      return "Mermaid flowchart downloaded";
    case "plantuml":
      downloadTextFile(`${base}.puml`, exportPlantUml(api.getSceneElements()), "text/plain");
      return "PlantUML diagram downloaded";
    case "html": {
      const svg = await exportToSvg({ ...imageInput(api), exportPadding: 32 });
      const markup = new XMLSerializer().serializeToString(svg);
      const scene = serializeScene(api).replace(/</g, "\\u003c");
      const title = boardName.replace(/[<>&"]/g, "");
      const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{margin:0;padding:32px;background:#f4f5f7;color:#1b1f24;font:14px system-ui,sans-serif}main{max-width:1200px;margin:auto}svg{display:block;width:100%;height:auto;background:#fff;border:1px solid #dfe3e8;border-radius:10px}h1{font-size:18px;font-weight:600}</style><main><h1>${title}</h1>${markup}<script type="application/json" id="forgeboard-scene">${scene}</script></main></html>`;
      downloadTextFile(`${base}.html`, html, "text/html");
      return "Read-only HTML page downloaded";
    }
  }
}

async function addInfrastructure(api: ExcalidrawImperativeAPI, text: string, extension: string, techLogos: boolean) {
  const result = importInfrastructureWithSummary(text, extension);
  if (!result.resourceCount) throw new Error(`No supported ${result.sourceType} resources were found.`);
  const provider = detectProvider(text);
  const lookup = techLogos ? await makeIconLookup(text, true) : null;
  const shapes = result.shapes.map((shape) => {
    if (shape.type !== "rectangle" || !shape.text || shape.imageSource) return shape;
    const [icon] = iconsForLabel(shape.text, provider);
    const src = icon?.src ?? lookup?.(shape.text)?.src;
    return src ? { ...shape, imageSource: src } : shape;
  });
  const imported = await shapesToSceneData(shapes);
  addSkeletonToScene(api, imported.skeleton, imported.files);
  return `Imported ${result.resourceCount} ${result.sourceType} resources. ${result.notes.join("; ")}.`;
}

/** Imports a file into the current board and returns a summary message. */
export async function importIntoBoard(api: ExcalidrawImperativeAPI, file: File, options: { techLogos?: boolean } = {}): Promise<string> {
  const text = await file.text();
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  const trimmed = text.trimStart();

  if (extension === "drawio" || extension === "xml" || trimmed.startsWith("<mxfile")) {
    const imported = await shapesToSceneData(await importDrawio(text));
    addSkeletonToScene(api, imported.skeleton, imported.files);
    return "Imported diagrams.net shapes and connectors. Groups and advanced styling may be simplified."
      + (/image=(?:https?:|\/\/)/i.test(text) ? " External image URLs were not fetched." : "");
  }
  if (["tf", "bicep", "yaml", "yml", "template"].includes(extension)) return addInfrastructure(api, text, extension, Boolean(options.techLogos));
  if (["puml", "plantuml"].includes(extension) || /^@startuml/i.test(trimmed)) {
    addSkeletonToScene(api, shapesToSkeleton(importPlantUml(text)));
    return "Imported PlantUML components and relationships. Layout directives may be simplified.";
  }
  if (["mmd", "mermaid"].includes(extension) || /^(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram)/m.test(trimmed)) {
    const parsed = await parseMermaidToExcalidraw(text);
    addSkeletonToScene(api, parsed.elements as never[], parsed.files);
    return "Imported Mermaid diagram. Some styles may be simplified.";
  }

  let payload: unknown;
  try { payload = JSON.parse(text); } catch { throw new Error("This file type isn't supported."); }
  if (payload && typeof payload === "object" && ("Resources" in payload || detectInfrastructureSource(text, "json") === "ARM template")) {
    return addInfrastructure(api, text, "json", Boolean(options.techLogos));
  }
  if (!payload || typeof payload !== "object" || !Array.isArray((payload as { elements?: unknown }).elements)) {
    throw new Error("This JSON file isn't a Promptuary Draw board.");
  }
  const newer = isNewerFormat(payload);
  const restored = restore(migrateScene(payload) as never, api.getAppState(), api.getSceneElements());
  api.updateScene({ elements: restored.elements, appState: { ...restored.appState, ...TRANSIENT_UI_RESET }, captureUpdate: "IMMEDIATELY" });
  api.addFiles(Object.values(restored.files));
  api.scrollToContent(restored.elements, { fitToContent: true });
  return newer ? "Board opened. It was saved by a newer version, so some features may not show. Update the app to see everything." : "Board opened";
}

/** Loads a serialized scene string into the editor, replacing the current one. */
/** True while a shape is being drawn, moved or typed in: not a moment to change the scene from outside. */
export function isEditing(api: ExcalidrawImperativeAPI) {
  const state = api.getAppState();
  return state.cursorButton === "down" || Boolean(state.newElement || state.multiElement || state.editingTextElement || state.editingLinearElement || state.resizingElement) || state.selectedElementsAreBeingDragged || state.isResizing || state.isRotating;
}

/** Brings in changes made in another tab: same view, same selection, and undo keeps working. */
export function syncSceneInto(api: ExcalidrawImperativeAPI, scene: string) {
  const restored = restore(migrateScene(JSON.parse(scene || '{"elements":[]}')), api.getAppState(), null);
  const incoming = new Set(restored.elements.map((element) => element.id));
  const gone = api.getSceneElementsIncludingDeleted().filter((element) => !incoming.has(element.id)).map((element) => (element.isDeleted ? element : newElementWith(element, { isDeleted: true })));
  api.addFiles(Object.values(restored.files));
  api.updateScene({
    elements: [...restored.elements, ...gone],
    appState: { viewBackgroundColor: restored.appState.viewBackgroundColor, gridModeEnabled: restored.appState.gridModeEnabled },
    captureUpdate: "NEVER",
  });
}

export function loadSceneInto(api: ExcalidrawImperativeAPI, scene: string, fit = true) {
  if (!scene) {
    api.resetScene();
    return;
  }
  const restored = restore(migrateScene(JSON.parse(scene)), api.getAppState(), null);
  // Saved scenes can carry transient UI state (open dialogs, menus); never restore it.
  api.updateScene({
    elements: restored.elements,
    appState: { ...restored.appState, ...TRANSIENT_UI_RESET },
    captureUpdate: "NEVER",
  });
  api.addFiles(Object.values(restored.files));
  api.history.clear();
  if (fit && restored.elements.length) api.scrollToContent(restored.elements, { fitToContent: true });
}
