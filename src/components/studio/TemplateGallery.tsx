"use client";

// The template gallery: large previews, filters by type and cloud, frame structure,
// and "Use template" on this board or a new one.

import { useMemo, useState } from "react";
import { FilePlus2, Frame, LayoutTemplate, Plus, Search } from "@/icons";
import type { InsertStyle } from "@/lib/canvas";
import { PROVIDERS, providerInfo } from "@/lib/cloudIcons";
import type { Provider, ThemeBase } from "@/lib/preferences";
import ItemPreview from "./ItemPreview";
import { POPULAR, START_HERE, TEMPLATE_ENTRIES, TEMPLATE_GROUPS, frameNames, matchesTemplate } from "./library/templateEntries";
import type { TemplateEntry, TemplateGroup } from "./library/templateEntries";
import { Button, Dialog } from "./ui";
import styles from "./TemplateGallery.module.css";

type Filter = "all" | "start" | "popular" | TemplateGroup;
const byIds = (ids: string[]) => ids.map((id) => TEMPLATE_ENTRIES.find((entry) => entry.id === id)).filter((entry): entry is TemplateEntry => Boolean(entry));
const inFilter = (entry: TemplateEntry, filter: Filter) => filter === "all" || (filter === "start" ? START_HERE.includes(entry.id) : filter === "popular" ? POPULAR.includes(entry.id) : entry.group === filter);

export function TemplateGallery({ open, onOpenChange, base, insertStyle, onUse, onUseInNewBoard }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  base: ThemeBase;
  insertStyle: InsertStyle;
  onUse: (entry: TemplateEntry) => void;
  onUseInNewBoard: (entry: TemplateEntry) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [cloud, setCloud] = useState<Provider | "any">("any");
  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => (filter === "start" ? byIds(START_HERE) : filter === "popular" ? byIds(POPULAR) : TEMPLATE_ENTRIES).filter((entry) =>
    inFilter(entry, filter) && (cloud === "any" || entry.provider === cloud) && matchesTemplate(entry, needle)), [cloud, filter, needle]);
  // Browsing everything: start here, popular, then each use case under its own heading.
  const sections = useMemo(() => (filter === "all" && !needle && cloud === "any"
    ? [{ title: "Start here", items: byIds(START_HERE) }, { title: "Popular", items: byIds(POPULAR) },
      ...TEMPLATE_GROUPS.map((group) => ({ title: group.label, items: shown.filter((entry) => entry.group === group.value) }))]
    : [{ title: "", items: shown }]), [cloud, filter, needle, shown]);
  // Each visit starts with a fresh search; the type and cloud filters are kept.
  const close = (next: boolean) => { if (!next) setQuery(""); onOpenChange(next); };
  const use = (entry: TemplateEntry) => { setQuery(""); onUse(entry); };
  const useInNewBoard = (entry: TemplateEntry) => { setQuery(""); onUseInNewBoard(entry); };
  const count = (group: Filter) => TEMPLATE_ENTRIES.filter((entry) => inFilter(entry, group)).length;

  return (
    <Dialog open={open} onOpenChange={close} icon={<LayoutTemplate size={16} />} title="Templates"
      description="Start from an architecture, an AI app, a process, or a plan. Everything is editable." width={1120}>
      <div className={styles.layout}>
        <nav className={styles.rail} aria-label="Template types">
          {([{ value: "all", label: "All templates" }, { value: "start", label: "Start here" }, { value: "popular", label: "Popular" }, ...TEMPLATE_GROUPS] as { value: Filter; label: string }[]).map((option) => (
            <button key={option.value} type="button" className={styles.railItem} aria-pressed={filter === option.value} onClick={() => setFilter(option.value)}>
              {option.label}<span>{count(option.value)}</span>
            </button>
          ))}
          <h3 className={styles.railLabel}>Cloud</h3>
          <button type="button" className={styles.railItem} aria-pressed={cloud === "any"} onClick={() => setCloud("any")}>Any</button>
          {PROVIDERS.map((provider) => (
            <button key={provider.id} type="button" className={styles.railItem} aria-pressed={cloud === provider.id} onClick={() => setCloud(provider.id)}>
              <i className={styles.dot} style={{ background: provider.color }} />{provider.label}
            </button>
          ))}
        </nav>
        <div className={styles.main}>
          <label className={styles.search}>
            <Search size={14} aria-hidden />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search templates: “sequence”, “kubernetes”, “rag”…" aria-label="Search templates" />
          </label>
          <div className={styles.results}>
          {sections.filter((section) => section.items.length).map((section) => (
            <section key={section.title || "results"} aria-label={section.title || "Templates"}>
              {section.title && <h3 className={styles.sectionTitle}>{section.title}<span>{section.items.length}</span></h3>}
              <ul className={styles.grid} aria-label={section.title || "Templates"}>
                {section.items.map((entry) => <Card key={entry.id} entry={entry} base={base} insertStyle={insertStyle} onUse={use} onUseInNewBoard={useInNewBoard} />)}
              </ul>
            </section>
          ))}
          {!shown.length && <p className={styles.empty}>No templates match{query ? ` “${query}”` : ""}. Try another type or cloud.</p>}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

function Card({ entry, base, insertStyle, onUse, onUseInNewBoard }: { entry: TemplateEntry; base: ThemeBase; insertStyle: InsertStyle; onUse: (entry: TemplateEntry) => void; onUseInNewBoard: (entry: TemplateEntry) => void }) {
  const info = entry.provider ? providerInfo(entry.provider) : null;
  const frames = useMemo(() => (entry.payload.kind === "diagram" ? frameNames(entry) : []), [entry]);
  const label = TEMPLATE_GROUPS.find((group) => group.value === entry.group)?.label;
  return (
    <li className={styles.card}>
      {/* A mouse shortcut for "Use"; keyboard and screen reader users have the buttons below. */}
      <div className={styles.thumb} onClick={() => onUse(entry)} data-tooltip={`Add ${entry.name} to this board`} aria-hidden="true">
        <ItemPreview id={`gallery-${entry.id}`} build={entry.build} style={insertStyle} theme={base} />
      </div>
      <div className={styles.meta}>
        <strong>{entry.name}</strong>
        <span className={styles.tags}>
          {info ? <em><i className={styles.dot} style={{ background: info.color }} aria-hidden />{info.label}</em> : <em>{label}</em>}
          {entry.kind && <em>{entry.kind}</em>}
        </span>
        {entry.description && <p>{entry.description}</p>}
        {frames.length > 0 && <p className={styles.frames}><Frame size={12} aria-hidden />{frames.join(" → ")}</p>}
      </div>
      <div className={styles.actions}>
        <Button size="sm" variant="primary" onClick={() => onUse(entry)} aria-label={`Use ${entry.name} on this board`}><Plus size={14} />Use</Button>
        <Button size="sm" variant="ghost" onClick={() => onUseInNewBoard(entry)} aria-label={`Use ${entry.name} in a new board`}><FilePlus2 size={14} />New board</Button>
      </div>
    </li>
  );
}
