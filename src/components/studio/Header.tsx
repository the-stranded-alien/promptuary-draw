"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle, Check, ChevronDown, ClipboardCopy, Copy, Download, FileCode2, FileImage, FileInput, FilePlus2,
  FileStack, Frame, Grid3x3, History, Map as MapIcon, LayoutGrid, LifeBuoy, ListChecks, Paintbrush, Presentation, Magnet, Maximize, Monitor, MoreHorizontal, Palette, PanelLeft, PanelLeftClose, PenLine,
  ScanSearch, Search, Settings, ShieldCheck, Sparkles, Trash2, Video, Wind, ZoomIn,
} from "@/icons";
import type { LocalBoard } from "@/lib/localWorkspace";
import { ACCENTS, CANVAS_BACKGROUNDS, THEMES } from "@/lib/preferences";
import type { Settings as AppSettings, ThemeBase } from "@/lib/preferences";
import type { ExportFormat } from "@/lib/fileIO";
import { MOD_PREFIX as mod } from "@/lib/platform";
import type { SettingsTab } from "./sections";
import type { SaveState } from "./useBoards";
import { Button, IconButton, Menu, MenuCheckItem, MenuItem, MenuLabel, MenuSeparator, Segmented } from "./ui";
import styles from "./Header.module.css";

import type { ViewChange, ViewState, ZoomMode } from "./useCanvasView";
import type { BoardPanel } from "./ToolPanels";
export type { ViewState };

type Props = {
  settings: AppSettings;
  base: ThemeBase;
  libraryOpen: boolean;
  boards: LocalBoard[];
  activeBoard?: LocalBoard;
  saveState: SaveState;
  view: ViewState;
  onToggleLibrary: () => void;
  onSettings: (patch: Partial<AppSettings>) => void;
  onOpenBoard: (id: string) => void;
  onCreateBoard: () => void;
  onRenameBoard: (id: string, name: string) => void;
  onDuplicateBoard: (id: string) => void;
  onOpenHistory: () => void;
  onOpenGallery: () => void;
  onPresent: () => void;
  onInsertLegend: () => void;
  onExportFrames: () => void;
  onDeleteBoard: (id: string) => void;
  onImport: () => void;
  onExport: (format: ExportFormat | "copy-svg" | "animated") => void;
  onViewChange: (change: ViewChange) => void;
  onZoom: (mode: ZoomMode) => void;
  onRestyleBoard: () => void;
  onOpenSettings: (tab?: SettingsTab) => void;
  onOpenPanel: (panel: BoardPanel) => void;
  onOpenPalette: () => void;
  onClearBoard: () => void;
  playing: boolean;
  onTogglePlay: () => void;
};

