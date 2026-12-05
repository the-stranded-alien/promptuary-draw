"use client";

// The docked library: cloud icons (AWS, Google Cloud, Azure), shapes, templates, and
// style presets. Each tab lives in ./library; shared tiles and sections are in ./library/parts.

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { Search, X } from "@/icons";
import { insertStyleFrom } from "@/lib/canvas";
import type { DragPayload } from "@/lib/canvas";
import type { ShapeItem } from "@/lib/libraryCatalog";
import type { StylePreset } from "@/lib/stylePresets";
import type { Provider, Settings, ThemeBase } from "@/lib/preferences";
import { CloudTab, useCloudMatches } from "./library/CloudTab";
import { IconsTab, useIconPackMatches } from "./library/IconsTab";
import { FavoritesContext, NeedleContext, moveBetweenTiles, tiles } from "./library/parts";
import { HoverCard } from "./library/HoverCard";
import { PinnedStrip } from "./library/PinnedStrip";
import { SearchResults } from "./library/SearchResults";
import type { Usage } from "@/lib/ranking";
import type { PreviewProps } from "./library/parts";
import { ShapesTab, useShapeMatches } from "./library/ShapesTab";
import { StylesTab, useStyleMatches } from "./library/StylesTab";
import type { StyleActions } from "./library/StylesTab";
import type { SelectionKind } from "./useCanvasView";
import { TemplatesTab, useTemplateMatches } from "./library/TemplatesTab";
import type { TemplateFilter } from "./library/TemplatesTab";
import { Button, IconButton } from "./ui";
import styles from "./LibraryPanel.module.css";

export type LibraryTab = "cloud" | "icons" | "shapes" | "templates" | "styles";
export type LibraryPanelHandle = { focusSearch: (tab?: LibraryTab) => void };

type Props = {
  base: ThemeBase;
  settings: Settings;
  onSettings: (patch: Partial<Settings>) => void;
  savedShapes: ShapeItem[];
  favorites: string[];
  recents: string[];
  usage: Usage;
  selectionKind: SelectionKind;
  styleActions: Omit<StyleActions, "onApplyStyle">;
  onToggleFavorite: (id: string) => void;
  onInsert: (payload: DragPayload) => void;
  onApplyStyle: (preset: StylePreset) => void;
  onSaveSelection: () => void;
  onRemoveSaved: (id: string) => void;
  onManageLibrary: () => void;
  onOpenTemplates: () => void;
  onClose: () => void;
};


type View = LibraryTab | "all";
const TAB_LABELS: Record<View, string> = { all: "All", cloud: "Cloud", icons: "Icons", shapes: "Shapes", templates: "Templates", styles: "Styles" };

const RECENT_KEY = "forgeboard-recent-searches";
const readRecent = (): string[] => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]").filter((entry: unknown) => typeof entry === "string").slice(0, 6); } catch { return []; }
};

