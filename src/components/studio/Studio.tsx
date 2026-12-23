"use client";

// Promptuary Draw's app shell: header, docked library, canvas, and secondary
// surfaces. The canvas engine supplies the drawing toolbar and the
// properties panel; everything around them is Promptuary Draw's. State lives in
// focused hooks (settings, boards, view, library, inserting, shortcuts).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Excalidraw, hashElementsVersion } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import "@excalidraw/excalidraw/index.css";
import { DRAG_MIME, applyCanvasDefaults, clientToScene, insertStyleFrom } from "@/lib/canvas";
import type { DragPayload } from "@/lib/canvas";
import { exportBoard, importIntoBoard, IMPORT_ACCEPT } from "@/lib/fileIO";
import type { ExportFormat } from "@/lib/fileIO";
import { applyStylePreset } from "@/lib/stylePresets";
import { applyKit, applyTextStyle, previewKit, restoreSnapshot, snapshotBoard, usedMeanings } from "@/lib/styleKits";
import type { BoardKit, KitSnapshot, TextStyle } from "@/lib/styleKits";
import { kitFromBoard, presetFromSelection } from "@/lib/customStyles";
import type { StylePreset } from "@/lib/stylePresets";
import { describeSwap, swapProvider } from "@/lib/providerSwap";
import { restyleBoard } from "@/lib/restyle";
import { insertLegend } from "@/lib/legend";
import { registerOfflineCache } from "@/lib/offline";
import type { Provider } from "@/lib/preferences";
import CommandPalette from "./CommandPalette";
import { useCommands } from "./commands";
import { IconActions } from "./IconActions";
import { ManageLibraryDialog } from "./ManageLibraryDialog";
import { BoardGallery } from "./BoardGallery";
import { SelectionActions } from "./SelectionActions";
import { autoLayout, LAYOUT_MODES } from "@/lib/autoLayout";
import type { LayoutMode } from "@/lib/autoLayout";
import { addStepBadge, badges, renumberSteps } from "@/lib/steps";
import { TemplateGallery } from "./TemplateGallery";
import { GenerateDialog } from "./GenerateDialog";
import type { GeneratorId } from "@/lib/generators";
import { templateBoardName } from "./library/templateEntries";
import type { TemplateEntry } from "./library/templateEntries";
import { ExportFramesDialog } from "./ExportFramesDialog";
import { ImageExportDialog } from "./ImageExportDialog";
import { isSheet, useLayout } from "./useLayout";
import { ResizeHandle } from "./ResizeHandle";
import type { ImageExportRequest } from "./ImageExportDialog";
import { copyImage } from "@/lib/imageExport";
import { Presentation } from "./Presentation";
import { ToastContext, Toasts, undoLastChange, useToasts } from "./Toasts";
import { Tooltips } from "./Tooltips";
import { IconStyleContext } from "@/icons";
import { CanvasHud, useBackdrop } from "./CanvasChrome";
import { VersionHistoryDialog } from "./VersionHistoryDialog";
import EmptyState from "./EmptyState";
import Header from "./Header";
import LibraryPanel from "./LibraryPanel";
import type { LibraryPanelHandle, LibraryTab } from "./LibraryPanel";
import SettingsDialog from "./SettingsDialog";
import type { SettingsTab } from "./sections";
import { WhatsNew } from "./WhatsNew";
import { PREF_KEYS } from "@/lib/preferences";
import { MY_ICONS_EVENT } from "@/lib/myIcons";
import { onOtherTab } from "@/lib/tabs";
import type { Settings } from "@/lib/preferences";
import { AIDraftPanel, ReviewPanel } from "./ToolPanels";
import type { BoardPanel } from "./ToolPanels";
import { BuildPanel, FindPanel, FramesPanel } from "./BoardPanels";
import { FlowOverlay } from "./FlowOverlay";
import { HelpPanel } from "./HelpPanel";
import { ErrorBoundary } from "./ErrorBoundary";
import { buildStepOf } from "@/lib/build";
import type { BuildMode } from "@/lib/build";
import { OnboardingTour } from "./OnboardingTour";
import { addCallout, addSticky, addTag } from "@/lib/notes";
import { Button, ConfirmDialog } from "./ui";
import { useBoards } from "./useBoards";
import { useDataSafety } from "./useDataSafety";
import { prewarmThumbs } from "./SceneThumb";
import { useCanvasView } from "./useCanvasView";
import type { ViewChange } from "./useCanvasView";
import { useIconPrefs } from "./useIconPrefs";
import { useInsert } from "./useInsert";
import { loadSavedLibrary, useSavedLibrary } from "./useSavedLibrary";
import { useSettings } from "./useSettings";
import { useShortcuts } from "./useShortcuts";
import styles from "./Studio.module.css";