/** Draw's own mark, from the root brand/logos (never edited or recoloured). */
export function BrandMark({ size = 28 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/favicon.svg" width={size} height={size} alt="" aria-hidden="true" className="brand-mark" />;
}

/** "just now", "5 min ago", "2 h ago". */
function savedAgo(at: number) {
  const minutes = Math.floor((Date.now() - at) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} h ago`;
}

function SaveIndicator({ state }: { state: SaveState }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const interval = window.setInterval(() => tick((value) => value + 1), 30_000);
    return () => window.clearInterval(interval);
  }, []);
  if (state.kind === "error") return <span className={styles.save} data-kind="error" data-tooltip="Changes couldn't be saved in this browser. Export a backup."><AlertCircle size={13} />Not saved</span>;
  if (state.kind === "saving") return <span className={styles.save}>Saving…</span>;
  if (state.kind === "loading") return <span className={styles.save}>Loading…</span>;
  return (
    <span className={styles.save} data-tooltip={state.at ? `Saved on this device at ${new Date(state.at).toLocaleTimeString()}` : "Saved on this device"}>
      <Check size={13} />Saved{state.at ? <span className={styles.saveAgo}>{savedAgo(state.at)}</span> : null}
    </span>
  );
}

function BoardTitleInput({ initial, onDone }: { initial: string; onDone: (name: string | null) => void }) {
  const [draft, setDraft] = useState(initial);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.select(); }, []);
  return (
    <input
      ref={inputRef}
      className={styles.titleInput}
      value={draft}
      aria-label="Board name"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => onDone(draft)}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") onDone(draft);
        if (event.key === "Escape") onDone(null);
      }}
    />
  );
}

export default function Header(props: Props) {
  const { settings, libraryOpen, boards, activeBoard, saveState, view } = props;
  const [renaming, setRenaming] = useState(false);
  const startRename = () => setRenaming(true);

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <IconButton label={libraryOpen ? "Hide library" : "Show library"} onClick={props.onToggleLibrary} active={libraryOpen}>
          {libraryOpen ? <PanelLeftClose size={16} /> : <PanelLeft size={16} />}
        </IconButton>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a plain link: the app is one page */}
        <a className={styles.brand} href="/" aria-label="Promptuary Draw, home">
          <BrandMark />
          <span><span className={styles.family}>Promptuary </span><span className={styles.product}>Draw</span></span>
        </a>
        <span className={styles.slash} aria-hidden="true">/</span>

        {renaming ? (
          <BoardTitleInput
            initial={activeBoard?.name ?? ""}
            onDone={(name) => { if (name !== null && activeBoard) props.onRenameBoard(activeBoard.id, name); setRenaming(false); }}
          />
        ) : (
          <Menu
            align="start"
            width={280}
            trigger={
              <button className={styles.boardTrigger} onDoubleClick={startRename} data-tooltip="Switch, rename, or manage boards">
                <span className={styles.boardName}>{activeBoard?.name ?? "Untitled board"}</span>
                <ChevronDown size={14} />
              </button>
            }
          >
            <MenuLabel>Boards on this device</MenuLabel>
            <div className={styles.boardList}>
              {boards.map((board) => (
                <MenuItem key={board.id} icon={board.id === activeBoard?.id ? <Check size={14} /> : null} onSelect={() => props.onOpenBoard(board.id)}>
                  {board.name}
                </MenuItem>
              ))}
            </div>
            <MenuItem icon={<LayoutGrid size={14} />} onSelect={props.onOpenGallery}>All boards…</MenuItem>
            <MenuSeparator />
            <MenuItem icon={<FilePlus2 size={14} />} onSelect={props.onCreateBoard}>New board</MenuItem>
            <MenuItem icon={<FileInput size={14} />} onSelect={props.onImport} shortcut={`${mod}O`}>Import file…</MenuItem>
            <MenuSeparator />
            <MenuItem icon={<PenLine size={14} />} onSelect={() => setTimeout(startRename, 0)}>Rename</MenuItem>
            <MenuItem icon={<Copy size={14} />} onSelect={() => activeBoard && props.onDuplicateBoard(activeBoard.id)}>Duplicate</MenuItem>
            <MenuItem icon={<History size={14} />} onSelect={props.onOpenHistory}>Version history…</MenuItem>
            <MenuItem icon={<Trash2 size={14} />} danger disabled={boards.length < 2} onSelect={() => activeBoard && props.onDeleteBoard(activeBoard.id)}>
              Delete board
            </MenuItem>
          </Menu>
        )}
        <SaveIndicator state={saveState} />
      </div>

      <div className={styles.right}>
        <Segmented
          label="Canvas style"
          value={settings.canvasStyle}
          onChange={(canvasStyle) => props.onSettings(canvasStyle === "sketch"
            ? { canvasStyle, font: settings.font === "sans" ? "hand" : settings.font, arrowType: settings.arrowType === "elbow" ? "round" : settings.arrowType }
            : { canvasStyle, font: settings.font === "hand" ? "sans" : settings.font, arrowType: settings.arrowType === "round" ? "elbow" : settings.arrowType })}
          options={[
            { value: "precise", label: "Precise", title: "Clean lines and text for new shapes" },
            { value: "sketch", label: "Sketch", title: "Hand-drawn lines and text for new shapes" },
          ]}
        />

        <Menu trigger={<Button variant="ghost" size="sm" className={styles.viewMenu}>View<ChevronDown size={13} /></Button>} width={240}>
          <MenuCheckItem checked={view.grid} onCheckedChange={(grid) => props.onViewChange({ grid })} shortcut={`${mod}'`}>
            <span className={styles.withIcon}><Grid3x3 size={14} />Grid</span>
          </MenuCheckItem>
          <MenuCheckItem checked={view.snap} onCheckedChange={(snap) => props.onViewChange({ snap })} shortcut="Alt+S">
            <span className={styles.withIcon}><Magnet size={14} />Snap to objects</span>
          </MenuCheckItem>
          <MenuSeparator />
          <MenuLabel>Canvas background</MenuLabel>
          {CANVAS_BACKGROUNDS.map((swatch) => (
            <MenuItem
              key={swatch.color}
              icon={<span className={styles.swatch} style={{ background: swatch.color }} data-selected={(settings.canvasPattern === "plain" && view.background.toLowerCase() === swatch.color) || undefined} />}
              onSelect={() => props.onViewChange({ background: swatch.color })}
            >
              {swatch.name}
            </MenuItem>
          ))}
          <MenuLabel>Backdrop</MenuLabel>
          <MenuItem icon={<span className={styles.swatch} data-pattern="dots" data-selected={settings.canvasPattern === "dots" || undefined} />} onSelect={() => props.onSettings({ canvasPattern: "dots" })}>Dot grid</MenuItem>
          <MenuItem icon={<span className={styles.swatch} data-pattern="blueprint" data-selected={settings.canvasPattern === "blueprint" || undefined} />} onSelect={() => props.onSettings({ canvasPattern: "blueprint" })}>Blueprint grid</MenuItem>
          <MenuSeparator />
          <MenuCheckItem checked={props.playing} onCheckedChange={props.onTogglePlay}>
            <span className={styles.withIcon}><Wind size={14} />Play animations</span>
          </MenuCheckItem>
          <MenuCheckItem checked={settings.showMinimap} onCheckedChange={(showMinimap) => props.onSettings({ showMinimap })}>
            <span className={styles.withIcon}><MapIcon size={14} />Minimap</span>
          </MenuCheckItem>
          <MenuItem icon={<Maximize size={14} />} onSelect={() => props.onZoom("fit")} shortcut="Shift+1">Zoom to fit</MenuItem>
          <MenuItem icon={<ScanSearch size={14} />} disabled={!view.hasSelection} onSelect={() => props.onZoom("selection")} shortcut="Shift+2">Zoom to selection</MenuItem>
          <MenuItem icon={<ZoomIn size={14} />} onSelect={() => props.onZoom("reset")} shortcut={`${mod}0`}>Reset zoom</MenuItem>
          <MenuSeparator />
          <MenuItem icon={<Paintbrush size={14} />} onSelect={props.onRestyleBoard}>
            Apply {settings.canvasStyle === "sketch" ? "Sketch" : "Precise"} style to this board
          </MenuItem>
        </Menu>

        <Menu trigger={<IconButton label="More actions"><MoreHorizontal size={16} /></IconButton>} width={250}>
          <MenuItem icon={<Presentation size={14} />} onSelect={props.onPresent}>Present</MenuItem>
          <MenuItem icon={<ListChecks size={14} />} onSelect={props.onInsertLegend}>Insert legend</MenuItem>
          <MenuSeparator />
          <MenuItem icon={<Search size={14} />} onSelect={() => props.onOpenPanel("find")}>Find and replace</MenuItem>
          <MenuItem icon={<Frame size={14} />} onSelect={() => props.onOpenPanel("frames")}>Frames</MenuItem>
          <MenuItem icon={<ShieldCheck size={14} />} onSelect={() => props.onOpenPanel("review")}>Architecture review</MenuItem>
          {!settings.hideAi && <MenuItem icon={<Sparkles size={14} style={{ color: "var(--fb-ai)" }} />} onSelect={() => props.onOpenPanel("ai")}>Draft with on-device AI</MenuItem>}
          <MenuSeparator />
          <MenuItem icon={<Trash2 size={14} />} danger onSelect={props.onClearBoard}>Clear board…</MenuItem>
        </Menu>

        <Menu trigger={<Button variant="primary" size="sm" aria-label="Export" data-tour="export"><Download size={14} /><span className={styles.collapsible}>Export</span></Button>} width={264}>
          <MenuLabel>Image</MenuLabel>
          <MenuItem icon={<ClipboardCopy size={14} />} onSelect={() => props.onExport("clipboard")} shortcut="⇧⌥C">Copy as PNG</MenuItem>
          <MenuItem icon={<ClipboardCopy size={14} />} onSelect={() => props.onExport("copy-svg")}>Copy as SVG</MenuItem>
          <MenuItem icon={<FileImage size={14} />} onSelect={() => props.onExport("png")}>PNG image…</MenuItem>
          <MenuItem icon={<FileImage size={14} />} onSelect={() => props.onExport("svg")}>SVG image…</MenuItem>
          <MenuItem icon={<Video size={14} />} onSelect={() => props.onExport("animated")}>Animated (GIF, SVG, video)…</MenuItem>
          <MenuItem icon={<FileStack size={14} />} onSelect={props.onExportFrames}>Frames as PDF or ZIP…</MenuItem>
          <MenuItem icon={<FileCode2 size={14} />} onSelect={() => props.onExport("html")}>Read-only HTML page</MenuItem>
          <MenuSeparator />
          <MenuLabel>Editable</MenuLabel>
          <MenuItem icon={<Download size={14} />} onSelect={() => props.onExport("forgeboard")} shortcut={`${mod}S`}>Draw file</MenuItem>
          <MenuItem icon={<FileCode2 size={14} />} onSelect={() => props.onExport("drawio")}>diagrams.net (.drawio)</MenuItem>
          <MenuItem icon={<FileCode2 size={14} />} onSelect={() => props.onExport("mermaid")}>Mermaid flowchart</MenuItem>
          <MenuItem icon={<FileCode2 size={14} />} onSelect={() => props.onExport("plantuml")}>PlantUML diagram</MenuItem>
        </Menu>

        <button type="button" className={styles.commandTrigger} data-tour="palette" onClick={props.onOpenPalette} aria-keyshortcuts="Meta+K" data-tooltip="Search commands, boards, and icons">
          <Search size={14} />
          <span className={styles.triggerText}>Search or jump to…</span>
          <kbd className={styles.collapsible} aria-hidden>{mod}K</kbd>
        </button>

        <Menu trigger={<IconButton className={styles.themeToggle} label="Theme and accent"><Palette size={16} /></IconButton>} width={268}>
          <MenuLabel>Theme</MenuLabel>
          <div className={styles.themeGrid} role="group" aria-label="Theme">
            {THEMES.map((theme) => (
              <MenuItem key={theme.id} onSelect={() => props.onSettings({ theme: theme.id })} icon={theme.id === "system" ? <Monitor size={14} /> : (
                <span className={styles.themeSwatch} style={{ background: `linear-gradient(135deg, ${theme.swatch[0]} 50%, ${theme.swatch[1]} 50%)`, borderColor: theme.swatch[2] }} />
              )}>
                <span className={styles.themeName}>{theme.label}{settings.theme === theme.id && <Check size={13} />}</span>
              </MenuItem>
            ))}
          </div>
          <MenuSeparator />
          <MenuLabel>Accent</MenuLabel>
          <div className={styles.accentRow} role="radiogroup" aria-label="Accent colour">
            {ACCENTS.map((accent) => (
              <button
                key={accent.id}
                type="button"
                role="radio"
                aria-checked={settings.accent === accent.id}
                aria-label={accent.label}
                data-tooltip={accent.label}
                className={styles.accentDot}
                style={{ background: `linear-gradient(135deg, ${accent.color}, ${accent.color2})` }}
                onClick={() => props.onSettings({ accent: accent.id })}
              />
            ))}
            <button
              type="button"
              role="radio"
              aria-checked={settings.accent === "custom"}
              aria-label="Custom accent"
              data-tooltip="Custom accent (pick in Settings)"
              className={styles.accentDot}
              data-custom
              style={{ background: settings.customAccent }}
              onClick={() => settings.accent === "custom" ? props.onOpenSettings("appearance") : props.onSettings({ accent: "custom" })}
            />
          </div>
          <MenuSeparator />
          <MenuItem icon={<Settings size={14} />} onSelect={() => props.onOpenSettings("appearance")}>More appearance settings…</MenuItem>
        </Menu>
        <IconButton label="Settings" onClick={() => props.onOpenSettings()}><Settings size={18} /></IconButton>
        <IconButton label="Help" onClick={() => props.onOpenPanel("help")}><LifeBuoy size={18} /></IconButton>
      </div>
    </header>
  );
}
