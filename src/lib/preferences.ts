// Browser-local preferences. Every key is prefixed with `forgeboard-` and is
// included in workspace backups (see localWorkspace.ts).

export type CanvasStyle = "precise" | "sketch";
export type ThemeId = "system" | "light" | "paper" | "arctic" | "dark" | "midnight" | "carbon";
export type ResolvedTheme = Exclude<ThemeId, "system">;
export type ThemeBase = "light" | "dark";
export type Accent = "magenta" | "violet" | "coral" | "amber" | "teal" | "custom";
export type Contrast = "system" | "more" | "normal";
export type Provider = "aws" | "azure" | "gcp";

export type Settings = {
  version: 1;
  // Appearance
  theme: ThemeId;
  accent: Accent;
  /** The picked color when accent is "custom"; variants are derived for each theme. */
  customAccent: string;
  corners: "sharp" | "rounded";
  /** High contrast is an independent switch over any theme; "system" follows prefers-contrast. */
  contrast: Contrast;
  density: "compact" | "comfortable";
  motion: "system" | "reduce" | "full";
  // Canvas
  canvasStyle: CanvasStyle;
  font: "sans" | "hand" | "code";
  arrowType: "elbow" | "round" | "sharp";
  strokeWidth: 1 | 2 | 4;
  canvasBackground: string;
  /** A backdrop drawn behind the canvas: plain color, a dot grid, or blueprint. Display only. */
  canvasPattern: "plain" | "dots" | "blueprint";
  showMinimap: boolean;
  gridOnNewBoards: boolean;
  snapOnNewBoards: boolean;
  // Library
  provider: Provider;
  iconSize: 48 | 64 | 96;
  labelIcons: boolean;
  showRecents: boolean;
  showClassicShapes: boolean;
  /** Generated diagrams and imports show brand logos for names like “Kafka” or “Postgres”. */
  matchTechLogos: boolean;
  // Features
  /** Hides everything that uses AI. */
  hideAi: boolean;
  openLibraryOnStart: boolean;
  showEmptyGuide: boolean;
  confirmClear: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  theme: "system",
  accent: "magenta",
  customAccent: "#d41a75",
  corners: "rounded",
  contrast: "system",
  density: "comfortable",
  motion: "system",
  canvasStyle: "precise",
  font: "sans",
  arrowType: "elbow",
  strokeWidth: 2,
  canvasBackground: "#ffffff",
  canvasPattern: "plain",
  showMinimap: false,
  gridOnNewBoards: false,
  snapOnNewBoards: true,
  provider: "aws",
  iconSize: 64,
  labelIcons: true,
  showRecents: true,
  showClassicShapes: false,
  matchTechLogos: true,
  hideAi: false,
  openLibraryOnStart: true,
  showEmptyGuide: true,
  confirmClear: true,
};

export const THEMES: { id: ThemeId; label: string; base: ThemeBase | "auto"; swatch: [string, string, string] }[] = [
  { id: "system", label: "System", base: "auto", swatch: ["#ffffff", "#16142a", "#8d88b6"] },
  { id: "light", label: "Light", base: "light", swatch: ["#ffffff", "#f4f3fa", "#13111f"] },
  { id: "paper", label: "Paper", base: "light", swatch: ["#fffdf8", "#f3efe7", "#1f1a14"] },
  { id: "arctic", label: "Arctic", base: "light", swatch: ["#fbfcfe", "#e6ecf4", "#0f1a2a"] },
  { id: "dark", label: "Dark", base: "dark", swatch: ["#16142a", "#0e0c1a", "#f3f1ff"] },
  { id: "midnight", label: "Midnight", base: "dark", swatch: ["#0e1424", "#070b16", "#e8edf8"] },
  { id: "carbon", label: "Carbon", base: "dark", swatch: ["#0a0a0a", "#000000", "#fafafa"] },
];

// The five Promptuary facets. Draw's own facet is magenta (Create).
export const ACCENTS: { id: Exclude<Accent, "custom">; label: string; color: string; color2: string }[] = [
  { id: "magenta", label: "Magenta", color: "#d41a75", color2: "#581cf9" },
  { id: "violet", label: "Violet", color: "#581cf9", color2: "#d41a75" },
  { id: "coral", label: "Coral", color: "#c42b2e", color2: "#8a5300" },
  { id: "amber", label: "Amber", color: "#8a5300", color2: "#c42b2e" },
  { id: "teal", label: "Teal", color: "#0b7560", color2: "#581cf9" },
];

