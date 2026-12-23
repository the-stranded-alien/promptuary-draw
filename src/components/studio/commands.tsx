"use client";

// Everything the ⌘K palette can do: actions, boards, icons from every cloud,
// templates, and styles.

import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeftRight, Boxes, FileStack, History, LayoutGrid, ListChecks, Paintbrush, Presentation, ClipboardCopy, Download, FileCode2, FileImage, FileInput, FilePlus2, Grid3x3, LayoutTemplate, Library,
  Frame, LifeBuoy, ListOrdered, Magnet, MessageSquareQuote, Network, Search, StickyNote, Tag, Maximize, Focus, Monitor, PanelLeft, Palette, PenTool, Settings as SettingsIcon, ShieldCheck, Sparkles, Trash2, Video, Wind, Workflow,
} from "@/icons";
import { LAYOUT_MODES } from "@/lib/autoLayout";
import { NOTE_COLORS } from "@/lib/notes";
import type { NoteColor } from "@/lib/notes";
import { GENERATORS } from "@/lib/generators";
import type { GeneratorId } from "@/lib/generators";
import type { LayoutMode } from "@/lib/autoLayout";
import { BOUNDARIES, LAYOUTS } from "@/lib/canvas";
import type { DragPayload } from "@/lib/canvas";
import { ALL_CLOUD_ICONS, PROVIDERS, providerInfo } from "@/lib/cloudIcons";
import type { ExportFormat } from "@/lib/fileIO";
import type { LocalBoard } from "@/lib/localWorkspace";
import { MOD_PREFIX as mod } from "@/lib/platform";
import { ACCENTS, THEMES } from "@/lib/preferences";
import type { Provider, Settings } from "@/lib/preferences";
import { STARTER_TEMPLATES } from "@/lib/starterTemplates";
import type { ViewChange, ViewState, ZoomMode } from "./useCanvasView";
import type { LibraryTab } from "./LibraryPanel";
import { SECTIONS } from "./sections";
import type { SettingsTab } from "./sections";
import type { BoardPanel } from "./ToolPanels";

export type CommandGroup = "Suggested" | "Actions" | "Boards" | "Icons" | "Templates" | "Appearance";

export type Command = {
  id: string;
  group: CommandGroup;
  label: string;
  /** Extra words that should match, lower case. */
  keywords?: string;
  hint?: string;
  shortcut?: string;
  icon?: ReactNode;
  /** Shown before the user types anything. */
  suggested?: boolean;
  run: () => void;
};


type Options = {
  open: boolean;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  boards: LocalBoard[];
  activeBoardId?: string;
  view: ViewState;
  favorites: string[];
  recents: string[];
  onOpenBoard: (id: string) => void;
  onCreateBoard: () => void;
  onImport: () => void;
  onExport: (format: ExportFormat | "copy-svg" | "animated") => void;
  onViewChange: (change: ViewChange) => void;
  onZoom: (mode: ZoomMode) => void;
  onOpenSettings: (tab?: SettingsTab) => void;
  onOpenPanel: (panel: BoardPanel) => void;
  onOpenLibrary: (tab?: LibraryTab) => void;
  onToggleLibrary: () => void;
  onInsert: (payload: DragPayload) => void;
  onClearBoard: () => void;
  onSwapProvider: (provider: Provider) => void;
  onRestyleBoard: () => void;
  onOpenHistory: () => void;
  onOpenGallery: () => void;
  onOpenTemplates: () => void;
  onGenerate: (id: GeneratorId) => void;
  onPresent: () => void;
  onInsertLegend: () => void;
  onExportFrames: () => void;
  onToggleFocus: () => void;
  onTidy: (mode: LayoutMode) => void;
  onSticky: (color: NoteColor) => void;
  onCallout: () => void;
  onTag: () => void;
  onAddStep: () => void;
  onRenumberSteps: () => void;
  playing: boolean;
  onTogglePlay: () => void;
};

// eslint-disable-next-line @next/next/no-img-element
const iconImage = (src: string) => <img src={src} alt="" width={18} height={18} loading="lazy" draggable={false} />;

