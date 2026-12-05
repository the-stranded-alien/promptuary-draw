"use client";

import * as Tabs from "@radix-ui/react-tabs";
import {
  Check, Cloud, Database, Info, Keyboard, MousePointerClick, Paintbrush, PenTool, RotateCcw, Download, HardDrive, Upload,
} from "@/icons";
import packageJson from "../../../package.json";
import { CLOUD_ICONS, PROVIDERS } from "@/lib/cloudIcons";
import { ICON_PACKS } from "@/lib/iconPacks";
import { useRef, useState } from "react";
import { accentVariants, normalizeHex } from "@/lib/color";
import { downloadTextFile } from "@/lib/diagramFormats";
import { ACCENTS, CANVAS_BACKGROUNDS, THEMES } from "@/lib/preferences";
import { exportThemeFile, parseThemeFile } from "@/lib/themeFile";
import type { Settings } from "@/lib/preferences";
import { BrandMark } from "./Header";
import type { SaveState } from "./useBoards";
import type { SettingsController } from "./useSettings";
import { Button, Dialog, Segmented, Switch } from "./ui";
import { startTour } from "./OnboardingTour";
import styles from "./SettingsDialog.module.css";

export type SettingsTab = "appearance" | "canvas" | "library" | "behavior" | "data" | "shortcuts" | "about";

const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

export const SHORTCUTS: { group: string; items: [string, string][] }[] = [
  { group: "Workspace", items: [["Command palette", `${mod} K`], ["Search the library", "/"], ["Toggle library", `${mod} \\`], ["Focus mode", `${mod} .`], ["Settings", `${mod} ,`], ["Import a file", `${mod} O`], ["Save a Promptuary Draw file", `${mod} S`], ["Copy as PNG", "⇧ Alt C"]] },
  { group: "Tools", items: [["Select", "V or 1"], ["Hand (pan)", "H"], ["Rectangle", "R or 2"], ["Diamond", "D or 3"], ["Ellipse", "O or 4"], ["Arrow", "A or 5"], ["Line", "L or 6"], ["Draw", "P or 7"], ["Text", "T or 8"], ["Image", "9"], ["Eraser", "E or 0"], ["Frame", "F"]] },
  { group: "Editing", items: [["Undo / redo", `${mod} Z / ${mod} ⇧ Z`], ["Duplicate", `${mod} D`], ["Group / ungroup", `${mod} G / ${mod} ⇧ G`], ["Bring forward / send backward", `${mod} ] / ${mod} [`], ["Lock / unlock", `${mod} ⇧ L`], ["Find and replace", `${mod} F`]] },
  { group: "View", items: [["Zoom to fit", "⇧ 1"], ["Zoom to selection", "⇧ 2"], ["Reset zoom", `${mod} 0`], ["Toggle grid", `${mod} '`], ["Snap to objects", "Alt S"], ["Pan", "Space + drag"]] },
  { group: "Presenting", items: [["Next frame or step", "→ or Space"], ["Previous", "← or Backspace"], ["First / last", "Home / End"], ["Laser pointer", "L"], ["End", "Esc"]] },
];

const NAV: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
  { id: "appearance", label: "Appearance", icon: <Paintbrush size={15} /> },
  { id: "canvas", label: "Canvas", icon: <PenTool size={15} /> },
  { id: "library", label: "Library", icon: <Cloud size={15} /> },
  { id: "behavior", label: "Behavior", icon: <MousePointerClick size={15} /> },
  { id: "data", label: "Data & backup", icon: <Database size={15} /> },
  { id: "shortcuts", label: "Shortcuts", icon: <Keyboard size={15} /> },
  { id: "about", label: "About", icon: <Info size={15} /> },
];