type Confirm = { kind: "clear-board" } | null;

const EXCALIDRAW_UI = {
  canvasActions: {
    changeViewBackgroundColor: false,
    clearCanvas: false,
    export: false,
    loadScene: false,
    saveAsImage: false,
    saveToActiveFile: false,
    toggleTheme: null,
  },
} as const;

export default function Studio() {
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const libraryRef = useRef<LibraryPanelHandle>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const settingsCtl = useSettings();
  const { settings, update: applySettings, base } = settingsCtl;
  const layout = useLayout(settings.openLibraryOnStart);
  const { libraryOpen, setLibraryOpen, focus, setFocus } = layout;
  const [isEmpty, setIsEmpty] = useState(false);
  const [sceneVersion, setSceneVersion] = useState(0);
  const [panel, setPanel] = useState<BoardPanel | null>(null);
  const [settingsDialog, setSettingsDialog] = useState<{ open: boolean; tab: SettingsTab }>({ open: false, tab: "appearance" });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [manageLibraryOpen, setManageLibraryOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [generator, setGenerator] = useState<GeneratorId | null>(null);
  const [lastGenerator, setLastGenerator] = useState<GeneratorId>("text");
  const [presenting, setPresenting] = useState(false);
  /** View → Play animations: previews connector flow while editing (presenting turns it on). */
  const [playing, setPlaying] = useState(false);
  /** The build for presenting: a mode, "none", or null for automatic (custom order when set). */
  const [buildChoice, setBuildChoice] = useState<BuildMode | "none" | null>(null);
  const [presentBuild, setPresentBuild] = useState<BuildMode | null>(null);
  const [exportFramesOpen, setExportFramesOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [dragOver, setDragOver] = useState(false);

  // A polite live region repeats toasts and quiet confirmations for screen readers.
  const [announcement, setAnnouncement] = useState("");
  const announce = useCallback((message: string) => setAnnouncement((current) => (current === message ? `${message}\u00a0` : message)), []);
  const updateSettings = useCallback((patch: Partial<Settings>) => {
    applySettings(patch);
    if (patch.canvasStyle) announce(`${patch.canvasStyle === "sketch" ? "Sketch" : "Precise"} style for new shapes.`);
    else if (patch.theme) announce(`Theme: ${patch.theme}.`);
    else if (patch.accent) announce(`Accent: ${patch.accent}.`);
  }, [announce, applySettings]);
  const { toasts, notify, dismiss: dismissToast } = useToasts(announce);
  const toastContext = useMemo(() => ({ toasts, notify, dismiss: dismissToast }), [dismissToast, notify, toasts]);
  const undoAction = useMemo(() => ({ label: "Undo", run: undoLastChange }), []);
  const boards = useBoards(api, notify);
  useDataSafety(boards.boards, boards.saveState.kind !== "loading", notify, () => void boards.exportBackup());
  // Warm the board gallery's thumbnails once, in idle time, after the boards load.
  const warmed = useRef(false);
  useEffect(() => {
    if (warmed.current || boards.saveState.kind === "loading" || !boards.boards.length) return;
    warmed.current = true;
    prewarmThumbs(boards.boards.filter((board) => board.id !== boards.activeBoard?.id), base);
  }, [base, boards.activeBoard?.id, boards.boards, boards.saveState.kind]);
  const iconPrefs = useIconPrefs();
  const library = useSavedLibrary(apiRef, notify);
  const canvasView = useCanvasView(apiRef, notify);
  const { view, changeView: applyViewChange } = canvasView;
  // Picking a solid background turns a backdrop pattern off.
  const changeView = useCallback((change: ViewChange) => {
    if (change.background && settings.canvasPattern !== "plain") applySettings({ canvasPattern: "plain" });
    applyViewChange(change);
  }, [applySettings, applyViewChange, settings.canvasPattern]);
  const canvasRef = useRef<HTMLElement>(null);
  useBackdrop(api, canvasRef, settings.canvasPattern);
  // A backdrop pattern shows through a transparent canvas; plain boards get their solid color back.
  useEffect(() => {
    if (!api) return;
    const background = api.getAppState().viewBackgroundColor;
    if (settings.canvasPattern !== "plain" && background !== "transparent") api.updateScene({ appState: { viewBackgroundColor: "transparent" } });
    else if (settings.canvasPattern === "plain" && background === "transparent") api.updateScene({ appState: { viewBackgroundColor: settings.canvasBackground } });
  }, [api, settings.canvasPattern, settings.canvasBackground, boards.activeBoard?.id]);
  const insertStyle = useMemo(() => insertStyleFrom(settings), [settings]);

  // ── Preferences ────────────────────────────────────────────────────────────

  const { flush: flushBoards } = boards;
  useEffect(() => registerOfflineCache(() => notify("Draw was updated.", { id: "updated", duration: 0, action: { label: "Reload", run: () => void flushBoards().finally(() => location.reload()) } })), [flushBoards, notify]);

  const boardTitle = boards.activeBoard?.name;
  useEffect(() => { document.title = boardTitle ? `${boardTitle} · Draw` : "Draw"; }, [boardTitle]);

  // Settings, favourites and the library follow changes made in other tabs (boards do in useBoards).
  const { reload: reloadSettings } = settingsCtl;
  const { reload: reloadIconPrefs } = iconPrefs;
  const { reload: reloadLibrary } = library;
  useEffect(() => {
    const onStorage = ({ key }: StorageEvent) => {
      if (key === PREF_KEYS.settings) reloadSettings();
      else if (key === PREF_KEYS.favoriteIcons || key === PREF_KEYS.recentIcons || key === "forgeboard-usage") reloadIconPrefs();
      else if (key === PREF_KEYS.libraryItems || key === PREF_KEYS.libraryMeta) reloadLibrary();
    };
    window.addEventListener("storage", onStorage);
    const off = onOtherTab((change) => { if (change === "my-icons") window.dispatchEvent(new Event(MY_ICONS_EVENT)); });
    return () => { window.removeEventListener("storage", onStorage); off(); };
  }, [reloadIconPrefs, reloadLibrary, reloadSettings]);

  // Boards store their own drawing defaults; re-apply the chosen ones after each board loads.
  const activeBoardId = boards.activeBoard?.id;
  const { canvasStyle, font, arrowType, strokeWidth } = settings;
  useEffect(() => {
    if (api) applyCanvasDefaults(api, { canvasStyle, font, arrowType, strokeWidth });
  }, [api, canvasStyle, font, arrowType, strokeWidth, activeBoardId]);

  useEffect(() => {
    // The canvas resizes with the panel; let the editor re-measure.
    const frame = requestAnimationFrame(() => apiRef.current?.refresh());
    return () => cancelAnimationFrame(frame);
  }, [libraryOpen, settings.density, layout.libraryWidth, focus]);

  // ── Editor change tracking ─────────────────────────────────────────────────

  const lastKey = useRef("");
  const panelRef = useRef(panel);
  useEffect(() => { panelRef.current = panel; }, [panel]);

  const { trackAppState } = canvasView;
  const handleChange = useCallback((elements: readonly ExcalidrawElement[], appState: AppState) => {
    trackAppState(appState);
    // Only content and saved canvas settings trigger a save; scrolling and selection don't.
    const key = `${hashElementsVersion(elements)}|${appState.viewBackgroundColor}|${appState.gridModeEnabled}`;
    if (key === lastKey.current) return;
    lastKey.current = key;
    setIsEmpty(!elements.some((element) => !element.isDeleted));
    if (panelRef.current && panelRef.current !== "ai") setSceneVersion((version) => version + 1);
    boards.scheduleSave();
  }, [boards, trackAppState]);

  // ── Inserting and styling ──────────────────────────────────────────────────

  const closeLibraryOnNarrow = useCallback(() => { if (isSheet()) setLibraryOpen(false); }, [setLibraryOpen]);
  const insert = useInsert({ apiRef, insertStyle, savedShapes: library.savedShapes, onIconUsed: iconPrefs.pushRecent, onInserted: closeLibraryOnNarrow, notify, announce });

  const swapIcons = useCallback(async (provider: Provider) => {
    const editor = apiRef.current;
    if (!editor) return;
    try { notify(describeSwap(await swapProvider(editor, provider), provider), { tone: "success", action: undoAction }); }
    catch (error) { notify(error instanceof Error ? error.message : "Couldn't swap these icons.", { tone: "error" }); }
  }, [notify, undoAction]);

  const [presentFrom, setPresentFrom] = useState<string | undefined>();
  const present = useCallback((frameId?: string, build?: BuildMode) => {
    if (!apiRef.current?.getSceneElements().some((element) => !element.isDeleted)) {
      notify("This board is empty. Add something before presenting.");
      return;
    }
    setPanel(null);
    setPresentFrom(frameId);
    const custom = apiRef.current.getSceneElements().some((element) => !element.isDeleted && buildStepOf(element) !== null);
    setPresentBuild(build ?? (buildChoice === "none" ? null : buildChoice ?? (custom ? "custom" : null)));
    // Presenting is display-only: save first, then pause saving until it ends.
    void boards.flush().finally(() => { boards.pause(true); setPresenting(true); });
  }, [boards, buildChoice, notify]);
  const endPresentation = useCallback(() => {
    setPresenting(false);
    // Let the presenter restore the scene before saving resumes.
    requestAnimationFrame(() => boards.pause(false));
  }, [boards]);

  const tidyBoard = useCallback(async (mode: LayoutMode) => {
    const editor = apiRef.current;
    if (!editor) return;
    const busy = notify("Tidying the board…", { tone: "busy" });
    try {
      const selection = Object.values(editor.getAppState().selectedElementIds).filter(Boolean).length > 1;
      const count = await autoLayout(editor, mode, selection ? "selection" : "board");
      notify(count ? `Tidied ${count} items (${LAYOUT_MODES.find((entry) => entry.value === mode)?.label.toLowerCase()}).` : "Nothing to tidy: add at least two items outside frames.",
        { id: busy, tone: count ? "success" : "info", ...(count ? { action: undoAction } : {}) });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Couldn't tidy the board.", { id: busy, tone: "error" });
    }
  }, [notify, undoAction]);

  // Step badges renumber themselves when one is deleted.
  useEffect(() => {
    if (!api) return;
    let count = badges(api.getSceneElements()).length;
    return api.onChange((elements) => {
      const next = badges(elements).length;
      if (next < count) window.setTimeout(() => renumberSteps(api, insertStyle.fontFamily, "EVENTUALLY"), 0);
      count = next;
    });
  }, [api, insertStyle.fontFamily]);

  const addLegend = useCallback(async () => {
    const editor = apiRef.current;
    if (!editor) return;
    try {
      const rows = await insertLegend(editor, insertStyle);
      notify(`Inserted a legend with ${rows} entr${rows === 1 ? "y" : "ies"}.`, { tone: "success", action: undoAction });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Couldn't build a legend.", { tone: "error" });
    }
  }, [insertStyle, notify, undoAction]);

  const restyle = useCallback(() => {
    const editor = apiRef.current;
    if (!editor) return;
    const changed = restyleBoard(editor, settings);
    const name = settings.canvasStyle === "sketch" ? "Sketch" : "Precise";
    if (changed) notify(`Applied ${name} style to ${changed} element${changed === 1 ? "" : "s"}.`, { tone: "success", action: undoAction });
    else notify(`This board already uses the ${name} style.`);
  }, [notify, settings, undoAction]);

  const applyStyle = useCallback((preset: StylePreset) => {
    if (apiRef.current) notify(applyStylePreset(apiRef.current, preset));
  }, [notify]);

  // Board kits preview on hover without touching undo history; the snapshot is the board before the preview.
  const kitSnapshot = useRef<KitSnapshot | null>(null);
  const styleActions = useMemo(() => {
    const selectedIds = (editor: ExcalidrawImperativeAPI) => {
      const ids = Object.keys(editor.getAppState().selectedElementIds).filter((id) => editor.getAppState().selectedElementIds[id]);
      return ids.length ? new Set(ids) : undefined;
    };
    return {
      onPreviewKit: (kit: BoardKit | null) => {
        const editor = apiRef.current;
        if (!editor) return;
        if (!kit) { if (kitSnapshot.current) restoreSnapshot(editor, kitSnapshot.current); kitSnapshot.current = null; return; }
        kitSnapshot.current ??= snapshotBoard(editor);
        previewKit(editor, kitSnapshot.current, kit, selectedIds(editor));
      },
      onApplyKit: (kit: BoardKit) => {
        const editor = apiRef.current;
        if (!editor) return;
        notify(applyKit(editor, kit, kitSnapshot.current ?? undefined), { tone: "success", action: undoAction });
        kitSnapshot.current = null;
      },
      onApplyText: (style: TextStyle) => { if (apiRef.current) notify(applyTextStyle(apiRef.current, style)); },
      onAddLegend: () => {
        const editor = apiRef.current;
        if (editor && !usedMeanings(editor.getSceneElements()).length) {
          notify("Tip: give arrows a meaning (select them, then pick Sync request, Async event…) and the legend names it.");
        }
        void addLegend();
      },
      onCaptureStyle: (name: string) => {
        const editor = apiRef.current;
        if (!editor) return null;
        const ids = selectedIds(editor);
        const preset = ids ? presetFromSelection(editor.getSceneElements().filter((element) => ids.has(element.id)), name) : null;
        if (!preset) notify("Select a shape or an arrow to save its style.");
        return preset;
      },
      onCaptureKit: (name: string) => {
        const editor = apiRef.current;
        if (!editor) return null;
        if (!editor.getSceneElements().some((element) => !element.isDeleted)) { notify("Draw something first: a kit is taken from the board's colours and fonts."); return null; }
        return kitFromBoard(editor.getSceneElements(), editor.getAppState().viewBackgroundColor, name);
      },
    };
  }, [addLegend, notify, undoAction]);

  const onDragOverCapture = (event: React.DragEvent) => {
    if (!event.dataTransfer.types.includes(DRAG_MIME)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    if (!dragOver) setDragOver(true);
  };
  const onDropCapture = (event: React.DragEvent) => {
    setDragOver(false);
    const raw = event.dataTransfer.getData(DRAG_MIME);
    if (!raw || !apiRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    try { void insert(JSON.parse(raw) as DragPayload, clientToScene(apiRef.current, event.clientX, event.clientY)); }
    catch { /* Ignore malformed drag data. */ }
  };

  // ── Header actions ─────────────────────────────────────────────────────────

  const activeBoardName = boards.activeBoard?.name ?? "diagram";
  const [imageExport, setImageExport] = useState<ImageExportRequest | null>(null);
  const runExport = useCallback(async (format: ExportFormat | "copy-svg" | "animated") => {
    const editor = apiRef.current;
    if (!editor) return;
    // PNG and SVG downloads open the image export dialog (scope, scale, background).
    if (format === "png" || format === "svg" || format === "animated") { setImageExport({ format }); return; }
    const id = notify("Exporting…", { tone: "busy" });
    if (format === "copy-svg") {
      const selection = Object.values(editor.getAppState().selectedElementIds).some(Boolean);
      try { notify(await copyImage(editor, { kind: selection ? "selection" : "board" }, { format: "svg", scale: 1, transparent: true, dark: false }), { id, tone: "success" }); }
      catch (error) { notify(error instanceof Error ? error.message : "Couldn't copy the SVG.", { id, tone: "error" }); }
      return;
    }
    try { notify(await exportBoard(editor, format, activeBoardName), { id, tone: "success" }); }
    catch (error) { notify(error instanceof Error ? error.message : "Export failed.", { id, tone: "error" }); }
  }, [activeBoardName, notify]);

  const runImport = useCallback(async (file?: File) => {
    const editor = apiRef.current;
    if (!editor || !file) return;
    const id = notify(`Importing ${file.name}…`, { tone: "busy" });
    // Opening a saved board replaces it outright; diagram imports add to it and can be undone.
    const opensBoard = /\.(forgeboard|excalidraw)$/i.test(file.name);
    try { notify(await importIntoBoard(editor, file, { techLogos: settings.matchTechLogos }), { id, tone: "success", action: opensBoard ? undefined : undoAction }); }
    catch (error) { notify(error instanceof Error ? error.message : "Couldn't import this file.", { id, tone: "error" }); }
  }, [notify, undoAction, settings.matchTechLogos]);

  const createBoard = useCallback(async (name?: string) => {
    await boards.create(name);
    changeView({ grid: settings.gridOnNewBoards, snap: settings.snapOnNewBoards, background: settings.canvasBackground });
  }, [boards, changeView, settings.canvasBackground, settings.gridOnNewBoards, settings.snapOnNewBoards]);

  const applyTemplate = useCallback(async (entry: TemplateEntry, newBoard: boolean) => {
    setTemplatesOpen(false);
    if (newBoard) await createBoard(templateBoardName(entry));
    await insert(entry.payload);
  }, [createBoard, insert]);

  const { clearBoard } = canvasView;
  const requestClear = useCallback(() => {
    if (settings.confirmClear) setConfirm({ kind: "clear-board" });
    else clearBoard();
  }, [clearBoard, settings.confirmClear]);

  const openLibrary = useCallback((tab?: LibraryTab) => {
    setLibraryOpen(true);
    requestAnimationFrame(() => libraryRef.current?.focusSearch(tab));
  }, [setLibraryOpen]);
  const toggleLibrary = useCallback(() => setLibraryOpen((open) => !open), [setLibraryOpen]);
  const toggleFocus = useCallback(() => setFocus((on) => !on), [setFocus]);
  useEffect(() => {
    if (!focus) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === "Escape" && !target?.closest("input, textarea, [contenteditable], [role=dialog]") && !apiRef.current?.getAppState().editingTextElement) setFocus(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus, setFocus]);
  const openSettings = useCallback((tab?: SettingsTab) => setSettingsDialog({ open: true, tab: tab ?? "appearance" }), []);
  const openImport = useCallback(() => importInputRef.current?.click(), []);

  const commands = useCommands({
    open: paletteOpen,
    settings, updateSettings, boards: boards.boards, activeBoardId, view, favorites: iconPrefs.favorites, recents: iconPrefs.recents,
    onOpenBoard: (id) => void boards.open(id),
    onCreateBoard: () => void createBoard(),
    onImport: openImport,
    onExport: (format) => void runExport(format),
    onViewChange: changeView,
    onZoom: canvasView.zoom,
    onOpenSettings: openSettings,
    onOpenPanel: setPanel,
    onOpenLibrary: openLibrary,
    onToggleLibrary: toggleLibrary,
    onInsert: (payload) => void insert(payload),
    onClearBoard: requestClear,
    onSwapProvider: (provider) => void swapIcons(provider),
    onRestyleBoard: restyle,
    onOpenHistory: () => setHistoryOpen(true),
    onOpenGallery: () => setGalleryOpen(true),
    onOpenTemplates: () => setTemplatesOpen(true),
    onGenerate: (id) => { setLastGenerator(id); setGenerator(id); },
    onPresent: () => present(),
    onInsertLegend: () => void addLegend(),
    onTidy: (mode) => void tidyBoard(mode),
    onSticky: (color) => { if (apiRef.current) addSticky(apiRef.current, color, insertStyle); },
    onCallout: () => { if (apiRef.current && !addCallout(apiRef.current, insertStyle)) notify("Select a shape first to attach the callout to it."); },
    onTag: () => { if (apiRef.current) addTag(apiRef.current, "tag", "blue", insertStyle); },
    onAddStep: () => { if (apiRef.current) addStepBadge(apiRef.current, insertStyle); },
    onRenumberSteps: () => { if (apiRef.current && !renumberSteps(apiRef.current, insertStyle.fontFamily)) notify("Steps are already numbered in order."); },
    onExportFrames: () => setExportFramesOpen(true),
    onToggleFocus: toggleFocus,
    playing,
    onTogglePlay: () => setPlaying((on) => !on),
  });

  useShortcuts({
    onPalette: () => setPaletteOpen((open) => !open),
    onLibrarySearch: () => openLibrary(),
    onToggleLibrary: toggleLibrary,
    onSettings: () => openSettings(),
    onImport: openImport,
    onSaveFile: () => void runExport("forgeboard"),
    onCopyPng: () => void runExport("clipboard"),
    onFind: () => setPanel("find"),
    onToggleFocus: toggleFocus,
    onHelp: () => setPanel("help"),
  });

  const initialData = useMemo(() => ({ libraryItems: loadSavedLibrary() }), []);

  return (
    <IconStyleContext.Provider value={base === "dark" ? "filled" : "two-tone"}>
    <ToastContext.Provider value={toastContext}>
    <div className={styles.app} data-presenting={presenting || undefined} data-focus={focus || undefined}
      style={layout.libraryWidth ? { ["--fb-library-w" as string]: `${layout.libraryWidth}px` } : undefined}>
      <div className="visually-hidden" role="status" aria-live="polite">{announcement}</div>
      <Toasts />
      <h1 className="visually-hidden">Draw{boardTitle ? `: ${boardTitle}` : ""}</h1>
      <Tooltips />
      <Header
        settings={settings}
        base={base}
        libraryOpen={libraryOpen}
        boards={boards.boards}
        activeBoard={boards.activeBoard}
        saveState={boards.saveState}
        view={view}
        onToggleLibrary={toggleLibrary}
        onSettings={updateSettings}
        onOpenBoard={(id) => void boards.open(id)}
        onCreateBoard={() => void createBoard()}
        onRenameBoard={(id, name) => void boards.rename(id, name)}
        onDuplicateBoard={(id) => void boards.duplicate(id)}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenGallery={() => setGalleryOpen(true)}
        onPresent={() => present()}
        onInsertLegend={() => void addLegend()}
        onExportFrames={() => setExportFramesOpen(true)}
        onDeleteBoard={(id) => void boards.remove(id)}
        onImport={openImport}
        onExport={(format) => void runExport(format)}
        onViewChange={changeView}
        onZoom={canvasView.zoom}
        onRestyleBoard={restyle}
        onOpenSettings={openSettings}
        onOpenPanel={setPanel}
        playing={playing}
        onTogglePlay={() => setPlaying((on) => !on)}
        onOpenPalette={() => setPaletteOpen(true)}
        onClearBoard={requestClear}
      />

      <div className={styles.body}>
        {libraryOpen && (
          <ErrorBoundary area="library" inline>
          <LibraryPanel
            ref={libraryRef}
            base={base}
            settings={settings}
            onSettings={updateSettings}
            savedShapes={library.savedShapes}
            favorites={iconPrefs.favorites}
            recents={iconPrefs.recents}
            usage={iconPrefs.usage}
            onToggleFavorite={iconPrefs.toggleFavorite}
            onInsert={(payload) => void insert(payload)}
            onApplyStyle={applyStyle}
            selectionKind={view.selectionKind}
            styleActions={styleActions}
            onSaveSelection={library.saveSelection}
            onRemoveSaved={library.removeSaved}
            onManageLibrary={() => setManageLibraryOpen(true)}
            onOpenTemplates={() => setTemplatesOpen(true)}
            onClose={() => setLibraryOpen(false)}
          />
          </ErrorBoundary>
        )}
        {libraryOpen && <ResizeHandle width={layout.libraryWidth} onResize={layout.setLibraryWidth} />}

        <main ref={canvasRef} className={styles.canvas} data-pattern={settings.canvasPattern === "plain" ? undefined : settings.canvasPattern} data-drag-over={dragOver || undefined} onDragOverCapture={onDragOverCapture} onDragLeave={() => setDragOver(false)} onDropCapture={onDropCapture}>
          {focus && <Button className={styles.exitFocus} size="sm" variant="secondary" onClick={() => setFocus(false)}>Exit focus mode</Button>}
          <ErrorBoundary area="canvas" inline onReset={() => window.location.reload()}>
          <Excalidraw
            excalidrawAPI={(instance) => { apiRef.current = instance; setApi(instance); }}
            initialData={initialData}
            theme={base}
            onChange={handleChange}
            onLibraryChange={library.onLibraryChange}
            aiEnabled={false}
            autoFocus
            handleKeyboardGlobally
            UIOptions={EXCALIDRAW_UI}
          />
          </ErrorBoundary>
          {isEmpty && settings.showEmptyGuide && boards.saveState.kind !== "loading" && (
            <EmptyState
              onBrowseIcons={() => openLibrary("cloud")}
              onTemplates={() => setTemplatesOpen(true)}
              onImport={openImport}
              onPalette={() => setPaletteOpen(true)}
              onStartFromText={() => { setLastGenerator("text"); setGenerator("text"); }}
              onUseTemplate={(entry) => void applyTemplate(entry, false)}
              insertStyle={insertStyle}
              theme={base}
            />
          )}
          {api && <CanvasHud api={api} minimap={settings.showMinimap} onToggleMinimap={() => updateSettings({ showMinimap: !settings.showMinimap })} onFit={() => canvasView.zoom("fit")} />}
          {api && <IconActions api={api} fontFamily={insertStyle.fontFamily} notify={notify} />}
          {api && !presenting && (
            <SelectionActions api={api} insertStyle={insertStyle} notify={notify} undoAction={undoAction}
              onPresent={(id) => present(id)} onExportFrame={(id) => setImageExport({ format: "png", scope: { kind: "frame", id } })} onSaveSelection={library.saveSelection}
              onFlowSet={() => { if (!playing) { setPlaying(true); announce("Animation preview is on. Turn it off in View."); } }} />
          )}
          <ErrorBoundary key={panel ?? "none"} area="panel" onReset={() => setPanel(null)}>
          {api && panel === "review" && <ReviewPanel api={api} sceneVersion={sceneVersion} onClose={() => setPanel(null)} />}
          {api && panel === "ai" && <AIDraftPanel api={api} onClose={() => setPanel(null)} />}
          {api && panel === "frames" && <FramesPanel api={api} sceneVersion={sceneVersion} theme={base} onPresent={present} onClose={() => setPanel(null)} />}
          {api && panel === "find" && <FindPanel api={api} sceneVersion={sceneVersion} notify={notify} undoAction={undoAction} onClose={() => setPanel(null)} />}
          {api && panel === "build" && (
              <BuildPanel api={api} sceneVersion={sceneVersion} notify={notify} undoAction={undoAction} onClose={() => setPanel(null)} onPresent={(mode) => present(undefined, mode)}
                mode={buildChoice === "none" ? null : buildChoice ?? (api.getSceneElements().some((element) => !element.isDeleted && buildStepOf(element) !== null) ? "custom" : null)}
                onModeChange={(mode) => setBuildChoice(mode ?? "none")} />
          )}
          {panel === "help" && <HelpPanel onClose={() => setPanel(null)} onOpenPalette={() => setPaletteOpen(true)} />}
          </ErrorBoundary>
        </main>
      </div>

      {api && <FlowOverlay api={api} active={playing || presenting} reduceMotion={settingsCtl.reduceMotion} dark={base === "dark"} />}
      {api && presenting && (
        <ErrorBoundary area="presentation" onReset={endPresentation}>
          <Presentation api={api} boardName={activeBoardName} startFrameId={presentFrom} onExit={endPresentation} build={presentBuild} reduceMotion={settingsCtl.reduceMotion} />
        </ErrorBoundary>
      )}
      <ErrorBoundary area="dialog" floating onReset={() => { setTemplatesOpen(false); setGenerator(null); setManageLibraryOpen(false); setImageExport(null); setExportFramesOpen(false); setHistoryOpen(false); setGalleryOpen(false); setSettingsDialog((current) => ({ ...current, open: false })); }}>
      <ImageExportDialog request={imageExport} onClose={() => setImageExport(null)} api={api} boardName={activeBoardName} dark={base === "dark"} notify={notify} />
      <ExportFramesDialog open={exportFramesOpen} onOpenChange={setExportFramesOpen} api={api} boardName={activeBoardName} dark={base === "dark"} notify={notify} />
      <VersionHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        board={boards.activeBoard}
        base={base}
        onSave={boards.saveVersion}
        onRestore={boards.restoreVersion}
        onDelete={boards.deleteVersion}
      />
      <BoardGallery
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        boards={boards.boards}
        activeBoardId={activeBoardId}
        base={base}
        onOpen={(id) => void boards.open(id)}
        onCreate={() => void createBoard()}
        onBrowseTemplates={() => { setGalleryOpen(false); setTemplatesOpen(true); }}
        onRename={(id, name) => void boards.rename(id, name)}
        onDuplicate={(id) => void boards.duplicate(id)}
        onDelete={(id) => void boards.remove(id)}
        onSetTags={(id, tags) => void boards.setTags(id, tags)}
      />
      {api && (
        <GenerateDialog open={generator !== null} onOpenChange={(open) => !open && setGenerator(null)} initial={generator ?? lastGenerator}
          api={api} style={insertStyle} theme={base} techLogos={settings.matchTechLogos} notify={notify} undoAction={undoAction} />
      )}
      <TemplateGallery open={templatesOpen} onOpenChange={setTemplatesOpen} base={base} insertStyle={insertStyle}
        onUse={(entry) => void applyTemplate(entry, false)} onUseInNewBoard={(entry) => void applyTemplate(entry, true)} />
      <ManageLibraryDialog open={manageLibraryOpen} onOpenChange={setManageLibraryOpen} library={library} insertStyle={insertStyle} base={base} />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} commands={commands} />
      <OnboardingTour />
      <WhatsNew covered={panel !== null} onSeeAll={() => openSettings("versions")} />

      <SettingsDialog
        open={settingsDialog.open}
        tab={settingsDialog.tab}
        onTabChange={(tab) => setSettingsDialog({ open: true, tab })}
        onOpenChange={(open) => setSettingsDialog((current) => ({ ...current, open }))}
        settings={settingsCtl}
        saveState={boards.saveState}
        boardCount={boards.boards.length}
        onExportBackup={boards.exportBackup}
        onDeleteAll={() => void boards.removeAll()}
        onImportBackup={() => backupInputRef.current?.click()}
      />
      </ErrorBoundary>

      <ConfirmDialog
        open={confirm !== null}
        title={`Clear “${activeBoardName}”?`}
        message="Everything on this board will be removed. You can undo this until you switch boards or reload."
        confirmLabel="Clear board"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          clearBoard();
          setConfirm(null);
        }}
      />

      <input ref={importInputRef} type="file" hidden accept={IMPORT_ACCEPT} onChange={(event) => { void runImport(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
      <input
        ref={backupInputRef}
        type="file"
        hidden
        accept=".json,application/json"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) void boards.importBackup(file).then(() => { settingsCtl.reload(); iconPrefs.reload(); library.reload(); });
          event.currentTarget.value = "";
        }}
      />
    </div>
    </ToastContext.Provider>
    </IconStyleContext.Provider>
  );
}
