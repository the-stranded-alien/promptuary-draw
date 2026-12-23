"use client";

// Shared pieces of the library panel: sections, chips, tiles, previews, and keyboard movement.

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Star, X } from "@/icons";
import { BOUNDARIES, DRAG_MIME } from "@/lib/canvas";
import type { DragPayload, InsertStyle } from "@/lib/canvas";
import { categoryLabel, providerInfo } from "@/lib/cloudIcons";
import type { CloudIcon } from "@/lib/cloudIcons";
import { packInfo } from "@/lib/iconPacks";
import type { PackIcon } from "@/lib/iconPacks";
import type { ShapeItem } from "@/lib/libraryCatalog";
import type { StylePreset } from "@/lib/stylePresets";
import type { Provider, ThemeBase } from "@/lib/preferences";
import ItemPreview from "../ItemPreview";
import { cx } from "../ui";
import styles from "../LibraryPanel.module.css";

export type PreviewProps = { base: ThemeBase; insertStyle: InsertStyle };

export const matches = (needle: string, ...fields: (string | undefined)[]) => !needle || fields.some((field) => field?.toLowerCase().includes(needle));

export function startDrag(event: React.DragEvent, payload: DragPayload) {
  event.dataTransfer.setData(DRAG_MIME, JSON.stringify(payload));
  event.dataTransfer.effectAllowed = "copy";
  // Drag the item's own preview rather than the whole tile.
  const ghost = event.currentTarget.querySelector<HTMLElement>("img, [aria-hidden] > svg");
  if (ghost) {
    const box = ghost.getBoundingClientRect();
    event.dataTransfer.setDragImage(ghost, box.width / 2, box.height / 2);
  }
}

/** Favorites for every kind of item, keyed by itemKey(). */
export const FavoritesContext = createContext<{ favorites: ReadonlySet<string>; toggle: (key: string) => void }>({ favorites: new Set(), toggle: () => {} });

/** A star in a tile's corner that adds the item to the pinned strip. */
export function FavoriteStar({ itemKey, name }: { itemKey: string; name: string }) {
  const { favorites, toggle } = useContext(FavoritesContext);
  const on = favorites.has(itemKey);
  return (
    <button type="button" className={styles.star} data-on={on || undefined} aria-pressed={on}
      aria-label={on ? `Remove ${name} from favourites` : `Add ${name} to favourites`} onClick={() => toggle(itemKey)}>
      <Star size={12} fill={on ? "currentColor" : "none"} />
    </button>
  );
}

/** The current search, lowercased, so tiles can highlight what matched. */
export const NeedleContext = createContext("");

export function Highlight({ text }: { text: string }) {
  const needle = useContext(NeedleContext);
  const index = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (index < 0) return <>{text}</>;
  return <>{text.slice(0, index)}<mark className={styles.mark}>{text.slice(index, index + needle.length)}</mark>{text.slice(index + needle.length)}</>;
}

export function Section({ title, count, action, children, accent, id }: { title: React.ReactNode; count?: number; action?: React.ReactNode; children: React.ReactNode; accent?: string; id?: string }) {
  return (
    <section className={styles.section} id={id}>
      <header className={styles.sectionHeader}>
        <h3>{accent && <i className={styles.sectionDot} style={{ background: accent }} />}{title}{count !== undefined && <span>{count}</span>}</h3>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Chips<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; color?: string }[]; onChange: (value: T) => void; label: string }) {
  return (
    <div className={styles.chips} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" role="radio" aria-checked={value === option.value} className={styles.chip} onClick={() => onChange(option.value)}>
          {option.color && <i style={{ background: option.color }} />}
          {option.label}
        </button>
      ))}
    </div>
  );
}

export const TILE_SELECTOR = '[role="tabpanel"][data-state="active"] :is(button[draggable="true"], button[data-tile])';
export const tiles = (root: Element | null) => (root ? [...root.querySelectorAll<HTMLButtonElement>(TILE_SELECTOR)] : []);

/** Arrow keys move between tiles in reading order; up and down move by row. Up from the first row returns to search. */
export function moveBetweenTiles(event: React.KeyboardEvent<HTMLElement>) {
  const target = event.target as HTMLElement;
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key) || !target.matches(TILE_SELECTOR)) return;
  const list = tiles(event.currentTarget);
  const index = list.indexOf(target as HTMLButtonElement);
  if (index < 0) return;
  const box = target.getBoundingClientRect();
  const sameColumn = (step: 1 | -1) => {
    for (let i = index + step; i >= 0 && i < list.length; i += step) {
      const other = list[i].getBoundingClientRect();
      if ((step > 0 ? other.top > box.top + 4 : other.top < box.top - 4) && Math.abs(other.left - box.left) < box.width / 2) return i;
    }
    // Rows of different widths: fall back to the nearest tile in the next row.
    const next = list.findIndex((tile, i) => (step > 0 ? i > index && tile.getBoundingClientRect().top > box.top + 4 : false));
    if (step > 0) return next;
    for (let i = index - 1; i >= 0; i -= 1) if (list[i].getBoundingClientRect().top < box.top - 4) return i;
    return -1;
  };
  let to = -1;
  if (event.key === "ArrowRight") to = Math.min(list.length - 1, index + 1);
  else if (event.key === "ArrowLeft") to = Math.max(0, index - 1);
  else if (event.key === "Home") to = 0;
  else if (event.key === "End") to = list.length - 1;
  else to = sameColumn(event.key === "ArrowDown" ? 1 : -1);
  event.preventDefault();
  if (to >= 0) list[to].focus();
  else if (event.key === "ArrowUp") event.currentTarget.querySelector<HTMLInputElement>('input[aria-label="Search the library"]')?.focus();
}

