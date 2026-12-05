// A compact way to write templates: icon and card nodes on a grid, links between them, zones that
// group nodes, stages that become frames, and a "fill in" hint under the board. Icons resolve by
// name from the bundled catalogs, so a template never ships a placeholder.

import { CLOUD_ICONS, searchIcons } from "@/lib/cloudIcons";
import { diamond, ellipse, FILL, INK, MUTED, rect, text } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { Sketch } from "@/lib/shapes/sketch";
import type { Provider } from "@/lib/preferences";

export type Ref = { src: string; tag: Record<string, unknown> };
export const tech = (id: string): Ref => ({ src: `/icon-packs/tech/${id}.svg`, tag: { packIcon: `tech:${id}` } });
export const gen = (id: string): Ref => ({ src: `/icon-packs/generic/${id}.svg`, tag: { packIcon: `generic:${id}` } });
export const k8s = (file: string): Ref => ({ src: `/icon-packs/kubernetes/${file}.svg`, tag: { packIcon: `k8s:${file}` } });

/** A cloud icon by its catalog name ("Amazon S3"), or the best search match for it. */
export function cloud(provider: Provider, name: string): Ref {
  const list = CLOUD_ICONS[provider];
  const icon = list.find((entry) => entry.name.toLowerCase() === name.toLowerCase() && !entry.resource) ?? searchIcons(list, name)[0];
  if (!icon) throw new Error(`No ${provider} icon matches “${name}”`);
  return { src: icon.src, tag: { cloudIcon: icon.id } };
}
export const aws = (name: string) => cloud("aws", name);
export const gcp = (name: string) => cloud("gcp", name);
export const azure = (name: string) => cloud("azure", name);

/** A plain card instead of an icon: a rounded box, diamond, or ellipse with a fill. */
export type Card = { card: true; fill?: string; shape?: "box" | "diamond" | "ellipse"; w?: number; h?: number };
export const card = (fill: string = FILL.blue, shape: Card["shape"] = "box", w?: number, h?: number): Card => ({ card: true, fill, shape, w, h });

/** [id, column, row, name, icon or card]; columns are 200px apart, rows 160px. */
export type NodeSpec = [string, number, number, string, Ref | Card];
/** [from, to, label?, flags?]: d dashed, a async (dashed, meaning async), v or h side, 2 two-way, - no arrowhead. */
export type LinkSpec = [string, string, string?, string?];
/** [column, row, columns, rows, name, color?]: a dashed boundary around a block of grid cells. */
export type ZoneSpec = [number, number, number, number, string, string?];

export type Spec = { nodes: NodeSpec[]; links?: LinkSpec[]; zones?: ZoneSpec[]; stages?: ZoneSpec[]; hint: string; title?: string };

export const CW = 200;
export const RH = 160;
const ICON_W = 120;
const ICON_H = 100;

const cellBox = (col: number, row: number, cols: number, rows: number, pad: number) => ({
  x: col * CW - pad, y: row * RH - pad - 20, w: (cols - 1) * CW + ICON_W + pad * 2, h: (rows - 1) * RH + ICON_H + pad * 2 + 20,
});

export function build(spec: Spec): Skeleton[] {
  const s = new Sketch();
  let serial = 0;
  const id = (prefix: string) => `${prefix}-${(serial += 1)}`;
  if (spec.title) s.add({ ...text(-30, -110, spec.title, { size: 26 }), id: id("title") });
  for (const [col, row, cols, rows, name, color = "#868e96"] of spec.zones ?? []) {
    const box = cellBox(col, row, cols, rows, 26);
    s.add({ ...rect(box.x, box.y, box.w, box.h, { stroke: color, dashed: true, width: 1.5, round: true }), id: id("zone") },
      { ...text(box.x + 12, box.y + 8, name, { size: 14, stroke: color }), id: id("zone-name") });
  }
  for (const [nodeId, col, row, name, ref] of spec.nodes) {
    const x = col * CW;
    const y = row * RH;
    if ("card" in ref) {
      const w = ref.w ?? 150;
      const h = ref.h ?? 72;
      const at = [x + (ICON_W - w) / 2, y + (ICON_H - h) / 2] as const;
      const style = { fill: ref.fill, label: name, round: true, fontSize: 15 };
      s.node(nodeId, ref.shape === "diamond" ? diamond(at[0], at[1], w, h, style) : ref.shape === "ellipse" ? ellipse(at[0], at[1], w, h, style) : rect(at[0], at[1], w, h, style));
    } else {
      const group = `g-${nodeId}`;
      s.node(nodeId,
        { type: "rectangle", x, y, width: ICON_W, height: ICON_H, strokeColor: "transparent", backgroundColor: "transparent", fillStyle: "solid", strokeWidth: 1, roundness: null,
          groupIds: [group], label: { text: name, fontSize: 14, verticalAlign: "bottom", strokeColor: INK } },
        { type: "image", id: `${nodeId}-icon`, x: x + ICON_W / 2 - 26, y: y + 6, width: 52, height: 52, iconSrc: ref.src, customData: ref.tag, groupIds: [group] });
    }
  }
  for (const [from, to, label, flags = ""] of spec.links ?? []) {
    s.link(from, to, {
      label, dashed: flags.includes("d") || flags.includes("a"), side: flags.includes("v") ? "v" : flags.includes("h") ? "h" : undefined,
      start: flags.includes("2") ? "arrow" : null, end: flags.includes("-") ? null : "arrow", meaning: flags.includes("a") ? "async" : undefined,
    });
  }
  // Stages become frames around everything inside them.
  const frames = (spec.stages ?? []).map(([col, row, cols, rows, name]) => ({ name, box: cellBox(col, row, cols, rows, 36) }));
  for (const { name, box } of frames) {
    const inside = s.items.filter((item) => typeof item.id === "string" && item.type !== "arrow" && (item.x as number) >= box.x && (item.y as number) >= box.y
      && (item.x as number) + ((item.width as number) ?? 0) <= box.x + box.w && (item.y as number) + ((item.height as number) ?? 0) <= box.y + box.h);
    s.frame(id("stage"), name, box.x, box.y, box.w, box.h, inside.map((item) => item.id as string));
  }
  // The hint sits under everything, frames included, so no frame clips it.
  const bottom = Math.max(...s.items.map((item) => (item.y as number) + ((item.height as number) ?? 0)));
  const left = Math.min(...s.items.map((item) => item.x as number));
  s.add({ ...text(left, bottom + 36, `Fill in: ${spec.hint}`, { size: 14, stroke: MUTED }), id: id("hint") });
  return s.items;
}

/** Appends a "fill in" hint under generated content (sequence, timeline, mind map, table). */
export function withHint(items: Skeleton[], hint: string): Skeleton[] {
  const bottom = Math.max(...items.map((item) => (item.y as number) + ((item.height as number) ?? 0)));
  const left = Math.min(...items.map((item) => item.x as number));
  return [...items, text(left, bottom + 36, `Fill in: ${hint}`, { size: 14, stroke: MUTED })];
}
