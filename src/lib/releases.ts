// Release notes, newest first (Settings → Versions, Help, and once after an update).
// The first entry is this version: the same number as package.json (tested). Details are in CHANGELOG.md.
export type Release = { version: string; date: string; title: string; notes: string[] };

export const RELEASES: Release[] = [
  {
    version: "1.0.0-rc.3",
    date: "2026-12-23",
    title: "A picture for shared links",
    notes: ["A link to Draw now shows a picture when you share it."],
  },
  {
    version: "1.0.0-rc.2",
    date: "2026-12-23",
    title: "Safe in two tabs, and easier to undo",
    notes: [
      "Open a board in two tabs and changes appear in both. Before, one tab could overwrite the other.",
      "Undo works for everything you delete: boards, versions, saved shapes, icons and styles.",
      "Settings has Storage, App and Versions sections, a switch to hide AI features, and a theme that follows your device.",
      "Draw has its own logo. Help is always at the top right, or press ?.",
    ],
  },
  {
    version: "1.0.0-rc.1",
    date: "2026-12-05",
    title: "First release candidate",
    notes: ["About 6,000 icons, 137 shapes and 128 templates behind one search.", "Generate, import, animate, present and export, all in your browser."],
  },
  {
    version: "0.26.0",
    date: "2026-12-05",
    title: "Safer boards, and Help",
    notes: ["Changes are recovered if a tab closes before they are saved.", "Backups include your own icons, with a reminder after 30 days.", "Help covers getting started, importing, exporting and animation."],
  },
  {
    version: "0.25.0",
    date: "2026-12-05",
    title: "Diagrams that move",
    notes: ["Animate the flow along connectors.", "Build a board step by step, and present with zoom, slide or fade.", "Export animated SVG, GIF and video."],
  },
];
export const APP_VERSION = RELEASES[0].version;
export const releaseDay = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