export const CHUNK = 16; // four rows of four

/**
 * Long icon lists render in chunks of four rows. A chunk mounts its tiles (and starts loading
 * their images) only when it scrolls near the viewport, so a provider with hundreds of icons
 * costs a few dozen tiles up front.
 */
export function IconGrid<T extends { id: string }>({ icons, render }: { icons: T[]; render: (icon: T) => React.ReactNode }) {
  const chunks: T[][] = [];
  for (let i = 0; i < icons.length; i += CHUNK) chunks.push(icons.slice(i, i + CHUNK));
  return <>{chunks.map((chunk) => <IconChunk key={chunk[0].id} rows={Math.ceil(chunk.length / 4)}>{chunk.map(render)}</IconChunk>)}</>;
}

export function IconChunk({ rows, children }: { rows: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (shown || !node) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setShown(true); observer.disconnect(); }
    }, { rootMargin: "320px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [shown]);
  return (
    <div ref={ref} className={styles.iconGrid} style={shown ? undefined : { height: `calc(${rows} * (var(--fb-tile-h) + 2px))` }}>
      {shown ? children : null}
    </div>
  );
}

export function IconTile({ icon, showProvider, onInsert }: { icon: CloudIcon; showProvider: boolean; onInsert: () => void }) {
  const provider = providerInfo(icon.provider);
  return (
    <div className={styles.iconTile}>
      <button
        className={styles.iconButton}
        draggable
        onDragStart={(event) => startDrag(event, { kind: "icon", id: icon.id })}
        onClick={onInsert}
        data-title={`${icon.name}\n${provider.label} · ${categoryLabel(icon.category)}${icon.resource ? " · Resource icon" : ""}`}
        data-src={icon.src}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={icon.src} alt="" width={36} height={36} loading="lazy" draggable={false} />
        <span><Highlight text={icon.name.replace(/^(Amazon|AWS|Azure) /, "")} /></span>
        {showProvider && <i className={styles.providerBadge} style={{ background: provider.color }} role="img" aria-label={provider.label} />}
      </button>
      <FavoriteStar itemKey={icon.id} name={icon.name} />
    </div>
  );
}

