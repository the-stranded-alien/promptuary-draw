import { AppWindow, Cloud, HardDrive, History, Info, Paintbrush, PenTool, SlidersHorizontal } from "@/icons";
import type { Icon } from "@/icons";
import { MOD } from "@/lib/platform";

/** The sections of Settings, in the family's order. Also in the command palette. */
export const SECTIONS = [
  { id: "appearance", label: "Appearance", icon: Paintbrush, keywords: "theme accent colour dark light contrast corners density motion" },
  { id: "canvas", label: "Canvas", icon: PenTool, keywords: "defaults font arrows stroke background grid snap" },
  { id: "library", label: "Library", icon: Cloud, keywords: "icons provider labels recents" },
  { id: "features", label: "Features", icon: SlidersHorizontal, keywords: "hide ai tour guide confirm" },
  { id: "storage", label: "Storage", icon: HardDrive, keywords: "backup restore space data delete all export workspace" },
  { id: "app", label: "App", icon: AppWindow, keywords: "install offline dock home screen" },
  { id: "versions", label: "Versions", icon: History, keywords: "what's new release notes changelog update" },
  { id: "about", label: "About", icon: Info, keywords: "licence sources version" },
] as const satisfies readonly { id: string; label: string; icon: Icon; keywords: string }[];
export type SettingsTab = (typeof SECTIONS)[number]["id"];

export const SHORTCUTS: { group: string; items: [string, string][] }[] = [
  { group: "Workspace", items: [["Command palette", `${MOD} K`], ["Help and shortcuts", "?"], ["Search the library", "/"], ["Toggle library", `${MOD} \\`], ["Focus mode", `${MOD} .`], ["Settings", `${MOD} ,`], ["Import a file", `${MOD} O`], ["Save a Draw file", `${MOD} S`], ["Copy as PNG", "⇧ Alt C"]] },
  { group: "Tools", items: [["Select", "V or 1"], ["Hand (pan)", "H"], ["Rectangle", "R or 2"], ["Diamond", "D or 3"], ["Ellipse", "O or 4"], ["Arrow", "A or 5"], ["Line", "L or 6"], ["Draw", "P or 7"], ["Text", "T or 8"], ["Image", "9"], ["Eraser", "E or 0"], ["Frame", "F"]] },
  { group: "Editing", items: [["Undo / redo", `${MOD} Z / ${MOD} ⇧ Z`], ["Duplicate", `${MOD} D`], ["Group / ungroup", `${MOD} G / ${MOD} ⇧ G`], ["Bring forward / send backward", `${MOD} ] / ${MOD} [`], ["Lock / unlock", `${MOD} ⇧ L`], ["Find and replace", `${MOD} F`]] },
  { group: "View", items: [["Zoom to fit", "⇧ 1"], ["Zoom to selection", "⇧ 2"], ["Reset zoom", `${MOD} 0`], ["Toggle grid", `${MOD} '`], ["Snap to objects", "Alt S"], ["Pan", "Space + drag"]] },
  { group: "Presenting", items: [["Next frame or step", "→ or Space"], ["Previous", "← or Backspace"], ["First / last", "Home / End"], ["Laser pointer", "L"], ["End", "Esc"]] },
];
