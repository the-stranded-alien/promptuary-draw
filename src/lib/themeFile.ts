// Saves and loads appearance settings as a small JSON theme file.

import { isHex } from "@/lib/color";
import { ACCENTS, LEGACY_ACCENTS, THEMES } from "@/lib/preferences";
import type { Settings } from "@/lib/preferences";

export const THEME_FORMAT = "forgeboard-theme";
export const THEME_KEYS = ["theme", "accent", "customAccent", "corners", "density", "contrast"] as const;
export type ThemeSettings = Pick<Settings, (typeof THEME_KEYS)[number]>;

export const exportThemeFile = (settings: Settings) =>
  JSON.stringify({ type: THEME_FORMAT, version: 1, ...Object.fromEntries(THEME_KEYS.map((key) => [key, settings[key]])) }, null, 2);

/** Reads a theme file, keeping only values Promptuary Draw knows. Throws on anything else. */
export function parseThemeFile(text: string): Partial<ThemeSettings> {
  let data: Record<string, unknown>;
  try { data = JSON.parse(text); } catch { throw new Error("This isn't a theme file."); }
  if (!data || data.type !== THEME_FORMAT) throw new Error("This isn't a Promptuary Draw theme file.");
  const theme: Partial<ThemeSettings> = {};
  if (THEMES.some((entry) => entry.id === data.theme)) theme.theme = data.theme as Settings["theme"];
  if (typeof data.accent === "string" && data.accent in LEGACY_ACCENTS) data.accent = LEGACY_ACCENTS[data.accent];
  if (data.accent === "custom" || ACCENTS.some((entry) => entry.id === data.accent)) theme.accent = data.accent as Settings["accent"];
  if (isHex(data.customAccent)) theme.customAccent = (data.customAccent as string).toLowerCase();
  if (data.corners === "sharp" || data.corners === "rounded") theme.corners = data.corners;
  if (data.density === "compact" || data.density === "comfortable") theme.density = data.density;
  if (data.contrast === "system" || data.contrast === "more" || data.contrast === "normal") theme.contrast = data.contrast;
  if (!Object.keys(theme).length) throw new Error("This theme file has no settings Promptuary Draw can use.");
  return theme;
}
