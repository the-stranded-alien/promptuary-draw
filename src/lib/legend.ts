// Builds a legend from what's on the board: the cloud icons used and each
// distinct connector style. Used for "Insert legend" and for exports.

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement, ExcalidrawLinearElement } from "@excalidraw/excalidraw/element/types";
import { fileIdFor } from "@/lib/fileIds";
import { PROVIDERS } from "@/lib/cloudIcons";
import type { CloudIcon } from "@/lib/cloudIcons";
import { iconTag, loadSvgDataUrl, placeElements, skeletonToElements } from "@/lib/canvas";
import type { InsertStyle } from "@/lib/canvas";
import { identifyIcon } from "@/lib/providerSwap";
import { STYLE_PRESETS } from "@/lib/stylePresets";

export type LegendConnector = {
  key: string;
  label: string;
  type: "arrow" | "line";
  strokeColor: string;
  strokeStyle: "solid" | "dashed" | "dotted";
  startArrowhead: string | null;
  endArrowhead: string | null;
  count: number;
};

export type Legend = { icons: CloudIcon[]; connectors: LegendConnector[] };

const STYLE_WORD = { solid: "Solid", dashed: "Dashed", dotted: "Dotted" } as const;

function describe(element: ExcalidrawLinearElement): string {
  const style = STYLE_WORD[element.strokeStyle];
  if (element.type === "line") return `${style} line`;
  if (element.startArrowhead && element.endArrowhead) return `${style} two-way arrow`;
  if (!element.startArrowhead && !element.endArrowhead) return `${style} connector`;
  return `${style} arrow`;
}

/** Icons (by provider, then name) and connector styles (most used first) on the board. */
export function legendEntries(elements: readonly ExcalidrawElement[]): Legend {
  const live = elements.filter((element) => !element.isDeleted);
  const icons = [...new Map(live.filter((element) => element.type === "image").flatMap((element) => {
    const icon = identifyIcon(element);
    return icon ? [[icon.id, icon] as const] : [];
  })).values()];
  const order = PROVIDERS.map((provider) => provider.id);
  icons.sort((a, b) => order.indexOf(a.provider) - order.indexOf(b.provider) || a.name.localeCompare(b.name));

  const connectors = new Map<string, LegendConnector>();
  for (const element of live) {
    if (element.type !== "arrow" && element.type !== "line") continue;
    const linear = element as ExcalidrawLinearElement;
    // Arrows styled with a connector preset say what they mean ("Asynchronous message or event").
    const meaning = STYLE_PRESETS.find((preset) => preset.id === (linear.customData as { meaning?: string } | undefined)?.meaning);
    const key = meaning ? `meaning|${meaning.id}` : [linear.type, linear.strokeStyle, linear.startArrowhead, linear.endArrowhead, linear.strokeColor.toLowerCase()].join("|");
    const existing = connectors.get(key);
    if (existing) existing.count += 1;
    else connectors.set(key, {
      key, label: meaning?.legend ?? describe(linear), type: linear.type as "arrow" | "line", strokeColor: linear.strokeColor, strokeStyle: linear.strokeStyle,
      startArrowhead: linear.startArrowhead, endArrowhead: linear.endArrowhead, count: 1,
    });
  }
  // Same description in different colors: add the color so entries stay distinct.
  const list = [...connectors.values()].sort((a, b) => b.count - a.count);
  const labels = new Map<string, number>();
  list.forEach((entry) => labels.set(entry.label, (labels.get(entry.label) ?? 0) + 1));
  list.forEach((entry) => { if ((labels.get(entry.label) ?? 0) > 1) entry.label = `${entry.label} (${entry.strokeColor})`; });
  return { icons, connectors: list };
}

const ROW = 44;
const COLUMN = 280;
const MAX_ROWS = 12;
const PAD = 20;

/** Inserts the legend as one group to the right of the board's content. */
export async function insertLegend(api: ExcalidrawImperativeAPI, style: InsertStyle): Promise<number> {
  const legend = legendEntries(api.getSceneElements());
  const rows = legend.icons.length + legend.connectors.length;
  if (!rows) throw new Error("Add cloud icons or connectors first; the legend lists what the board uses.");

  const files = await Promise.all(legend.icons.map(async (icon) => {
    const dataURL = await loadSvgDataUrl(icon.src);
    return { id: fileIdFor(dataURL) as never, mimeType: "image/svg+xml" as const, dataURL: dataURL as never, created: Date.now(), icon };
  }));
  const columns = Math.ceil(rows / MAX_ROWS);
  const perColumn = Math.ceil(rows / columns);
  const width = PAD * 2 + columns * COLUMN - 20;
  const height = PAD * 2 + 36 + perColumn * ROW;
  const at = (index: number) => ({ x: PAD + Math.floor(index / perColumn) * COLUMN, y: PAD + 36 + (index % perColumn) * ROW });

  const skeleton: unknown[] = [
    { type: "rectangle", x: 0, y: 0, width, height, backgroundColor: "#ffffff", strokeColor: "#ced4da", strokeWidth: 1, fillStyle: "solid", roundness: { type: 3 } },
    { type: "text", x: PAD, y: PAD - 4, text: "Legend", fontSize: 20, strokeColor: "#1e1e1e" },
  ];
  legend.icons.forEach((icon, index) => {
    const { x, y } = at(index);
    skeleton.push({ type: "image", x, y, width: 32, height: 32, fileId: files[index].id, customData: iconTag(icon) });
    skeleton.push({ type: "text", x: x + 44, y: y + 7, text: icon.name, fontSize: 15, strokeColor: "#1e1e1e" });
  });
  legend.connectors.forEach((connector, offset) => {
    const { x, y } = at(legend.icons.length + offset);
    skeleton.push({
      type: connector.type, x, y: y + 16, points: [[0, 0], [36, 0]], strokeColor: connector.strokeColor, strokeStyle: connector.strokeStyle,
      startArrowhead: connector.startArrowhead, endArrowhead: connector.endArrowhead, strokeWidth: 2,
    });
    skeleton.push({ type: "text", x: x + 48, y: y + 7, text: connector.label, fontSize: 15, strokeColor: "#1e1e1e" });
  });

  const existing = api.getSceneElements().filter((element) => !element.isDeleted);
  const maxX = existing.length ? Math.max(...existing.map((element) => element.x + element.width)) : 0;
  const minY = existing.length ? Math.min(...existing.map((element) => element.y)) : 0;
  placeElements(api, skeletonToElements(skeleton, style), {
    at: { x: maxX + 80 + width / 2, y: minY + height / 2 },
    style, group: true, reveal: true,
    files: files.map(({ icon: _icon, ...file }) => { void _icon; return file; }),
  });
  return rows;
}