/** A tile for an icon from an extra pack (tech logos, Kubernetes, generic). */
export function PackTile({ icon, onInsert }: { icon: PackIcon; onInsert: () => void }) {
  const pack = packInfo(icon.pack);
  const note = icon.placeholder ? "Labelled placeholder: this brand's logo isn't bundled"
    : icon.pack === "tech" ? `Trademark of its owner${icon.license ? ` · ${icon.license}` : ""}` : pack.license;
  return (
    <div className={styles.iconTile}>
      <button
        className={styles.iconButton}
        draggable
        onDragStart={(event) => startDrag(event, { kind: "pack-icon", id: icon.id })}
        onClick={onInsert}
        data-title={`${icon.name}\n${pack.label} · ${note}`}
        data-src={icon.src}
        data-placeholder={icon.placeholder || undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={icon.src} alt="" width={36} height={36} loading="lazy" draggable={false} />
        <span><Highlight text={icon.name} /></span>
      </button>
      <FavoriteStar itemKey={icon.id} name={icon.name} />
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}

export function BoundarySection({ presets, onInsert, showProvider }: { presets: typeof BOUNDARIES; onInsert: (payload: DragPayload) => void; showProvider?: boolean }) {
  if (!presets.length) return null;
  return (
    <Section title="Boundaries" count={presets.length} action={<span className={styles.hint}>Wraps the selection</span>}>
      <div className={styles.boundaryGrid}>
        {presets.map((preset) => (
          <button
            key={preset.id}
            className={styles.boundary}
            draggable
            onDragStart={(event) => startDrag(event, { kind: "boundary", id: preset.id })}
            onClick={() => onInsert({ kind: "boundary", id: preset.id })}
            data-tooltip={`${preset.name}: wraps selected shapes, or adds an empty boundary`}
          >
            <span style={{ borderColor: preset.color, borderStyle: preset.dashed ? "dashed" : "solid" }} />
            {preset.name}
            {showProvider && <em>{providerInfo(preset.provider).short}</em>}
          </button>
        ))}
      </div>
    </Section>
  );
}

export function StyleTile({ preset, onApply }: { preset: StylePreset; onApply: () => void }) {
  const dash = preset.strokeStyle === "dashed" ? "6 4" : preset.strokeStyle === "dotted" ? "1.5 4" : undefined;
  const width = Math.min(preset.strokeWidth ?? 2, 4);
  return (
    <div className={styles.favoritable}>
    <button className={styles.styleTile} data-tile onClick={onApply} aria-label={preset.name} data-plain-tooltip data-tooltip={`${preset.name}${preset.legend ? `, ${preset.legend}` : ""}: apply to selection or use for new ${preset.group === "connector" ? "arrows" : "shapes"}`}>
      <svg viewBox={preset.group === "connector" ? "0 0 96 24" : "0 0 64 40"} aria-hidden="true">
        {preset.group === "connector" ? (
          <>
            <line x1="8" y1="12" x2="88" y2="12" stroke={preset.stroke} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" className={styles.styleStroke} />
            {preset.end === "arrow" && <path d="M80 6 L88 12 L80 18" fill="none" stroke={preset.stroke} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" className={styles.styleStroke} />}
            {preset.end === "triangle" && <path d="M78 5 L90 12 L78 19 Z" fill={preset.stroke} className={styles.styleFill} />}
            {preset.end === "bar" && <line x1="88" y1="5" x2="88" y2="19" stroke={preset.stroke} strokeWidth={width} className={styles.styleStroke} />}
            {preset.start === "arrow" && <path d="M16 6 L8 12 L16 18" fill="none" stroke={preset.stroke} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" className={styles.styleStroke} />}
            {preset.end === "dot" && <circle cx="86" cy="12" r="4" fill={preset.stroke} className={styles.styleFill} />}
            {preset.start === "dot" && <circle cx="10" cy="12" r="4" fill={preset.stroke} className={styles.styleFill} />}
          </>
        ) : (
          <rect x="5" y="5" width="54" height="30" rx="4" fill={preset.fill === "transparent" ? "none" : preset.fill} stroke={preset.stroke}
            strokeWidth={width} strokeDasharray={dash} className={styles.styleShape} />
        )}
      </svg>
      <span>{preset.name}</span>
    </button>
    <FavoriteStar itemKey={`style:${preset.id}`} name={preset.name} />
    </div>
  );
}

export function ShapeTile({ item, base, insertStyle, onInsert, onRemoveSaved }: { item: ShapeItem; onInsert: (payload: DragPayload) => void; onRemoveSaved: (id: string) => void } & PreviewProps) {
  const build = useCallback(() => item.elements, [item.elements]);
  const tile = (
    <button
      className={styles.shapeTile}
      draggable
      onDragStart={(event) => startDrag(event, { kind: "shape", id: item.id })}
      onClick={() => onInsert({ kind: "shape", id: item.id })}
      aria-label={`${item.name}: click or drag to add`} data-tooltip={`${item.name}: click or drag to add`}
    >
      <ItemPreview id={`shape-${item.id}-${item.elements.length}`} build={build} style={insertStyle} theme={base} />
      <span><Highlight text={item.name} /></span>
    </button>
  );
  if (!item.custom) return <div className={styles.favoritable}>{tile}<FavoriteStar itemKey={`shape:${item.id}`} name={item.name} /></div>;
  return (
    <div className={styles.savedTile}>
      {tile}
      <button className={styles.removeSaved} onClick={() => onRemoveSaved(item.id)} aria-label={`Remove ${item.name} from your library`} data-tooltip="Remove from library"><X size={12} /></button>
    </div>
  );
}

export function TemplateCard({ id, name, description, provider, kind, build, payload, base, insertStyle, onInsert }: {
  id: string; name: string; description?: string; provider?: Provider; kind?: string; build: () => readonly unknown[]; payload: DragPayload; onInsert: (payload: DragPayload) => void;
} & PreviewProps) {
  const info = provider ? providerInfo(provider) : null;
  const key = payload.kind === "icon" || payload.kind === "pack-icon" ? payload.id : `${payload.kind}:${payload.id}`;
  return (
    <div className={styles.favoritable}>
      <button
        className={cx(styles.templateCard)}
        draggable
        onDragStart={(event) => startDrag(event, payload)}
        onClick={() => onInsert(payload)}
        title={`${name}${description ? `\n${description}` : ""}\nClick to add beside your diagram, or drag onto the canvas`}
      >
        <ItemPreview id={id} build={build} style={insertStyle} theme={base} />
        <span className={styles.templateText}>
          <strong><Highlight text={name} /></strong>
          <em style={info ? { color: info.color } : undefined}>{info?.short ?? kind ?? "Generic"}</em>
        </span>
      </button>
      <FavoriteStar itemKey={key} name={name} />
    </div>
  );
}