type Callbacks = Omit<Options, "open" | "settings" | "boards" | "activeBoardId" | "view" | "favorites" | "recents" | "playing">;

export function useCommands(options: Options): Command[] {
  const { open, settings, boards, activeBoardId, view, favorites, recents, playing } = options;
  // Commands call through a ref, so new callback identities don't rebuild the list.
  const latest = useRef<Callbacks>(options);
  useEffect(() => { latest.current = options; });
  const o = useMemo<Callbacks>(() => ({
    updateSettings: (patch) => latest.current.updateSettings(patch),
    onOpenBoard: (id) => latest.current.onOpenBoard(id),
    onCreateBoard: () => latest.current.onCreateBoard(),
    onImport: () => latest.current.onImport(),
    onExport: (format) => latest.current.onExport(format),
    onViewChange: (change) => latest.current.onViewChange(change),
    onZoom: (mode) => latest.current.onZoom(mode),
    onOpenSettings: (tab) => latest.current.onOpenSettings(tab),
    onOpenPanel: (panel) => latest.current.onOpenPanel(panel),
    onOpenLibrary: (tab) => latest.current.onOpenLibrary(tab),
    onToggleLibrary: () => latest.current.onToggleLibrary(),
    onInsert: (payload) => latest.current.onInsert(payload),
    onClearBoard: () => latest.current.onClearBoard(),
    onSwapProvider: (provider) => latest.current.onSwapProvider(provider),
    onRestyleBoard: () => latest.current.onRestyleBoard(),
    onOpenHistory: () => latest.current.onOpenHistory(),
    onOpenGallery: () => latest.current.onOpenGallery(),
    onOpenTemplates: () => latest.current.onOpenTemplates(),
    onGenerate: (id) => latest.current.onGenerate(id),
    onPresent: () => latest.current.onPresent(),
    onTogglePlay: () => latest.current.onTogglePlay(),
    onInsertLegend: () => latest.current.onInsertLegend(),
    onTidy: (mode) => latest.current.onTidy(mode),
    onSticky: (color) => latest.current.onSticky(color),
    onCallout: () => latest.current.onCallout(),
    onTag: () => latest.current.onTag(),
    onAddStep: () => latest.current.onAddStep(),
    onRenumberSteps: () => latest.current.onRenumberSteps(),
    onExportFrames: () => latest.current.onExportFrames(),
    onToggleFocus: () => latest.current.onToggleFocus(),
  }), []);

  // Rebuilt only while the palette is open, so the long icon list doesn't cost anything otherwise.
  return useMemo(() => {
    if (!open) return [];
    const actions: Command[] = [
      { id: "new-board", group: "Actions", label: "New board", icon: <FilePlus2 size={16} />, run: o.onCreateBoard, suggested: true },
      { id: "gallery", group: "Actions", label: "All boards", keywords: "gallery home boards thumbnails tags browse", icon: <LayoutGrid size={16} />, run: o.onOpenGallery, suggested: true },
      { id: "history", group: "Actions", label: "Version history", keywords: "versions snapshots restore undo checkpoint save version", icon: <History size={16} />, run: o.onOpenHistory },
      { id: "import", group: "Actions", label: "Import a file…", keywords: "open drawio mermaid terraform plantuml cloudformation", shortcut: `${mod}O`, icon: <FileInput size={16} />, run: o.onImport, suggested: true },
      { id: "browse-icons", group: "Actions", label: "Browse cloud icons", keywords: "library aws azure gcp", shortcut: "/", icon: <Library size={16} />, run: () => o.onOpenLibrary("cloud"), suggested: true },
      ...GENERATORS.map((generator) => ({
        id: `generate-${generator.id}`, group: "Actions" as const, label: generator.id === "text" ? "Text to diagram" : `Generate ${generator.label.toLowerCase()}`,
        keywords: `generate create ${generator.keywords}`, icon: <Network size={16} />, run: () => o.onGenerate(generator.id), ...(generator.id === "text" ? { suggested: true } : {}),
      })),
      { id: "browse-templates", group: "Actions", label: "Browse templates", keywords: "starter layout diagram gallery flowchart sequence erd c4", icon: <LayoutTemplate size={16} />, run: o.onOpenTemplates },
      { id: "browse-styles", group: "Actions", label: "Browse style presets", keywords: "colour color palette preset connector", icon: <PenTool size={16} />, run: () => o.onOpenLibrary("styles") },
      { id: "focus-mode", group: "Actions", label: "Focus mode", keywords: "zen distraction free hide chrome header library", shortcut: `${mod}.`, icon: <Focus size={16} />, run: o.onToggleFocus },
      { id: "toggle-library", group: "Actions", label: "Show or hide the library", shortcut: `${mod}\\`, icon: <PanelLeft size={16} />, run: o.onToggleLibrary },
      { id: "export-png", group: "Actions", label: "Export as PNG…", keywords: "download image transparent 2x 4x scale frame selection", icon: <FileImage size={16} />, run: () => o.onExport("png") },
      { id: "export-frames", group: "Actions", label: "Export frames as PDF or ZIP", keywords: "pdf zip slides pages frames title block legend", icon: <FileStack size={16} />, run: o.onExportFrames },
      { id: "present", group: "Actions", label: "Present", keywords: "slides presentation fullscreen frames laser slideshow", icon: <Presentation size={16} />, run: o.onPresent, suggested: true },
      ...LAYOUT_MODES.map((mode) => ({ id: `tidy-${mode.value}`, group: "Actions" as const, label: `Auto-layout: ${mode.label.toLowerCase()}`, keywords: "tidy arrange layout organise organize elk graph clean up", icon: <Workflow size={16} />, run: () => o.onTidy(mode.value) })),
      { id: "step-badge", group: "Actions", label: "Add numbered step", keywords: "badge number step order sequence", icon: <ListOrdered size={16} />, run: o.onAddStep },
      { id: "renumber-steps", group: "Actions", label: "Renumber steps", keywords: "badge number step order fix", icon: <ListOrdered size={16} />, run: o.onRenumberSteps },
      { id: "legend", group: "Actions", label: "Insert legend", keywords: "key legend icons connectors explain", icon: <ListChecks size={16} />, run: o.onInsertLegend },
      { id: "export-animated", group: "Actions", label: "Export animation (GIF, SVG, WebM)…", keywords: "animated gif video webm flow moving connectors", icon: <Video size={16} />, run: () => o.onExport("animated") },
      { id: "export-svg", group: "Actions", label: "Export as SVG…", keywords: "download vector fonts frame selection", icon: <FileImage size={16} />, run: () => o.onExport("svg") },
      { id: "export-copy", group: "Actions", label: "Copy as PNG", keywords: "clipboard", shortcut: "⇧⌥C", icon: <ClipboardCopy size={16} />, run: () => o.onExport("clipboard") },
      { id: "export-copy-svg", group: "Actions", label: "Copy as SVG", keywords: "clipboard vector selection", icon: <ClipboardCopy size={16} />, run: () => o.onExport("copy-svg") },
      { id: "export-html", group: "Actions", label: "Export as read-only HTML", icon: <FileCode2 size={16} />, run: () => o.onExport("html") },
      { id: "export-file", group: "Actions", label: "Save a Promptuary Draw file", keywords: "export download", shortcut: `${mod}S`, icon: <Download size={16} />, run: () => o.onExport("forgeboard") },
      { id: "export-drawio", group: "Actions", label: "Export to diagrams.net", keywords: "drawio", icon: <FileCode2 size={16} />, run: () => o.onExport("drawio") },
      { id: "export-mermaid", group: "Actions", label: "Export as Mermaid", icon: <FileCode2 size={16} />, run: () => o.onExport("mermaid") },
      { id: "export-plantuml", group: "Actions", label: "Export as PlantUML", icon: <FileCode2 size={16} />, run: () => o.onExport("plantuml") },
      { id: "grid", group: "Actions", label: view.grid ? "Hide grid" : "Show grid", shortcut: `${mod}'`, icon: <Grid3x3 size={16} />, run: () => o.onViewChange({ grid: !view.grid }) },
      { id: "snap", group: "Actions", label: view.snap ? "Turn off snapping" : "Turn on snapping", icon: <Magnet size={16} />, run: () => o.onViewChange({ snap: !view.snap }) },
      { id: "fit", group: "Actions", label: "Zoom to fit", shortcut: "⇧1", icon: <Maximize size={16} />, run: () => o.onZoom("fit") },
      { id: "style", group: "Actions", label: settings.canvasStyle === "precise" ? "Switch to Sketch style" : "Switch to Precise style", keywords: "canvas hand-drawn clean", icon: <PenTool size={16} />, run: () => o.updateSettings(settings.canvasStyle === "precise" ? { canvasStyle: "sketch", font: "hand", arrowType: "round" } : { canvasStyle: "precise", font: "sans", arrowType: "elbow" }) },
      ...PROVIDERS.map((provider): Command => ({
        id: `swap-${provider.id}`, group: "Actions", label: `Swap icons to ${provider.label}`,
        keywords: "swap convert migrate provider equivalent replace cloud aws azure gcp", icon: <ArrowLeftRight size={16} />,
        hint: "Selection, or the whole board", run: () => o.onSwapProvider(provider.id),
      })),
      { id: "restyle", group: "Actions", label: `Apply ${settings.canvasStyle === "sketch" ? "Sketch" : "Precise"} style to this board`, keywords: "restyle canvas style font roughness arrows existing", icon: <Paintbrush size={16} />, run: o.onRestyleBoard },
      { id: "find", group: "Actions", label: "Find and replace", keywords: "search rename text labels replace all", shortcut: `${mod}F`, icon: <Search size={16} />, run: () => o.onOpenPanel("find") },
      { id: "play", group: "Actions", label: playing ? "Stop animations" : "Play animations", keywords: "animate flow connectors moving dots dashes preview motion", icon: <Wind size={16} />, run: () => o.onTogglePlay() },
      { id: "build", group: "Actions", label: "Step-by-step build", keywords: "animate reveal order steps build presentation sequence", icon: <ListOrdered size={16} />, run: () => o.onOpenPanel("build") },
      { id: "help", group: "Actions", label: "Help and shortcuts", keywords: "guide getting started keyboard shortcuts import export animation licence license what's new", icon: <LifeBuoy size={16} />, shortcut: "?", run: () => o.onOpenPanel("help"), suggested: true },
      { id: "frames", group: "Actions", label: "Frames", keywords: "frame navigator slides order reorder rename presentation", icon: <Frame size={16} />, run: () => o.onOpenPanel("frames") },
      ...NOTE_COLORS.map((color) => ({ id: `sticky-${color.id}`, group: "Actions" as const, label: `Add sticky note (${color.label.toLowerCase()})`, keywords: "sticky note post-it comment annotation", icon: <StickyNote size={16} />, run: () => o.onSticky(color.id) })),
      { id: "callout", group: "Actions", label: "Add callout to selection", keywords: "callout annotation pointer comment explain", icon: <MessageSquareQuote size={16} />, run: o.onCallout },
      { id: "tag", group: "Actions", label: "Add tag", keywords: "tag chip label pill badge", icon: <Tag size={16} />, run: o.onTag },
      { id: "review", group: "Actions", label: "Run architecture review", keywords: "check lint hygiene overlap dangling arrows grid icon size tidy", icon: <ShieldCheck size={16} />, run: () => o.onOpenPanel("review"), suggested: true },
      ...(settings.hideAi ? [] : [{ id: "ai", group: "Actions" as const, label: "Draft with on-device AI", keywords: "generate", icon: <Sparkles size={16} style={{ color: "var(--fb-ai)" }} />, run: () => o.onOpenPanel("ai") }]),
      { id: "settings", group: "Actions", label: "Open settings", shortcut: `${mod},`, icon: <SettingsIcon size={16} />, run: () => o.onOpenSettings() },
      ...SECTIONS.map((section): Command => ({ id: `settings-${section.id}`, group: "Actions", label: `Settings: ${section.label}`, keywords: section.keywords, icon: <SettingsIcon size={16} />, run: () => o.onOpenSettings(section.id) })),
      { id: "clear", group: "Actions", label: "Clear board…", keywords: "delete everything", icon: <Trash2 size={16} />, run: o.onClearBoard },
    ];
    const appearance: Command[] = [
      ...THEMES.map((theme): Command => ({
        id: `theme-${theme.id}`, group: "Appearance", label: `Theme: ${theme.label}`, keywords: "colour color mode dark light",
        hint: settings.theme === theme.id ? "Current" : undefined,
        icon: theme.id === "system" ? <Monitor size={16} /> : <span className="cmd-swatch" style={{ background: `linear-gradient(135deg, ${theme.swatch[0]} 50%, ${theme.swatch[1]} 50%)`, borderColor: theme.swatch[2] }} />,
        run: () => o.updateSettings({ theme: theme.id }),
      })),
      ...ACCENTS.map((accent): Command => ({
        id: `accent-${accent.id}`, group: "Appearance", label: `Accent: ${accent.label}`, keywords: "colour color",
        hint: settings.accent === accent.id ? "Current" : undefined,
        icon: <span className="cmd-swatch" style={{ background: `linear-gradient(135deg, ${accent.color}, ${accent.color2})` }} />,
        run: () => o.updateSettings({ accent: accent.id }),
      })),
      { id: "corners", group: "Appearance", label: settings.corners === "sharp" ? "Use rounded corners" : "Use sharp corners", icon: <Palette size={16} />, run: () => o.updateSettings({ corners: settings.corners === "sharp" ? "rounded" : "sharp" }) },
      { id: "density", group: "Appearance", label: settings.density === "compact" ? "Use comfortable density" : "Use compact density", icon: <Palette size={16} />, run: () => o.updateSettings({ density: settings.density === "compact" ? "comfortable" : "compact" }) },
    ];
    const boardCommands: Command[] = boards.map((board) => ({
      id: `board-${board.id}`, group: "Boards", label: board.name, keywords: "switch open board",
      hint: board.id === activeBoardId ? "Open" : new Date(board.updatedAt).toLocaleDateString(),
      icon: <Boxes size={16} />, run: () => o.onOpenBoard(board.id),
    }));
    const suggestedIcons = new Set([...favorites, ...recents].slice(0, 6));
    const icons: Command[] = ALL_CLOUD_ICONS.map((icon) => ({
      id: `icon-${icon.id}`, group: "Icons", label: icon.name, keywords: `${icon.keywords} ${icon.provider} ${providerInfo(icon.provider).label.toLowerCase()} icon`,
      hint: providerInfo(icon.provider).short, icon: iconImage(icon.src), suggested: suggestedIcons.has(icon.id),
      run: () => o.onInsert({ kind: "icon", id: icon.id }),
    }));
    const templates: Command[] = [
      ...STARTER_TEMPLATES.map((template): Command => ({
        id: `template-${template.id}`, group: "Templates", label: template.name.replace(" • ", ": "), keywords: `${template.description} starter template`.toLowerCase(),
        hint: template.provider ? providerInfo(template.provider).short : undefined, icon: <LayoutTemplate size={16} />,
        run: () => o.onInsert({ kind: "template", id: template.id }),
      })),
      ...LAYOUTS.map((layout): Command => ({
        id: `layout-${layout.id}`, group: "Templates", label: `Layout: ${layout.name}`, keywords: layout.description.toLowerCase(),
        icon: <LayoutTemplate size={16} />, run: () => o.onInsert({ kind: "layout", id: layout.id }),
      })),
      ...BOUNDARIES.map((preset): Command => ({
        id: `boundary-${preset.id}`, group: "Templates", label: `Boundary: ${preset.name}`, keywords: `${preset.provider} group container frame`,
        hint: providerInfo(preset.provider).short, icon: <span className="cmd-swatch" style={{ borderColor: preset.color, borderStyle: preset.dashed ? "dashed" : "solid", background: "transparent" }} />,
        run: () => o.onInsert({ kind: "boundary", id: preset.id }),
      })),
    ];
    return [...actions, ...boardCommands, ...icons, ...templates, ...appearance];
  }, [o, open, settings, boards, activeBoardId, view.grid, view.snap, favorites, recents, playing]);
}