const LibraryPanel = forwardRef<LibraryPanelHandle, Props>(function LibraryPanel(props, ref) {
  const { settings, savedShapes, favorites, recents, onToggleFavorite, onInsert } = props;
  const provider = settings.provider;
  const [tab, setTabState] = useState<View>("cloud");
  // The tab to return to when a search that switched to "All" is cleared.
  const lastTab = useRef<LibraryTab>("cloud");
  const setTab = (next: View) => { if (next !== "all") lastTab.current = next; setTabState(next); };
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [templateFilter, setTemplateFilter] = useState<TemplateFilter>("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const needle = query.trim().toLowerCase();
  const insertStyle = useMemo(() => insertStyleFrom(settings), [settings]);
  const preview: PreviewProps = { base: props.base, insertStyle };

  useImperativeHandle(ref, () => ({
    focusSearch: (next) => {
      if (next) { lastTab.current = next; setTabState(next); }
      requestAnimationFrame(() => searchRef.current?.focus());
    },
  }), []);

  const setProvider = (next: Provider) => { props.onSettings({ provider: next }); setCategory("all"); };
  const { usage } = props;
  const cloud = useCloudMatches(needle, provider, usage);
  const packs = useIconPackMatches(needle, tab === "icons", usage);
  const shapeMatches = useShapeMatches(needle, savedShapes, settings.showClassicShapes);
  const templates = useTemplateMatches(needle, templateFilter);
  const styleMatches = useStyleMatches(needle);
  const counts: Record<LibraryTab, number> = { cloud: cloud.count, icons: packs.count, shapes: shapeMatches.length, templates: templates.count, styles: styleMatches.length };
  const total = counts.cloud + counts.icons + counts.shapes + counts.templates + counts.styles;
  // A new search shows results from every tab; clearing it returns to the tab you were on.
  const searching = Boolean(needle);
  useEffect(() => {
    if (searching) setTabState("all");
    else setTabState((current) => (current === "all" ? lastTab.current : current));
  }, [searching]);
  // When the chosen tab has nothing, point at the tab with the most matches.
  const elsewhere = needle && tab !== "all" && !counts[tab]
    ? (Object.keys(counts) as LibraryTab[]).filter((key) => key !== tab && counts[key] > 0).sort((a, b) => counts[b] - counts[a])[0]
    : undefined;
  const favoritesValue = useMemo(() => ({ favorites: new Set(favorites), toggle: onToggleFavorite }), [favorites, onToggleFavorite]);

  // Remember searches that found something, after a pause in typing.
  const [recentSearches, setRecentSearches] = useState<string[]>(readRecent);
  const [searchFocused, setSearchFocused] = useState(false);
  useEffect(() => {
    if (needle.length < 2 || !total) return;
    const timer = window.setTimeout(() => {
      setRecentSearches((previous) => {
        const next = [needle, ...previous.filter((entry) => entry !== needle && !needle.startsWith(entry))].slice(0, 6);
        try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
        return next;
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [needle, total]);

  // Favorites and recents lead each tab while browsing; a search shows results instead.
  const pinned = (kind: LibraryTab) => !needle && (kind !== "cloud" || settings.showRecents || favorites.length > 0) && (
    <PinnedStrip tab={kind} favorites={favorites} recents={settings.showRecents ? recents : []} savedShapes={savedShapes} onInsert={onInsert} onApplyStyle={props.onApplyStyle} />
  );

  return (
    <aside ref={panelRef} className={styles.panel} aria-label="Library" data-tour="library" onKeyDown={moveBetweenTiles}>
      <HoverCard container={panelRef} />
      <div className={styles.top}>
        <label className={styles.search}>
          <Search size={14} />
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 150)}
            onKeyDown={(event) => {
              if (event.key === "Escape") { if (query) setQuery(""); else (event.target as HTMLInputElement).blur(); }
              // Down arrow jumps from the search box to the first result.
              if (event.key === "ArrowDown") {
                const first = tiles(event.currentTarget.closest("aside"))[0];
                if (first) { event.preventDefault(); first.focus(); }
              }
            }}
            placeholder="Search icons, shapes, templates…"
            aria-label="Search the library"
          />
          {query && <button className={styles.clear} onClick={() => setQuery("")} aria-label="Clear search"><X size={13} /></button>}
          {!query && <kbd aria-hidden>/</kbd>}
        </label>
        <IconButton label="Close library" className={styles.close} onClick={props.onClose}><X size={16} /></IconButton>
      </div>
      {searchFocused && !query && recentSearches.length > 0 && (
        <div className={styles.recent} role="group" aria-label="Recent searches">
          Recent:
          {recentSearches.map((entry) => (
            <button key={entry} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(entry); searchRef.current?.focus(); }}>{entry}</button>
          ))}
        </div>
      )}

      <FavoritesContext.Provider value={favoritesValue}>
      <NeedleContext.Provider value={needle}>
      <Tabs.Root value={tab} onValueChange={(value) => setTab(value as LibraryTab)} className={styles.tabsRoot}>
        <Tabs.List className={styles.tabs} aria-label="Library sections">
          {(Object.keys(TAB_LABELS) as View[]).filter((value) => value !== "all" || needle).map((value) => (
            <Tabs.Trigger key={value} value={value} className={styles.tab}>
              {TAB_LABELS[value]}
              {needle && <span className={styles.count}>{value === "all" ? total : counts[value]}</span>}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {elsewhere && (
          <div className={styles.suggest} role="status">
            Nothing in {TAB_LABELS[tab]} for “{query}”.
            <Button size="sm" onClick={() => setTab(elsewhere)}>Show {counts[elsewhere]} in {TAB_LABELS[elsewhere]}</Button>
          </div>
        )}

        <Tabs.Content value="all" className={styles.content}>
          {needle && (
            <SearchResults needle={needle} query={query} cloud={cloud} packs={packs} shapes={shapeMatches} templates={templates.entries} styleMatches={styleMatches}
              usage={usage} preview={preview} onInsert={onInsert} onApplyStyle={props.onApplyStyle} onShowTab={setTab} onRemoveSaved={props.onRemoveSaved} />
          )}
        </Tabs.Content>
        <Tabs.Content value="cloud" className={styles.content}>
          {pinned("cloud")}
          <CloudTab needle={needle} query={query} provider={provider} setProvider={setProvider} category={category} setCategory={setCategory}
            usage={usage} matches={cloud} onInsert={onInsert} />
        </Tabs.Content>
        <Tabs.Content value="icons" className={styles.content}>
          {pinned("icons")}
          <IconsTab needle={needle} query={query} matches={packs} usage={usage} onInsert={onInsert} />
        </Tabs.Content>
        <Tabs.Content value="shapes" className={styles.content}>
          {pinned("shapes")}
          <ShapesTab needle={needle} query={query} savedShapes={savedShapes} shapeMatches={shapeMatches} showClassic={settings.showClassicShapes} preview={preview}
            onInsert={onInsert} onSaveSelection={props.onSaveSelection} onManageLibrary={props.onManageLibrary} onRemoveSaved={props.onRemoveSaved}
            onShowClassic={(showClassicShapes) => props.onSettings({ showClassicShapes })} />
        </Tabs.Content>
        <Tabs.Content value="templates" className={styles.content}>
          {pinned("templates")}
          <TemplatesTab needle={needle} query={query} templateFilter={templateFilter} setTemplateFilter={setTemplateFilter} matches={templates} preview={preview} onInsert={onInsert} onOpenGallery={props.onOpenTemplates} />
        </Tabs.Content>
        <Tabs.Content value="styles" className={styles.content}>
          {pinned("styles")}
          <StylesTab query={query} needle={needle} selectionKind={props.selectionKind} styleMatches={styleMatches} actions={{ ...props.styleActions, onApplyStyle: props.onApplyStyle }} />
        </Tabs.Content>
      </Tabs.Root>
      </NeedleContext.Provider>
      </FavoritesContext.Provider>
    </aside>
  );
});

export default LibraryPanel;
