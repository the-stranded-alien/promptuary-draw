"use client";

// Styles: board kits, shape and connector styles, cloud palettes, text styles, and your own styles.
// Sections lead with what the selection can use: connectors for an arrow, shape styles for a shape.

import { useEffect, useRef, useState } from "react";
import { Download, Trash2, Upload } from "@/icons";
import { STYLE_PRESETS } from "@/lib/stylePresets";
import type { StylePreset } from "@/lib/stylePresets";
import { BOARD_KITS, TEXT_STYLES } from "@/lib/styleKits";
import type { BoardKit, TextStyle } from "@/lib/styleKits";
import { CUSTOM_STYLES_KEY, exportCustomStyles, mergeCustomStyles, parseCustomStyles, readCustomStyles, writeCustomStyles } from "@/lib/customStyles";
import type { CustomStyles } from "@/lib/customStyles";
import type { SelectionKind } from "../useCanvasView";
import { useNotify } from "../Toasts";
import { Button } from "../ui";
import { Empty, Section, StyleTile, matches } from "./parts";
import styles from "../LibraryPanel.module.css";

export const useStyleMatches = (needle: string) => STYLE_PRESETS.filter((preset) => matches(needle, preset.name, preset.group, preset.legend));

export type StyleActions = {
  onApplyStyle: (preset: StylePreset) => void;
  onPreviewKit: (kit: BoardKit | null) => void;
  onApplyKit: (kit: BoardKit) => void;
  onApplyText: (style: TextStyle) => void;
  onAddLegend: () => void;
  /** The selection's style, or null with a reason shown to the user. */
  onCaptureStyle: (name: string) => StylePreset | null;
  onCaptureKit: (name: string) => BoardKit | null;
};

type SectionId = "kits" | "shape" | "provider" | "connector" | "text" | "mine";
const ORDER: Record<SelectionKind, SectionId[]> = {
  none: ["kits", "shape", "connector", "provider", "text", "mine"],
  shape: ["shape", "provider", "mine", "kits", "text", "connector"],
  connector: ["connector", "mine", "kits", "shape", "provider", "text"],
  text: ["text", "kits", "mine", "shape", "provider", "connector"],
};

