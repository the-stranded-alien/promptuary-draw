// Image export with options: the whole board, the selection, or one frame; PNG at 1×, 2×, or
// 4×, or SVG (fonts embedded); a transparent or solid background; light or dark.

import { exportToBlob, exportToClipboard, exportToSvg } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement, ExcalidrawFrameLikeElement, NonDeleted } from "@excalidraw/excalidraw/element/types";
import { downloadBlob, exportBackgroundColor, slug } from "@/lib/fileIO";
import { frameTitle, orderedFrames } from "@/lib/frames";

export type ImageScope = { kind: "board" } | { kind: "selection" } | { kind: "frame"; id: string };
export type ImageOptions = { format: "png" | "svg"; scale: 1 | 2 | 4; transparent: boolean; dark: boolean };

/** The elements a scope covers, plus the frame to clip to. */
export function scopeContent(api: ExcalidrawImperativeAPI, scope: ImageScope) {
  const live = api.getSceneElements().filter((element) => !element.isDeleted) as NonDeleted<ExcalidrawElement>[];
  if (scope.kind === "frame") {
    const frame = live.find((element) => element.id === scope.id) as ExcalidrawFrameLikeElement | undefined;
    if (!frame) return { elements: [], frame: null, name: "" };
    const index = orderedFrames(live).findIndex((entry) => entry.id === frame.id);
    return { elements: live.filter((element) => element.id === frame.id || element.frameId === frame.id), frame, name: frameTitle(frame, index) };
  }
  if (scope.kind === "selection") {
    const ids = api.getAppState().selectedElementIds;
    const chosen = new Set(live.filter((element) => ids[element.id]).map((element) => element.id));
    // Bound labels and a selected frame's contents come along.
    const elements = live.filter((element) => chosen.has(element.id)
      || ((element as { containerId?: string | null }).containerId && chosen.has((element as { containerId: string }).containerId))
      || (element.frameId && chosen.has(element.frameId)));
    return { elements, frame: null, name: "selection" };
  }
  return { elements: live, frame: null, name: "" };
}

function input(api: ExcalidrawImperativeAPI, scope: ImageScope, options: ImageOptions) {
  const { elements, frame } = scopeContent(api, scope);
  if (!elements.length) throw new Error(scope.kind === "selection" ? "Select something to export first." : "There's nothing to export.");
  return {
    elements,
    exportingFrame: frame,
    files: api.getFiles(),
    exportPadding: frame ? 0 : 24,
    appState: {
      ...api.getAppState(),
      exportBackground: !options.transparent,
      exportWithDarkMode: options.dark,
      viewBackgroundColor: options.dark ? "#121212" : exportBackgroundColor(api),
      exportScale: options.scale,
    },
  };
}

export async function renderSvg(api: ExcalidrawImperativeAPI, scope: ImageScope, options: ImageOptions, embedFonts = true) {
  const svg = await exportToSvg({ ...input(api, scope, options), ...(embedFonts ? {} : { skipInliningFonts: true as const }) });
  return svg;
}

export async function downloadImage(api: ExcalidrawImperativeAPI, scope: ImageScope, options: ImageOptions, boardName: string) {
  const { name } = scopeContent(api, scope);
  const base = [slug(boardName), name && slug(name)].filter(Boolean).join("-");
  if (options.format === "svg") {
    const svg = await renderSvg(api, scope, options);
    downloadBlob(`${base}.svg`, new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
    return "SVG downloaded, with fonts embedded";
  }
  const blob = await exportToBlob({
    ...input(api, scope, options),
    getDimensions: (width: number, height: number) => ({ width: width * options.scale, height: height * options.scale, scale: options.scale }),
  });
  downloadBlob(`${base}${options.scale > 1 ? `@${options.scale}x` : ""}.png`, blob);
  return `PNG downloaded at ${options.scale}×${options.transparent ? " with a transparent background" : ""}`;
}

export async function copyImage(api: ExcalidrawImperativeAPI, scope: ImageScope, options: ImageOptions) {
  await exportToClipboard({
    ...input(api, scope, options),
    type: options.format,
    ...(options.format === "png" ? { getDimensions: (width: number, height: number) => ({ width: width * options.scale, height: height * options.scale, scale: options.scale }) } : {}),
  });
  return options.format === "svg" ? "SVG copied to the clipboard" : "Image copied to the clipboard";
}