/** Accents from before the Promptuary design system, mapped to the nearest facet. */
export const LEGACY_ACCENTS: Record<string, Exclude<Accent, "custom">> = { blue: "violet", indigo: "violet", pink: "magenta", orange: "coral", lime: "teal" };

/** The Promptuary facet to set on <html data-facet>, for brand tokens and icons. */
export const accentFacet = (accent: Accent): Exclude<Accent, "custom"> => (accent === "custom" ? "magenta" : accent);

export const themeBase = (theme: ResolvedTheme): ThemeBase =>
  theme === "dark" || theme === "midnight" || theme === "carbon" ? "dark" : "light";

export const PREF_KEYS = {
  settings: "forgeboard-settings",
  libraryItems: "forgeboard-library-items",
  libraryMeta: "forgeboard-library-meta",
  favoriteIcons: "forgeboard-favorite-aws-icons",
  recentIcons: "forgeboard-recent-aws-icons",
  activeBoard: "forgeboard-active-board",
  lastVersion: "forgeboard-last-version",
  // Read only, to migrate from the first shell version.
  legacyTheme: "forgeboard-theme",
  legacyCanvasStyle: "forgeboard-canvas-style",
} as const;

export function readPref(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function writePref(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* Storage full or blocked: keep the in-memory value. */ }
}

export function readJsonPref<T>(key: string, fallback: T, guard: (value: unknown) => value is T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return guard(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

/** Loads settings, filling gaps with defaults and migrating the older single-value keys. */
export function loadSettings(): Settings {
  const stored = readJsonPref<Partial<Settings>>(PREF_KEYS.settings, {}, (value): value is Partial<Settings> => !!value && typeof value === "object");
  const migrated: Partial<Settings> = {};
  const firstLoad = readPref(PREF_KEYS.settings) === null;
  if (firstLoad) {
    // New visitors follow their device. Someone who already has boards keeps the light theme they had.
    if (readPref(PREF_KEYS.activeBoard) !== null) migrated.theme = "light";
    if (readPref(PREF_KEYS.legacyTheme) === "dark") migrated.theme = "dark";
    if (readPref(PREF_KEYS.legacyCanvasStyle) === "sketch") { migrated.canvasStyle = "sketch"; migrated.font = "hand"; migrated.arrowType = "round"; }
  }
  const merged = { ...DEFAULT_SETTINGS, ...migrated, ...stored, version: 1 as const };
  // Drop values that no longer exist (e.g. a removed theme) rather than breaking the UI.
  if (!THEMES.some((theme) => theme.id === merged.theme)) merged.theme = DEFAULT_SETTINGS.theme;
  if (typeof merged.accent === "string" && merged.accent in LEGACY_ACCENTS) merged.accent = LEGACY_ACCENTS[merged.accent];
  if (merged.contrast !== "system" && merged.contrast !== "more" && merged.contrast !== "normal") merged.contrast = DEFAULT_SETTINGS.contrast;
  if (merged.accent !== "custom" && !ACCENTS.some((accent) => accent.id === merged.accent)) merged.accent = DEFAULT_SETTINGS.accent;
  if (typeof merged.customAccent !== "string" || !/^#[0-9a-f]{6}$/i.test(merged.customAccent)) merged.customAccent = DEFAULT_SETTINGS.customAccent;
  // Remember which of the two it was: from now on this visitor has boards too.
  if (firstLoad) saveSettings(merged);
  return merged;
}

export function saveSettings(settings: Settings): void { writePref(PREF_KEYS.settings, JSON.stringify(settings)); }

export const CANVAS_BACKGROUNDS = [
  { name: "White", color: "#ffffff" },
  { name: "Paper", color: "#f8f7f3" },
  { name: "Cool grey", color: "#f1f4f7" },
  { name: "Blueprint", color: "#eef4ff" },
  { name: "Ink", color: "#121024" },
];
