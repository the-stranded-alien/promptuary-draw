import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { accentVariants, contrast, DARK_SURFACES, LIGHT_SURFACES, lightAccentText, ON_ACCENT } from "@/lib/color";
import { parseThemeFile, exportThemeFile } from "@/lib/themeFile";
import { DEFAULT_SETTINGS } from "@/lib/preferences";

const css = fs.readFileSync(path.join(__dirname, "../../src/app/globals.css"), "utf8");

/** Token values per theme, with the light root as the fallback for light themes and "dark" for dark ones. */
function tokens(selector: string): Record<string, string> {
  const block = css.match(new RegExp(`${selector.replace(/[[\]"]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  return Object.fromEntries([...block.matchAll(/--fb-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2].toLowerCase()]));
}
const root = tokens(":root");
const dark = { ...root, ...tokens('[data-base="dark"]') };
const THEMES: Record<string, Record<string, string>> = {
  light: root,
  paper: { ...root, ...tokens('[data-theme="paper"]') },
  arctic: { ...root, ...tokens('[data-theme="arctic"]') },
  dark,
  midnight: { ...dark, ...tokens('[data-theme="midnight"]') },
  carbon: { ...dark, ...tokens('[data-theme="carbon"]') },
};

describe("theme contrast", () => {
  for (const [theme, t] of Object.entries(THEMES)) {
    it(`${theme}: body and secondary text meet AA on every surface`, () => {
      for (const text of ["text", "text-2", "text-3"]) {
        for (const surface of ["bg", "surface", "surface-2"]) {
          expect.soft(contrast(t[text], t[surface]), `${theme} ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }

  it("every built-in accent meets AA on light and dark themes", () => {
    const light = { ...Object.fromEntries([...css.matchAll(/^\[data-accent="(\w+)"\] \{ --fb-accent: (#\w+)/gm)].map((m) => [m[1], m[2]])) };
    const darkAccents = Object.fromEntries([...css.matchAll(/^\[data-base="dark"\]\[data-accent="(\w+)"\] \{ --fb-accent: (#\w+)/gm)].map((m) => [m[1], m[2]]));
    expect(Object.keys(light)).toEqual(["magenta", "violet", "coral", "amber", "teal"]);
    expect(Object.keys(darkAccents)).toHaveLength(5);
    for (const [id, color] of Object.entries(light)) {
      expect.soft(contrast(color, ON_ACCENT.light), `${id} button text`).toBeGreaterThanOrEqual(4.5);
      for (const surface of LIGHT_SURFACES) expect.soft(contrast(lightAccentText(color), surface), `${id} text on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const [id, color] of Object.entries(darkAccents)) {
      expect.soft(contrast(color, ON_ACCENT.dark), `${id} button text`).toBeGreaterThanOrEqual(4.5);
      for (const surface of DARK_SURFACES) expect.soft(contrast(color, surface), `${id} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("custom accents", () => {
  it.each(["#ffeb3b", "#00ff00", "#0000ff", "#111111", "#ff69b4", "#808080", "#fff"])("derives AA variants from %s", (input) => {
    const variants = accentVariants(input);
    for (const color of [variants.light.accent, variants.light.accent2]) {
      expect(contrast(color, ON_ACCENT.light)).toBeGreaterThanOrEqual(4.5);
      for (const surface of LIGHT_SURFACES) expect(contrast(lightAccentText(color), surface)).toBeGreaterThanOrEqual(4.5);
    }
    for (const color of [variants.dark.accent, variants.dark.accent2]) {
      expect(contrast(color, ON_ACCENT.dark)).toBeGreaterThanOrEqual(4.5);
      for (const surface of DARK_SURFACES) expect(contrast(color, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps an already accessible color as is", () => {
    expect(accentVariants("#d41a75").light.accent).toBe("#d41a75");
  });
});

describe("theme files", () => {
  it("round-trips appearance settings", () => {
    const text = exportThemeFile({ ...DEFAULT_SETTINGS, theme: "arctic", accent: "custom", customAccent: "#c026d3", corners: "rounded" });
    expect(parseThemeFile(text)).toEqual({ theme: "arctic", accent: "custom", customAccent: "#c026d3", corners: "rounded", density: "comfortable", contrast: "system" });
  });

  it("drops unknown values and rejects other files", () => {
    expect(parseThemeFile(JSON.stringify({ type: "forgeboard-theme", theme: "neon", accent: "blue", customAccent: "red" }))).toEqual({ accent: "violet" });
    expect(() => parseThemeFile("{}")).toThrow(/Promptuary Draw theme/);
    expect(() => parseThemeFile("nope")).toThrow();
  });
});