const SECTION_KEYS: Partial<Record<SettingsTab, (keyof Settings)[]>> = {
  appearance: ["theme", "accent", "customAccent", "corners", "density", "motion", "contrast"],
  canvas: ["canvasStyle", "font", "arrowType", "strokeWidth", "canvasBackground", "canvasPattern", "showMinimap", "gridOnNewBoards", "snapOnNewBoards"],
  library: ["provider", "iconSize", "labelIcons", "showRecents", "showClassicShapes", "matchTechLogos"],
  behavior: ["openLibraryOnStart", "showEmptyGuide", "confirmClear"],
};

function Row({ title, description, children, id }: { title: string; description?: string; children: React.ReactNode; id?: string }) {
  return (
    <div className={styles.row}>
      <div><strong id={id}>{title}</strong>{description && <p>{description}</p>}</div>
      <div className={styles.control}>{children}</div>
    </div>
  );
}

function SectionHeader({ title, description, onReset }: { title: string; description: string; onReset?: () => void }) {
  return (
    <header className={styles.sectionHeader}>
      <div><h3>{title}</h3><p>{description}</p></div>
      {onReset && <Button size="sm" variant="ghost" onClick={onReset}><RotateCcw size={13} />Reset</Button>}
    </header>
  );
}

export default function SettingsDialog({ open, tab, onTabChange, onOpenChange, settings: controller, saveState, boardCount, onExportBackup, onImportBackup }: {
  open: boolean;
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  onOpenChange: (open: boolean) => void;
  settings: SettingsController;
  saveState: SaveState;
  boardCount: number;
  onExportBackup: () => void;
  onImportBackup: () => void;
}) {
  const { settings, update, reset } = controller;
  const resetSection = (section: SettingsTab) => () => reset(SECTION_KEYS[section] ?? []);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Settings" width={760}>
      <Tabs.Root value={tab} onValueChange={(value) => onTabChange(value as SettingsTab)} className={styles.root} orientation="vertical">
        <Tabs.List className={styles.nav} aria-label="Settings sections">
          {NAV.map((item) => (
            <Tabs.Trigger key={item.id} value={item.id} className={styles.navItem}>{item.icon}{item.label}</Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="appearance" className={styles.panel}>
          <SectionHeader title="Appearance" description="How Promptuary Draw looks on this device." onReset={resetSection("appearance")} />
          <div className={styles.block}>
            <strong className={styles.blockTitle}>Theme</strong>
            <div className={styles.themeGrid} role="radiogroup" aria-label="Theme">
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  role="radio"
                  aria-checked={settings.theme === theme.id}
                  className={styles.themeCard}
                  onClick={() => update({ theme: theme.id })}
                >
                  <span className={styles.themePreview} style={theme.id === "system"
                    ? { background: "linear-gradient(135deg, #ffffff 50%, #16142a 50%)" }
                    : { background: theme.swatch[1] }}>
                    {theme.id !== "system" && (
                      <>
                        <i style={{ background: theme.swatch[0], borderColor: `${theme.swatch[2]}22` }} />
                        <b style={{ background: theme.swatch[2] }} />
                        <em />
                      </>
                    )}
                  </span>
                  <span className={styles.themeLabel}>{theme.label}{settings.theme === theme.id && <Check size={13} />}</span>
                </button>
              ))}
            </div>
          </div>
          <div className={styles.block}>
            <strong className={styles.blockTitle}>Accent color</strong>
            <div className={styles.accents} role="radiogroup" aria-label="Accent color">
              {ACCENTS.map((accent) => (
                <button key={accent.id} type="button" role="radio" aria-checked={settings.accent === accent.id} className={styles.accent} onClick={() => update({ accent: accent.id })}>
                  <i style={{ background: `linear-gradient(135deg, ${accent.color}, ${accent.color2})` }} />
                  {accent.label}
                </button>
              ))}
              <button type="button" role="radio" aria-checked={settings.accent === "custom"} className={styles.accent} onClick={() => update({ accent: "custom" })}>
                <i style={{ background: settings.customAccent }} />
                Custom
              </button>
            </div>
            {settings.accent === "custom" && <CustomAccent color={settings.customAccent} onChange={(customAccent) => update({ accent: "custom", customAccent })} />}
          </div>
          <Row title="Corners" description="Sharp edges, or softer rounded ones.">
            <Segmented label="Corners" value={settings.corners} onChange={(corners) => update({ corners })} options={[{ value: "sharp", label: "Sharp" }, { value: "rounded", label: "Rounded" }]} />
          </Row>
          <Row title="Density" description="Compact fits more on smaller screens.">
            <Segmented label="Density" value={settings.density} onChange={(density) => update({ density })} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
          </Row>
          <ThemeFile settings={settings} onImport={update} />
          <Row title="Motion" description="Animations for menus, dialogs, and panels.">
            <Segmented label="Motion" value={settings.motion} onChange={(motion) => update({ motion })} options={[{ value: "system", label: "System" }, { value: "full", label: "On" }, { value: "reduce", label: "Reduced" }]} />
          </Row>
          <Row title="Contrast" description="Stronger borders and text. System follows your device's setting.">
            <Segmented label="Contrast" value={settings.contrast} onChange={(contrast) => update({ contrast })} options={[{ value: "system", label: "System" }, { value: "normal", label: "Standard" }, { value: "more", label: "High" }]} />
          </Row>
        </Tabs.Content>

        <Tabs.Content value="canvas" className={styles.panel}>
          <SectionHeader title="Canvas" description="Defaults for new shapes and inserted items. Existing shapes keep their style." onReset={resetSection("canvas")} />
          <Row title="Canvas style" description="Precise uses clean lines. Sketch uses a hand-drawn look.">
            <Segmented label="Canvas style" value={settings.canvasStyle} onChange={(canvasStyle) => update({ canvasStyle })} options={[{ value: "precise", label: "Precise" }, { value: "sketch", label: "Sketch" }]} />
          </Row>
          <Row title="Font" description="Used for new text and labels.">
            <Segmented label="Font" value={settings.font} onChange={(font) => update({ font })} options={[{ value: "sans", label: "Sans" }, { value: "hand", label: "Hand-drawn" }, { value: "code", label: "Code" }]} />
          </Row>
          <Row title="Arrows" description="Elbow arrows route around shapes at right angles.">
            <Segmented label="Arrow type" value={settings.arrowType} onChange={(arrowType) => update({ arrowType })} options={[{ value: "elbow", label: "Elbow" }, { value: "round", label: "Curved" }, { value: "sharp", label: "Straight" }]} />
          </Row>
          <Row title="Stroke width">
            <Segmented label="Stroke width" value={String(settings.strokeWidth) as "1" | "2" | "4"} onChange={(value) => update({ strokeWidth: Number(value) as Settings["strokeWidth"] })} options={[{ value: "1", label: "Thin" }, { value: "2", label: "Regular" }, { value: "4", label: "Bold" }]} />
          </Row>
          <Row title="Background for new boards">
            <div className={styles.swatches} role="radiogroup" aria-label="Background for new boards">
              {CANVAS_BACKGROUNDS.map((swatch) => (
                <button key={swatch.color} type="button" role="radio" aria-checked={settings.canvasBackground === swatch.color} aria-label={swatch.name} data-tooltip={swatch.name}
                  className={styles.swatch} style={{ background: swatch.color }} onClick={() => update({ canvasBackground: swatch.color })} />
              ))}
            </div>
          </Row>
          <Row title="Show grid on new boards" id="grid-new"><Switch label="Show grid on new boards" checked={settings.gridOnNewBoards} onChange={(gridOnNewBoards) => update({ gridOnNewBoards })} /></Row>
          <Row title="Snap to objects on new boards"><Switch label="Snap to objects on new boards" checked={settings.snapOnNewBoards} onChange={(snapOnNewBoards) => update({ snapOnNewBoards })} /></Row>
        </Tabs.Content>

        <Tabs.Content value="library" className={styles.panel}>
          <SectionHeader title="Library" description="Cloud icons and how they're added to the canvas." onReset={resetSection("library")} />
          <Row title="Default cloud" description="The provider shown first in the Cloud tab. Search always covers all of them.">
            <Segmented label="Default cloud" value={settings.provider} onChange={(provider) => update({ provider })} options={PROVIDERS.map((provider) => ({ value: provider.id, label: provider.label }))} />
          </Row>
          <Row title="Icon size" description="Size of cloud icons when added to the canvas.">
            <Segmented label="Icon size" value={String(settings.iconSize) as "48" | "64" | "96"} onChange={(value) => update({ iconSize: Number(value) as Settings["iconSize"] })} options={[{ value: "48", label: "Small" }, { value: "64", label: "Medium" }, { value: "96", label: "Large" }]} />
          </Row>
          <Row title="Label icons" description="Add the service name under each icon."><Switch label="Label icons" checked={settings.labelIcons} onChange={(labelIcons) => update({ labelIcons })} /></Row>
          <Row title="Show recently used"><Switch label="Show recently used" checked={settings.showRecents} onChange={(showRecents) => update({ showRecents })} /></Row>
          <Row title="Match tech logos" description="Text to diagram and infrastructure imports show brand logos for names like Kafka or Postgres. Logos are trademarks of their owners."><Switch label="Match tech logos" checked={settings.matchTechLogos} onChange={(matchTechLogos) => update({ matchTechLogos })} /></Row>
          <Row title="Classic shapes" description="List the earlier shape drawings beside the core shapes. Boards that use them are unaffected either way."><Switch label="Classic shapes" checked={settings.showClassicShapes} onChange={(showClassicShapes) => update({ showClassicShapes })} /></Row>
        </Tabs.Content>

        <Tabs.Content value="behavior" className={styles.panel}>
          <SectionHeader title="Behavior" description="How the workspace responds as you work." onReset={resetSection("behavior")} />
          <Row title="Open the library on start" description="On small screens the library always starts closed."><Switch label="Open the library on start" checked={settings.openLibraryOnStart} onChange={(openLibraryOnStart) => update({ openLibraryOnStart })} /></Row>
          <Row title="Show the empty-board guide" description="Quick actions on a blank board."><Switch label="Show the empty-board guide" checked={settings.showEmptyGuide} onChange={(showEmptyGuide) => update({ showEmptyGuide })} /></Row>
          <Row title="Welcome tour" description="A three-step tour of the library, the command palette, and export."><Button size="sm" variant="secondary" onClick={() => { onOpenChange(false); window.setTimeout(startTour, 200); }}>Replay tour</Button></Row>
          <Row title="Confirm before clearing a board"><Switch label="Confirm before clearing a board" checked={settings.confirmClear} onChange={(confirmClear) => update({ confirmClear })} /></Row>
        </Tabs.Content>

        <Tabs.Content value="data" className={styles.panel}>
          <SectionHeader title="Data & backup" description="Everything stays in this browser." />
          <div className={styles.callout}>
            <HardDrive size={16} />
            <p>Boards and preferences are stored only in this browser. Nothing is uploaded. Clearing site data removes them, so download a backup regularly.</p>
          </div>
          <Row title={`${boardCount} board${boardCount === 1 ? "" : "s"} on this device`}
            description={saveState.kind === "error" ? "The last change couldn't be saved." : saveState.at ? `Last saved ${new Date(saveState.at).toLocaleString()}` : "Saved automatically as you work."}>
            <span />
          </Row>
          <Row title="Workspace backup" description="One file with every board, recent versions, saved shapes, and settings. Importing adds boards as copies and never overwrites.">
            <div className={styles.actions}>
              <Button onClick={onImportBackup}><Upload size={14} />Import</Button>
              <Button variant="primary" onClick={onExportBackup}><Download size={14} />Download</Button>
            </div>
          </Row>
        </Tabs.Content>

        <Tabs.Content value="shortcuts" className={styles.panel}>
          <SectionHeader title="Keyboard shortcuts" description={`Press ${mod} K anywhere to search every action.`} />
          <div className={styles.shortcutColumns}>
            {SHORTCUTS.map((group) => (
              <section key={group.group} className={styles.shortcutGroup}>
                <h4>{group.group}</h4>
                <dl>
                  {group.items.map(([label, keys]) => <div key={label}><dt>{label}</dt><dd><kbd>{keys}</kbd></dd></div>)}
                </dl>
              </section>
            ))}
          </div>
        </Tabs.Content>

        <Tabs.Content value="about" className={styles.panel}>
          <div className={styles.about}>
            <BrandMark size={44} />
            <div><strong>Promptuary Draw</strong><p>Version {packageJson.version} · Architecture diagrams that stay on your device.</p></div>
          </div>
          <dl className={styles.facts}>
            {PROVIDERS.map((provider) => (
              <div key={provider.id}>
                <dt><i style={{ background: provider.color }} />{provider.label} icons</dt>
                <dd>{provider.source}. {CLOUD_ICONS[provider.id].length} icons.<small>{provider.terms}</small></dd>
              </div>
            ))}
            {ICON_PACKS.filter((pack) => pack.id !== "mine").map((pack) => (
              <div key={pack.id}>
                <dt>{pack.label}</dt>
                <dd>{pack.source}. License: {pack.license}.<small>{pack.terms}</small></dd>
              </div>
            ))}
            <div><dt>Licenses</dt><dd><a href="/third-party-notices.txt" target="_blank" rel="noreferrer">Open-source and icon notices</a></dd></div>
          </dl>
        </Tabs.Content>
      </Tabs.Root>
    </Dialog>
  );
}

