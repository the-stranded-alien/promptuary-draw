import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, loadSettings, saveSettings, themeBase } from "@/lib/preferences";

// An in-memory localStorage; Node's own experimental one isn't usable without a backing file.
const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, String(value)),
  removeItem: (key: string) => void store.delete(key),
  clear: () => store.clear(),
});

describe("settings", () => {
  beforeEach(() => localStorage.clear());

  it("returns defaults when nothing is stored", () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("lets new visitors follow their device, and keeps light for people who already have boards", () => {
    expect(loadSettings().theme).toBe("system");
    localStorage.setItem("forgeboard-active-board", "board-default");
    expect(loadSettings().theme).toBe("system");
    localStorage.clear();
    localStorage.setItem("forgeboard-active-board", "board-default");
    expect(loadSettings().theme).toBe("light");
    expect(loadSettings().theme).toBe("light");
  });

  it("migrates the old theme and canvas style keys", () => {
    localStorage.setItem("forgeboard-theme", "dark");
    localStorage.setItem("forgeboard-canvas-style", "sketch");
    expect(loadSettings()).toMatchObject({ theme: "dark", canvasStyle: "sketch", font: "hand", arrowType: "round" });
  });

  it("ignores old keys once settings exist", () => {
    saveSettings({ ...DEFAULT_SETTINGS, theme: "paper" });
    localStorage.setItem("forgeboard-theme", "dark");
    expect(loadSettings().theme).toBe("paper");
  });

  it("fills new fields and drops unknown theme and accent values", () => {
    localStorage.setItem("forgeboard-settings", JSON.stringify({ theme: "neon", accent: "gold", density: "compact" }));
    expect(loadSettings()).toMatchObject({ theme: DEFAULT_SETTINGS.theme, accent: DEFAULT_SETTINGS.accent, density: "compact", iconSize: 64 });
  });

  it("survives corrupt storage", () => {
    localStorage.setItem("forgeboard-settings", "{not json");
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("maps themes to a light or dark base", () => {
    expect(themeBase("midnight")).toBe("dark");
    expect(themeBase("arctic")).toBe("light");
  });
});
