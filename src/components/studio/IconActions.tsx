"use client";

// A small toolbar that floats above a selected cloud icon: replace, label,
// resize, and swap to another provider.

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Replace, Tag, TagsIcon } from "@/icons";
import { sceneCoordsToViewportCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { CLOUD_ICONS, PROVIDERS, providerInfo, searchIcons } from "@/lib/cloudIcons";
import type { CloudIcon } from "@/lib/cloudIcons";
import { ICON_SIZES, currentSize, replaceIcon, resizeIcon, selectedIcon, toggleLabel } from "@/lib/iconActions";
import type { IconSelection, IconSize } from "@/lib/iconActions";
import type { Provider } from "@/lib/preferences";
import { equivalentIcon } from "@/lib/providerSwap";
import { Dialog, Menu, MenuItem, MenuLabel, Segmented } from "./ui";
import styles from "./IconActions.module.css";
import type { Notify } from "./Toasts";

type Anchor = { selection: IconSelection; x: number; top: number; bottom: number };

export function IconActions({ api, fontFamily, notify }: { api: ExcalidrawImperativeAPI; fontFamily: number; notify: Notify }) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [replacing, setReplacing] = useState<IconSelection | null>(null);
  const key = useRef("");

  useEffect(() => api.onChange((elements, appState) => {
    const busy = appState.selectedElementsAreBeingDragged || appState.isResizing || appState.isRotating
      || appState.editingTextElement || appState.newElement || appState.activeTool.type !== "selection";
    const selection = busy ? null : selectedIcon(elements, appState);
    if (!selection) {
      if (key.current) { key.current = ""; setAnchor(null); }
      return;
    }
    const parts = [selection.image, ...(selection.label ? [selection.label] : [])];
    const minX = Math.min(...parts.map((part) => part.x));
    const maxX = Math.max(...parts.map((part) => part.x + part.width));
    const minY = Math.min(...parts.map((part) => part.y));
    const maxY = Math.max(...parts.map((part) => part.y + part.height));
    const top = sceneCoordsToViewportCoords({ sceneX: (minX + maxX) / 2, sceneY: minY }, appState);
    const bottom = sceneCoordsToViewportCoords({ sceneX: (minX + maxX) / 2, sceneY: maxY }, appState);
    const next = `${selection.image.id}:${selection.image.version}:${selection.label?.version ?? "-"}:${Math.round(top.x)}:${Math.round(top.y)}:${Math.round(bottom.y)}`;
    if (next === key.current) return;
    key.current = next;
    setAnchor({ selection, x: top.x, top: top.y, bottom: bottom.y });
  }), [api]);

  if (!anchor) return replacing ? <ReplaceDialog selection={replacing} onClose={() => setReplacing(null)} onPick={(icon) => void pick(icon)} /> : null;
  const { selection } = anchor;
  const size = currentSize(selection.image);
  // Sit above the icon; flip below when there's no room under the header.
  const above = anchor.top - 70 > 64;

  async function pick(icon: CloudIcon) {
    const target = replacing ?? anchor?.selection;
    setReplacing(null);
    if (!target) return;
    try {
      await replaceIcon(api, target, icon);
      notify(`Replaced with ${icon.name}.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Couldn't replace this icon.", { tone: "error" });
    }
  }

  return (
    <>
      <div
        className={styles.bar}
        role="toolbar"
        aria-label={`Actions for ${selection.icon.name}`}
        style={{ left: anchor.x, top: above ? anchor.top - 30 : anchor.bottom + 14 }}
        data-placement={above ? "above" : "below"}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <button type="button" className={styles.action} onClick={() => setReplacing(selection)} aria-label="Replace icon" data-tooltip="Replace icon">
          <Replace size={14} /><span>Replace</span>
        </button>
        <button type="button" className={styles.action} aria-pressed={Boolean(selection.label)} onClick={() => toggleLabel(api, selection, fontFamily)} aria-label={selection.label ? "Hide label" : "Show label"} data-tooltip={selection.label ? "Hide label" : "Show label"}>
          {selection.label ? <TagsIcon size={14} /> : <Tag size={14} />}<span>Label</span>
        </button>
        <span className={styles.divider} aria-hidden />
        <Segmented<IconSize>
          label="Icon size"
          value={size}
          options={(Object.keys(ICON_SIZES) as IconSize[]).map((value) => ({ value, label: value, title: `${ICON_SIZES[value]} px` }))}
          onChange={(value) => resizeIcon(api, selection, ICON_SIZES[value])}
        />
        <span className={styles.divider} aria-hidden />
        <Menu align="start" width={280} trigger={<button type="button" className={styles.action} data-tooltip="Equivalent in another cloud"><ArrowLeftRight size={14} /><span>Other clouds</span></button>}>
          <MenuLabel>{selection.icon.name} on other clouds</MenuLabel>
          {PROVIDERS.filter((provider) => provider.id !== selection.icon.provider).map((provider) => {
            const match = equivalentIcon(selection.icon, provider.id);
            return (
              <MenuItem
                key={provider.id}
                disabled={!match}
                // eslint-disable-next-line @next/next/no-img-element
                icon={match ? <img src={match.src} alt="" width={16} height={16} /> : <ArrowLeftRight size={14} />}
                onSelect={() => match && void pick(match)}
              >
                {provider.label}: {match?.name ?? "no close match"}
              </MenuItem>
            );
          })}
        </Menu>
      </div>
      {replacing && <ReplaceDialog selection={replacing} onClose={() => setReplacing(null)} onPick={(icon) => void pick(icon)} />}
    </>
  );
}

function ReplaceDialog({ selection, onClose, onPick }: { selection: IconSelection; onClose: () => void; onPick: (icon: CloudIcon) => void }) {
  const [provider, setProvider] = useState<Provider>(selection.icon.provider);
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchIcons(CLOUD_ICONS[provider], query).slice(0, 60), [provider, query]);
  // Without a query: the same service on other clouds, then the rest of its category.
  const similar = useMemo(() => {
    if (query.trim()) return [];
    const current = selection.icon;
    const others = PROVIDERS.map((entry) => entry.id).filter((id) => id !== current.provider)
      .map((id) => equivalentIcon(current, id)).filter((icon): icon is CloudIcon => Boolean(icon));
    const sameCategory = CLOUD_ICONS[current.provider].filter((icon) => icon.category === current.category && icon.id !== current.id).slice(0, 10);
    return [...others, ...sameCategory];
  }, [query, selection.icon]);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} icon={<Replace size={16} />} title="Replace icon" description={`Pick the icon to show instead of ${selection.icon.name}.`} width={520}>
      <div className={styles.replaceControls}>
        <input
          className={styles.search}
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${providerInfo(provider).label} icons`}
          aria-label="Search icons"
        />
        <Segmented<Provider> label="Provider" value={provider} options={PROVIDERS.map((entry) => ({ value: entry.id, label: entry.short }))} onChange={setProvider} />
      </div>
      {similar.length > 0 && (
        <>
          <h3 className={styles.similarTitle}>Similar</h3>
          <div className={styles.grid} role="list" aria-label="Similar icons">
            {similar.map((icon) => (
              <button key={icon.id} type="button" role="listitem" className={styles.tile} aria-label={`${icon.name} (${providerInfo(icon.provider).label})`} data-tooltip={`${icon.name} (${providerInfo(icon.provider).label})`} onClick={() => onPick(icon)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={icon.src} alt="" width={32} height={32} loading="lazy" draggable={false} />
                <span>{icon.name}</span>
              </button>
            ))}
          </div>
          <h3 className={styles.similarTitle}>All {providerInfo(provider).label} icons</h3>
        </>
      )}
      <div className={styles.grid} role="list" aria-label="Icons">
        {results.map((icon) => (
          <button key={icon.id} type="button" role="listitem" className={styles.tile} aria-label={icon.name} data-tooltip={icon.name} onClick={() => onPick(icon)} data-current={icon.id === selection.icon.id || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icon.src} alt="" width={32} height={32} loading="lazy" draggable={false} />
            <span>{icon.name}</span>
          </button>
        ))}
        {!results.length && <p className={styles.empty}>No icons match “{query}”.</p>}
      </div>
    </Dialog>
  );
}
