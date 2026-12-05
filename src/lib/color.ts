// Color math for custom accents: WCAG contrast and accessible light/dark variants.

export type Rgb = [number, number, number];

export const isHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

export function normalizeHex(value: string): string | null {
  const raw = value.trim().replace(/^#/, "");
  const full = /^[0-9a-f]{3}$/i.test(raw) ? raw.split("").map((c) => c + c).join("") : raw;
  return /^[0-9a-f]{6}$/i.test(full) ? `#${full.toLowerCase()}` : null;
}

export const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const toHex = (rgb: Rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

export function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Mixes `a` with `b`; weight is the share of `a` (like CSS color-mix in sRGB). */
export function mix(a: string, b: string, weight: number): string {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex(x.map((v, i) => v * weight + y[i] * (1 - weight)) as Rgb);
}

function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = toRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

/** Moves lightness in steps until `ok` holds (or the end of the range). */
function adjust(hex: string, direction: -1 | 1, ok: (color: string) => boolean): string {
  const [h, s, l] = toHsl(hex);
  for (let next = l; next >= 0 && next <= 1; next += direction * 0.01) {
    const color = fromHsl(h, s, next);
    if (ok(color)) return color;
  }
  return direction < 0 ? "#000000" : "#ffffff";
}

// The surfaces accent colors sit on, per base. Text and focus rings use the accent directly.
export const LIGHT_SURFACES = ["#ffffff", "#f4f3fa", "#f8f7fd", "#fffdf8", "#f2ede3", "#fbfcfe", "#e9eef5"];
export const DARK_SURFACES = ["#16142a", "#1e1b36", "#0e0c1a", "#0d1322", "#121a2d", "#0a0a0a", "#111111"];
export const ON_ACCENT = { light: "#ffffff", dark: "#13111f" };
const AA = 4.5;

/** The light-base accent text color the stylesheet derives (accent mixed with 12% black). */
export const lightAccentText = (accent: string) => mix(accent, "#000000", 0.88);

const lightOk = (color: string) => contrast(color, ON_ACCENT.light) >= AA && LIGHT_SURFACES.every((surface) => contrast(color, surface) >= 3);
const darkOk = (color: string) => contrast(color, ON_ACCENT.dark) >= AA && DARK_SURFACES.every((surface) => contrast(color, surface) >= AA);

export type AccentVariants = { light: { accent: string; accent2: string }; dark: { accent: string; accent2: string } };

/** Light and dark accent pairs from any color, adjusted to meet AA contrast on every theme. */
export function accentVariants(input: string): AccentVariants {
  const base = normalizeHex(input) ?? "#d41a75";
  const [h, s, l] = toHsl(base);
  const second = fromHsl((h + 28) % 360, s, l);
  const forLight = (color: string) => (lightOk(color) ? color : adjust(color, -1, lightOk));
  const forDark = (color: string) => (darkOk(color) ? color : adjust(color, 1, darkOk));
  return {
    light: { accent: forLight(base), accent2: forLight(second) },
    dark: { accent: forDark(base), accent2: forDark(second) },
  };
}
