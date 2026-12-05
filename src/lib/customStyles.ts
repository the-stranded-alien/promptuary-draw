// Your own styles: shape or connector styles saved from the selection, and kits saved from a whole
// board. Kept in localStorage and shareable as a small JSON file, for teams with a house style.

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { FONT_IDS } from "@/lib/canvas";
import type { BoardKit } from "@/lib/styleKits";
import type { StylePreset } from "@/lib/stylePresets";

export const CUSTOM_STYLES_KEY = "forgeboard-custom-styles";
export type CustomStyles = { presets: StylePreset[]; kits: BoardKit[] };
const EMPTY: CustomStyles = { presets: [], kits: [] };

const HEX = /^(#[0-9a-f]{3,8}|transparent)$/i;
const isPreset = (value: unknown): value is StylePreset => {
  const preset = value as StylePreset;
  return Boolean(preset) && typeof preset.id === "string" && typeof preset.name === "string" && (preset.group === "shape" || preset.group === "connector") && HEX.test(preset.stroke) && HEX.test(preset.fill);
};
const isKit = (value: unknown): value is BoardKit => {
  const kit = value as BoardKit;
  return Boolean(kit) && typeof kit.id === "string" && typeof kit.name === "string" && [kit.stroke, kit.text, kit.connector, kit.background].every((color) => typeof color === "string" && HEX.test(color))
    && Array.isArray(kit.palette) && kit.palette.length > 0 && kit.palette.every((color) => HEX.test(color)) && kit.font in FONT_IDS && (kit.roughness === 0 || kit.roughness === 1);
};

/** Validates a file or stored value, keeping only well-formed styles. */
export function parseCustomStyles(source: string): CustomStyles {
  try {
    const data = JSON.parse(source) as Partial<CustomStyles> & { forgeboardStyles?: Partial<CustomStyles> };
    const body = data.forgeboardStyles ?? data;
    return { presets: (body.presets ?? []).filter(isPreset), kits: (body.kits ?? []).filter(isKit) };
  } catch {
    return EMPTY;
  }
}

export const readCustomStyles = (): CustomStyles => {
  try { return parseCustomStyles(localStorage.getItem(CUSTOM_STYLES_KEY) ?? "{}"); } catch { return EMPTY; }
};
export const writeCustomStyles = (styles: CustomStyles) => {
  try { localStorage.setItem(CUSTOM_STYLES_KEY, JSON.stringify(styles)); } catch { /* storage full or blocked */ }
};

/** Merges incoming styles, replacing ones with the same id. */
export const mergeCustomStyles = (current: CustomStyles, incoming: CustomStyles): CustomStyles => ({
  presets: [...incoming.presets, ...current.presets.filter((preset) => !incoming.presets.some((next) => next.id === preset.id))],
  kits: [...incoming.kits, ...current.kits.filter((kit) => !incoming.kits.some((next) => next.id === kit.id))],
});

export const exportCustomStyles = (styles: CustomStyles) => JSON.stringify({ forgeboardStyles: { version: 1, ...styles } }, null, 2);

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const ARROWHEADS = new Set(["arrow", "triangle", "dot", "bar"]);
const head = (value: unknown) => (typeof value === "string" && ARROWHEADS.has(value) ? (value as StylePreset["end"]) : null);

/** A style taken from the first selected shape or connector, or null when nothing suitable is selected. */
export function presetFromSelection(selected: readonly ExcalidrawElement[], name: string): StylePreset | null {
  const element = selected.find((item) => item.type === "arrow" || item.type === "line") ?? selected.find((item) => item.type !== "text" && item.type !== "image" && item.type !== "frame");
  if (!element) return null;
  const connector = element.type === "arrow" || element.type === "line";
  const arrow = element as ExcalidrawElement & { startArrowhead?: unknown; endArrowhead?: unknown };
  return {
    id: newId("mine"), name, group: connector ? "connector" : "shape", stroke: element.strokeColor, fill: connector ? "transparent" : element.backgroundColor,
    fillStyle: element.fillStyle === "solid" || element.fillStyle === "hachure" || element.fillStyle === "cross-hatch" ? element.fillStyle : "solid",
    strokeWidth: element.strokeWidth, strokeStyle: element.strokeStyle,
    ...(connector ? { start: head(arrow.startArrowhead), end: head(arrow.endArrowhead) } : {}),
  };
}

const mostCommon = (values: string[], fallback: string) => {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? fallback;
};

/** A kit that reproduces the board's current look: its common colors, fills, font, and roughness. */
export function kitFromBoard(elements: readonly ExcalidrawElement[], background: string, name: string): BoardKit {
  const live = elements.filter((element) => !element.isDeleted && element.type !== "image" && element.type !== "frame");
  const shapes = live.filter((element) => element.type !== "text" && element.type !== "arrow" && element.type !== "line" && element.strokeColor !== "transparent");
  const texts = live.filter((element) => element.type === "text") as (ExcalidrawElement & { fontFamily: number })[];
  const fills = [...new Set(shapes.map((element) => element.backgroundColor).filter((color) => color !== "transparent" && HEX.test(color)))].slice(0, 6);
  const fontId = Number(mostCommon(texts.map((element) => String(element.fontFamily)), String(FONT_IDS.sans)));
  const font = (Object.keys(FONT_IDS) as (keyof typeof FONT_IDS)[]).find((key) => FONT_IDS[key] === fontId) ?? "sans";
  return {
    id: newId("kit"), name, description: "Saved from a board", font,
    roughness: shapes.filter((element) => element.roughness > 0).length > shapes.length / 2 ? 1 : 0,
    stroke: mostCommon(shapes.map((element) => element.strokeColor), "#1e1e1e"),
    text: mostCommon(texts.map((element) => element.strokeColor), "#1e1e1e"),
    connector: mostCommon(live.filter((element) => element.type === "arrow").map((element) => element.strokeColor), "#1e1e1e"),
    background: HEX.test(background) ? background : "#ffffff",
    palette: fills.length ? fills : ["#ffffff"],
  };
}