export function StylesTab({ query, needle, selectionKind, styleMatches, actions }: {
  query: string; needle: string; selectionKind: SelectionKind; styleMatches: StylePreset[]; actions: StyleActions;
}) {
  const [custom, setCustomState] = useState<CustomStyles>(readCustomStyles);
  const [status, setStatus] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const setCustom = (next: CustomStyles) => { setCustomState(next); writeCustomStyles(next); };
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === CUSTOM_STYLES_KEY) setCustomState(readCustomStyles()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const notify = useNotify();
  const removeStyle = (kind: "presets" | "kits", id: string) => {
    const removed = custom[kind].find((entry) => entry.id === id);
    if (!removed) return;
    setCustom({ ...custom, [kind]: custom[kind].filter((entry) => entry.id !== id) });
    const back: CustomStyles = { presets: [], kits: [], [kind]: [removed] };
    notify(`Removed “${removed.name}”`, { action: { label: "Undo", run: () => setCustom(mergeCustomStyles(readCustomStyles(), back)) } });
  };

  const kits = BOARD_KITS.filter((kit) => matches(needle, kit.name, kit.description, "kit theme"));
  const texts = TEXT_STYLES.filter((style) => matches(needle, style.name, "text font"));
  const myPresets = custom.presets.filter((preset) => matches(needle, preset.name));
  const myKits = custom.kits.filter((kit) => matches(needle, kit.name));

  const saveStyle = () => {
    const preset = actions.onCaptureStyle(`My style ${custom.presets.length + 1}`);
    if (preset) { setCustom({ ...custom, presets: [preset, ...custom.presets] }); setStatus(`Saved “${preset.name}”.`); }
  };
  const saveKit = () => {
    const kit = actions.onCaptureKit(`My kit ${custom.kits.length + 1}`);
    if (kit) { setCustom({ ...custom, kits: [kit, ...custom.kits] }); setStatus(`Saved “${kit.name}” from this board.`); }
  };
  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([exportCustomStyles(custom)], { type: "application/json" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "promptuary-draw-styles.json" });
    link.click();
    URL.revokeObjectURL(url);
  };
  const importFile = async (file: File | undefined) => {
    if (!file) return;
    const incoming = parseCustomStyles(await file.text());
    const total = incoming.presets.length + incoming.kits.length;
    if (!total) { setStatus("That file has no Promptuary Draw styles."); return; }
    setCustom(mergeCustomStyles(custom, incoming));
    setStatus(`Imported ${total} style${total === 1 ? "" : "s"}.`);
  };

  const hint = selectionKind === "none" ? "Nothing selected: kits restyle the whole board; other styles become the default for new items."
    : selectionKind === "connector" ? "Arrow selected: connector styles also label what the line means." : "Click a style to apply it to the selection.";

  const presetGrid = (group: "shape" | "provider" | "connector", list: StylePreset[], remove?: (id: string) => void) => (
    <div className={group === "connector" ? styles.connectorGrid : styles.styleGrid}>
      {list.map((preset) => (
        <div key={preset.id} className={styles.mine}>
          <StyleTile preset={preset} onApply={() => actions.onApplyStyle(preset)} />
          {remove && <button type="button" className={styles.mineRemove} aria-label={`Remove ${preset.name}`} onClick={() => remove(preset.id)}><Trash2 size={11} /></button>}
        </div>
      ))}
    </div>
  );

  const sections: Record<SectionId, React.ReactNode> = {
    kits: (kits.length > 0 || myKits.length > 0) && (
      <Section key="kits" title="Board kits" count={kits.length + myKits.length} action={<span className={styles.hint}>Hover to preview</span>}>
        <div className={styles.kitGrid} onMouseLeave={() => actions.onPreviewKit(null)}>
          {[...myKits, ...kits].map((kit) => (
            <div key={kit.id} className={styles.mine}>
              <KitTile kit={kit} onPreview={actions.onPreviewKit} onApply={() => actions.onApplyKit(kit)} />
              {myKits.includes(kit) && <button type="button" className={styles.mineRemove} aria-label={`Remove ${kit.name}`} onClick={() => removeStyle("kits", kit.id)}><Trash2 size={11} /></button>}
            </div>
          ))}
        </div>
      </Section>
    ),
    shape: styleMatches.some((preset) => preset.group === "shape") && <Section key="shape" title="Shape styles" count={styleMatches.filter((preset) => preset.group === "shape").length}>{presetGrid("shape", styleMatches.filter((preset) => preset.group === "shape"))}</Section>,
    provider: styleMatches.some((preset) => preset.group === "provider") && <Section key="provider" title="Cloud palettes" count={styleMatches.filter((preset) => preset.group === "provider").length}>{presetGrid("provider", styleMatches.filter((preset) => preset.group === "provider"))}</Section>,
    connector: styleMatches.some((preset) => preset.group === "connector") && (
      <Section key="connector" title="Connectors" count={styleMatches.filter((preset) => preset.group === "connector").length}
        action={<Button size="sm" variant="ghost" onClick={actions.onAddLegend}>Add legend</Button>}>
        {presetGrid("connector", styleMatches.filter((preset) => preset.group === "connector"))}
      </Section>
    ),
    text: texts.length > 0 && (
      <Section key="text" title="Text styles" count={texts.length}>
        <div className={styles.textStyles}>
          {texts.map((style) => (
            <button key={style.id} type="button" data-tile className={styles.textStyle} onClick={() => actions.onApplyText(style)} aria-label={`${style.name}: ${style.fontSize}px`} data-tooltip={`${style.name}: ${style.fontSize}px`}>
              <span style={{ fontSize: Math.min(style.fontSize, 26), fontFamily: style.font === "code" ? "ui-monospace, monospace" : undefined, color: style.color }}>{style.sample}</span>
              <small>{style.fontSize}px</small>
            </button>
          ))}
        </div>
      </Section>
    ),
    mine: (
      <Section key="mine" title="Your styles" count={custom.presets.length + custom.kits.length}>
        <div className={styles.mineActions}>
          <Button size="sm" onClick={saveStyle} disabled={selectionKind === "none" || selectionKind === "text"}>Save style from selection</Button>
          <Button size="sm" onClick={saveKit}>Save board as kit</Button>
          <Button size="sm" variant="ghost" onClick={exportFile} disabled={!custom.presets.length && !custom.kits.length}><Download size={13} /> Export</Button>
          <Button size="sm" variant="ghost" onClick={() => fileInput.current?.click()}><Upload size={13} /> Import</Button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden aria-label="Import styles"
            onChange={(event) => { void importFile(event.target.files?.[0]); event.target.value = ""; }} />
        </div>
        <p className={styles.hint} role="status">{status}</p>
        {myPresets.length > 0 && presetGrid("shape", myPresets.filter((preset) => preset.group === "shape"), (id) => removeStyle("presets", id))}
        {myPresets.some((preset) => preset.group === "connector") && presetGrid("connector", myPresets.filter((preset) => preset.group === "connector"), (id) => removeStyle("presets", id))}
      </Section>
    ),
  };

  const shown = ORDER[selectionKind].map((id) => sections[id]).filter(Boolean);
  return (
    <>
      <p className={styles.styleHint} data-active={selectionKind !== "none" || undefined}>{hint}</p>
      {shown}
      {needle && !styleMatches.length && !kits.length && !texts.length && <Empty>No styles match “{query}”.</Empty>}
    </>
  );
}

function KitTile({ kit, onPreview, onApply }: { kit: BoardKit; onPreview: (kit: BoardKit | null) => void; onApply: () => void }) {
  return (
    <button type="button" data-tile className={styles.kitTile} onMouseEnter={() => onPreview(kit)} onClick={onApply} aria-label={`${kit.name}: ${kit.description}`} data-tooltip={`${kit.name}: ${kit.description}`}>
      <svg viewBox="0 0 96 56" aria-hidden="true">
        <rect width="96" height="56" rx="4" fill={kit.background} />
        <rect x="8" y="10" width="30" height="18" rx="3" fill={kit.palette[0]} stroke={kit.stroke} strokeWidth="1.5" />
        <rect x="58" y="10" width="30" height="18" rx="3" fill={kit.palette[1] ?? kit.palette[0]} stroke={kit.stroke} strokeWidth="1.5" />
        <line x1="38" y1="19" x2="56" y2="19" stroke={kit.connector} strokeWidth="1.5" />
        <rect x="33" y="36" width="30" height="14" rx="3" fill={kit.palette[2] ?? kit.palette[0]} stroke={kit.stroke} strokeWidth="1.5" />
      </svg>
      <span>{kit.name}</span>
    </button>
  );
}
