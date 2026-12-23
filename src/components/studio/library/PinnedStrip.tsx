"use client";

// The pinned strip at the top of each library tab: favorites first, then recently used items
// of that tab's kind. One row that scrolls sideways, so it never pushes the catalog far down.

import { useEffect, useMemo, useState } from "react";
import { LayoutTemplate, Palette, Shapes, SquareDashed } from "@/icons";
import { BOUNDARIES } from "@/lib/canvas";
import type { DragPayload } from "@/lib/canvas";
import { CLOUD_ICONS_BY_ID } from "@/lib/cloudIcons";
import { findPackIcon, packOf } from "@/lib/iconPacks";
import type { PackIcon } from "@/lib/iconPacks";
import { ALL_BUILT_IN_SHAPES } from "@/lib/libraryCatalog";
import type { ShapeItem } from "@/lib/libraryCatalog";
import { STYLE_PRESETS } from "@/lib/stylePresets";
import type { StylePreset } from "@/lib/stylePresets";
import { startDrag } from "./parts";
import { TEMPLATE_ENTRIES } from "./templateEntries";
import styles from "../LibraryPanel.module.css";

export type PinTab = "cloud" | "icons" | "shapes" | "templates" | "styles";
type Pin = { key: string; name: string; tab: PinTab; src?: string; glyph?: React.ReactNode; payload?: DragPayload; style?: StylePreset };

const LIMIT = 16;

/** What a key refers to, without loading anything (pack icons resolve separately). */
function resolve(key: string, saved: ShapeItem[]): Pin | null {
  const icon = CLOUD_ICONS_BY_ID.get(key);
  if (icon) return { key, name: icon.name.replace(/^(Amazon|AWS|Azure) /, ""), tab: "cloud", src: icon.src, payload: { kind: "icon", id: key } };
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  if (kind === "boundary") {
    const preset = BOUNDARIES.find((entry) => entry.id === id);
    return preset ? { key, name: preset.name, tab: "cloud", glyph: <SquareDashed size={20} />, payload: { kind: "boundary", id } } : null;
  }
  if (kind === "style") {
    const preset = STYLE_PRESETS.find((entry) => entry.id === id);
    return preset ? { key, name: preset.name, tab: "styles", glyph: <Palette size={20} color={preset.stroke} />, style: preset } : null;
  }
  if (kind === "template" || kind === "diagram" || kind === "layout" || (kind === "shape" && id.startsWith("tpl-"))) {
    const entry = TEMPLATE_ENTRIES.find((candidate) => candidate.payload.kind === kind && candidate.payload.id === id);
    return entry ? { key, name: entry.name, tab: "templates", glyph: <LayoutTemplate size={20} />, payload: entry.payload } : null;
  }
  if (kind === "shape") {
    const item = [...saved, ...ALL_BUILT_IN_SHAPES].find((entry) => entry.id === id);
    return item ? { key, name: item.name, tab: "shapes", glyph: <Shapes size={20} />, payload: { kind: "shape", id } } : null;
  }
  return null;
}

export function PinnedStrip({ tab, favorites, recents, savedShapes, onInsert, onApplyStyle }: {
  tab: PinTab;
  favorites: string[];
  recents: string[];
  savedShapes: ShapeItem[];
  onInsert: (payload: DragPayload) => void;
  onApplyStyle: (preset: StylePreset) => void;
}) {
  // Pack icons live in lazily loaded catalogs; load just the ones pinned here.
  const [packIcons, setPackIcons] = useState<Record<string, PackIcon>>({});
  const packKeys = useMemo(() => [...favorites, ...recents].filter((key) => packOf(key) && !packIcons[key]), [favorites, recents, packIcons]);
  useEffect(() => {
    if (tab !== "icons" || !packKeys.length) return;
    let cancelled = false;
    void Promise.all(packKeys.map((key) => findPackIcon(key))).then((found) => {
      if (cancelled) return;
      setPackIcons((current) => ({ ...current, ...Object.fromEntries(found.filter((icon): icon is PackIcon => Boolean(icon)).map((icon) => [icon.id, icon])) }));
    });
    return () => { cancelled = true; };
  }, [packKeys, tab]);

  const pins = useMemo(() => {
    const toPin = (key: string): Pin | null => {
      const pack = packIcons[key];
      if (pack) return { key, name: pack.name, tab: "icons", src: pack.src, payload: { kind: "pack-icon", id: key } };
      return resolve(key, savedShapes);
    };
    const seen = new Set<string>();
    const list: (Pin & { favorite: boolean })[] = [];
    for (const [keys, favorite] of [[favorites, true], [recents, false]] as const) {
      for (const key of keys) {
        if (seen.has(key)) continue;
        seen.add(key);
        const pin = toPin(key);
        if (pin && pin.tab === tab) list.push({ ...pin, favorite });
      }
    }
    return list.slice(0, LIMIT);
  }, [favorites, packIcons, recents, savedShapes, tab]);

  if (!pins.length) return null;
  const hasFavourites = pins.some((pin) => pin.favorite);
  return (
    <section className={styles.pinned} aria-label="Favourites and recent">
      <h3 className={styles.pinnedHead}>{hasFavourites ? (pins.every((pin) => pin.favorite) ? "Favourites" : "Favourites and recent") : "Recent"}</h3>
      <div className={styles.pinnedRow}>
        {pins.map((pin) => (
          <button
            key={pin.key}
            type="button"
            data-tile
            className={styles.pinnedItem}
            data-favorite={pin.favorite || undefined}
            draggable={Boolean(pin.payload)}
            onDragStart={pin.payload ? (event) => startDrag(event, pin.payload!) : undefined}
            onClick={() => (pin.style ? onApplyStyle(pin.style) : pin.payload && onInsert(pin.payload))}
            aria-label={`${pin.name}${pin.favorite ? " (favorite)" : ""}`} data-tooltip={`${pin.name}${pin.favorite ? " (favorite)" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {pin.src ? <img src={pin.src} alt="" width={26} height={26} draggable={false} /> : <span className={styles.pinnedGlyph} aria-hidden>{pin.glyph}</span>}
            <span>{pin.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