/** Any accent color; shows the variants used on light and dark themes when they differ. */
function CustomAccent({ color, onChange }: { color: string; onChange: (color: string) => void }) {
  const [draft, setDraft] = useState(color);
  const [prev, setPrev] = useState(color);
  if (prev !== color) { setPrev(color); setDraft(color); }
  const variants = accentVariants(color);
  const commit = (value: string) => {
    const hex = normalizeHex(value);
    if (hex) onChange(hex);
    else setDraft(color);
  };
  const adjusted = [variants.light.accent !== color && `${variants.light.accent} on light themes`, variants.dark.accent !== color && `${variants.dark.accent} on dark themes`].filter(Boolean);
  return (
    <div className={styles.customAccent}>
      <input type="color" value={color} onChange={(event) => onChange(event.target.value)} aria-label="Custom accent color" className={styles.colorInput} />
      <input
        className={styles.hexInput}
        value={draft}
        aria-label="Custom accent hex value"
        spellCheck={false}
        maxLength={7}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={(event) => commit(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter") commit(event.currentTarget.value); }}
      />
      <span className={styles.variants} aria-hidden>
        <i style={{ background: variants.light.accent }} role="img" aria-label="Light themes" />
        <i style={{ background: variants.dark.accent }} role="img" aria-label="Dark themes" />
      </span>
      <p className={styles.hint} aria-live="polite">
        {adjusted.length ? `Adjusted for readable contrast: ${adjusted.join(", ")}.` : "Meets contrast on every theme as is."}
      </p>
    </div>
  );
}

function ThemeFile({ settings, onImport }: { settings: Settings; onImport: (patch: Partial<Settings>) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const load = async (file: File) => {
    try {
      onImport(parseThemeFile(await file.text()));
      setMessage(`Applied ${file.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Couldn't read this theme.");
    }
  };
  return (
    <Row title="Theme file" description={message || "Share your theme, accent, corners, and density as a small JSON file."}>
      <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Theme file to import" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void load(file); }} />
      <Button size="sm" onClick={() => input.current?.click()}><Upload size={13} />Import</Button>
      <Button size="sm" onClick={() => { downloadTextFile("promptuary-draw-theme.json", exportThemeFile(settings), "application/json"); setMessage("Theme downloaded."); }}><Download size={13} />Export</Button>
    </Row>
  );
}
