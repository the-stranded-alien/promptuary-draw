"use client";

// Help (plan 6, Q4): getting started, shortcuts, import, export, animation, licensing,
// and What's new (lib/releases.ts).

import { useMemo, useState } from "react";
import { LifeBuoy, Search } from "@/icons";
import { FloatingPanel } from "./ToolPanels";
import { MOD as mod } from "@/lib/platform";
import { RELEASES, releaseDay } from "@/lib/releases";
import { SHORTCUTS } from "./sections";
import styles from "./HelpPanel.module.css";

type Topic = { id: string; title: string; body: React.ReactNode; text: string };

const TOPICS: { id: string; title: string; points: string[] }[] = [
  { id: "start", title: "Getting started", points: [
    "Pick a template, or drag shapes and icons from the library on the left.",
    `Press ${mod} K to search every action, icon and template.`,
    "Select a shape and click a + handle to add a connected shape on that side.",
    "Everything saves in this browser as you work. Nothing leaves your device.",
  ] },
  { id: "import", title: "Importing", points: [
    `Open a .pdraw, .forgeboard, .excalidraw, Mermaid, draw.io or PlantUML file with ${mod} O, or drop it on the canvas.`,
    "Paste Mermaid or plain text into Generate to turn it into a diagram.",
    "Add your own SVG or PNG icons under Library → Icons → My icons.",
  ] },
  { id: "export", title: "Exporting", points: [
    "Export → Image saves PNG or SVG for the board, the selection or one frame.",
    "Animated export saves an animated SVG, a GIF or a WebM video of connector flow.",
    "Export frames saves every frame as a PDF or a set of images.",
    `Save a .pdraw file (${mod} S) to keep an editable copy, and back up every board from Settings → Storage.`,
  ] },
  { id: "animation", title: "Animation", points: [
    "Select an arrow and choose Flow to animate dashes, dots, a pulse or particles along it.",
    "View → Play animations previews flow while you edit. Presenting always plays it.",
    "Step-by-step build reveals the board in order: by numbered steps, by frame, or in a custom order.",
    "Presenting offers zoom, slide and fade transitions. With reduced motion, flow is drawn as a still pattern.",
  ] },
  { id: "storage", title: "Storage and backup", points: [
    "Boards, versions, saved shapes and your icons are kept in this browser only.",
    "Settings → Storage shows the space used, backs everything up to one file, and restores it as copies.",
    "A board open in two tabs stays the same in both. If both changed the same shape, the later change wins.",
    "Deleted a board, a version, a saved shape or an icon? Choose Undo in the message that appears.",
    "Version history (board menu) brings back an earlier state of a board.",
  ] },
  { id: "settings", title: "Settings and install", points: [
    "Settings → Appearance has themes, accents, high contrast, density and corners.",
    "Settings → Features hides AI features, the empty-board guide and the question before clearing a board.",
    "Settings → App installs Draw in its own window. It opens without a connection after the first visit.",
  ] },
  { id: "licensing", title: "Licensing", points: [
    "Your diagrams are yours. Cloud provider icons follow each provider's terms and must not be modified.",
    "Tech logos are trademarks of their owners, shown unmodified.",
    "Open-source notices are listed in third-party-notices.txt.",
  ] },
];

export function HelpPanel({ onClose, onOpenPalette }: { onClose: () => void; onOpenPalette: () => void }) {
  const [query, setQuery] = useState("");

  const topics = useMemo<Topic[]>(() => [
    ...TOPICS.map((topic) => ({
      id: topic.id, title: topic.title, text: topic.points.join(" "),
      body: <ul className={styles.list}>{topic.points.map((point) => <li key={point}>{point}</li>)}</ul>,
    })),
    {
      id: "shortcuts", title: "Keyboard shortcuts",
      text: SHORTCUTS.flatMap((group) => group.items.map(([label, keys]) => `${group.group} ${label} ${keys}`)).join(" "),
      body: SHORTCUTS.map((group) => (
        <div key={group.group} className={styles.keys}>
          <span className={styles.group}>{group.group}</span>
          {group.items.map(([label, keys]) => <span key={label} className={styles.key}><span>{label}</span><kbd>{keys}</kbd></span>)}
        </div>
      )),
    },
  ], []);
  const needle = query.trim().toLowerCase();
  const shown = needle ? topics.filter((topic) => `${topic.title} ${topic.text}`.toLowerCase().includes(needle)) : topics;

  return (
    <FloatingPanel title="Help" icon={<LifeBuoy size={15} />} onClose={onClose}>
      <label className={styles.search}>
        <Search size={14} />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search help" aria-label="Search help" />
      </label>
      {shown.map((topic, index) => (
        <details key={topic.id} className={styles.topic} open={Boolean(needle) || index === 0}>
          <summary>{topic.title}</summary>
          {topic.body}
        </details>
      ))}
      {!shown.length && <p className={styles.empty}>Nothing matches “{query}”. Try the command palette.</p>}
      {!needle && (
        <details className={styles.topic}>
          <summary>What&apos;s new</summary>
          {RELEASES.map((release) => (
            <section key={release.version} className={styles.release}>
              <h3>{release.version}<span>{releaseDay(release.date)}</span></h3>
              <ul className={styles.list}>{release.notes.map((note) => <li key={note}>{note}</li>)}</ul>
            </section>
          ))}
        </details>
      )}
      <div className={styles.links}>
        <button type="button" className={styles.link} onClick={() => { onClose(); onOpenPalette(); }}>Search every action ({mod} K)</button>
        <a className={styles.link} href="/guide/" target="_blank" rel="noopener">Open the guide</a>
      </div>
    </FloatingPanel>
  );
}
