"use client";

// Results for a search across every tab: the best icons from all clouds and packs first, then
// each kind's best few in order of how well they match, each with "Show all".

import { useMemo } from "react";
import type { DragPayload } from "@/lib/canvas";
import type { PackIcon } from "@/lib/iconPacks";
import type { ShapeItem } from "@/lib/libraryCatalog";
import { searchAllIcons } from "@/lib/librarySearch";
import { matchScore } from "@/lib/ranking";
import type { Usage } from "@/lib/ranking";
import type { StylePreset } from "@/lib/stylePresets";
import { Button } from "../ui";
import type { useCloudMatches } from "./CloudTab";
import type { useIconPackMatches } from "./IconsTab";
import { BoundarySection, Empty, IconTile, PackTile, Section, ShapeTile, StyleTile, TemplateCard } from "./parts";
import type { PreviewProps } from "./parts";
import { templateTag } from "./templateEntries";
import type { TemplateEntry } from "./templateEntries";
import styles from "../LibraryPanel.module.css";

type Tab = "cloud" | "icons" | "shapes" | "templates" | "styles";
const TOP = 8;

const ranked = <T extends { name: string; keywords?: string }>(needle: string, items: readonly T[], extra: (item: T) => string = () => "") =>
  items
    .map((item, index) => ({ item, index, score: matchScore(needle, { name: item.name, keywords: `${item.keywords ?? ""} ${extra(item)}` }) ?? 9 }))
    .sort((a, b) => a.score - b.score || a.index - b.index);

export function SearchResults({ needle, query, cloud, packs, shapes, templates, styleMatches, usage, preview, onInsert, onApplyStyle, onShowTab, onRemoveSaved }: {
  needle: string;
  query: string;
  cloud: ReturnType<typeof useCloudMatches>;
  packs: ReturnType<typeof useIconPackMatches>;
  shapes: ShapeItem[];
  templates: TemplateEntry[];
  styleMatches: StylePreset[];
  usage: Usage;
  preview: PreviewProps;
  onInsert: (payload: DragPayload) => void;
  onApplyStyle: (preset: StylePreset) => void;
  onShowTab: (tab: Tab) => void;
  onRemoveSaved: (id: string) => void;
}) {
  const loadedPacks = useMemo(() => Object.values(packs.loaded).flat() as PackIcon[], [packs.loaded]);
  const hits = useMemo(() => searchAllIcons(needle, loadedPacks, usage), [needle, loadedPacks, usage]);
  const shapeHits = useMemo(() => ranked(needle, shapes, (item) => item.section), [needle, shapes]);
  const templateHits = useMemo(() => ranked(needle, templates, (item) => `${item.description ?? ""} ${item.kind ?? ""} ${item.provider ?? ""}`), [needle, templates]);
  const styleHits = useMemo(() => ranked(needle, styleMatches, (item) => item.group), [needle, styleMatches]);

  const top = hits.slice(0, TOP);
  const shown = new Set(top.map((hit) => hit.icon.id));
  const cloudRest = hits.filter((hit) => hit.kind === "icon" && !shown.has(hit.icon.id)).slice(0, TOP);
  const packRest = hits.filter((hit) => hit.kind === "pack-icon" && !shown.has(hit.icon.id)).slice(0, TOP);
  const tile = (hit: (typeof hits)[number]) => hit.kind === "icon"
    ? <IconTile key={hit.icon.id} icon={hit.icon} showProvider onInsert={() => onInsert({ kind: "icon", id: hit.icon.id })} />
    : <PackTile key={hit.icon.id} icon={hit.icon} onInsert={() => onInsert({ kind: "pack-icon", id: hit.icon.id })} />;
  const more = (tab: Tab, count: number, label: string) => count > 0 && (
    <Button size="sm" variant="ghost" className={styles.showAll} onClick={() => onShowTab(tab)}>Show all {count} in {label}</Button>
  );

  // Kinds in order of their best match, so a search for "swimlane" leads with templates.
  const groups: { tab: Tab; best: number; node: React.ReactNode }[] = [];
  if (cloudRest.length || cloud.boundaryMatches.length) {
    groups.push({ tab: "cloud", best: Math.floor((cloudRest[0]?.rank ?? 90_000) / 10_000), node: (
      <Section key="cloud" title="Cloud" count={cloud.count}>
        {cloudRest.length > 0 && <div className={styles.iconGrid}>{cloudRest.map(tile)}</div>}
        {cloud.boundaryMatches.length > 0 && <BoundarySection presets={cloud.boundaryMatches.slice(0, 4)} onInsert={onInsert} showProvider />}
        {more("cloud", cloud.count, "Cloud")}
      </Section>
    ) });
  }
  if (packRest.length) {
    groups.push({ tab: "icons", best: Math.floor(packRest[0].rank / 10_000), node: (
      <Section key="icons" title="Icons" count={packs.count}>
        <div className={styles.iconGrid}>{packRest.map(tile)}</div>
        {more("icons", packs.count, "Icons")}
      </Section>
    ) });
  }
  if (shapeHits.length) {
    groups.push({ tab: "shapes", best: shapeHits[0].score, node: (
      <Section key="shapes" title="Shapes" count={shapeHits.length}>
        <div className={styles.shapeGrid}>{shapeHits.slice(0, 6).map(({ item }) => <ShapeTile key={item.id} item={item} {...preview} onInsert={onInsert} onRemoveSaved={onRemoveSaved} />)}</div>
        {shapeHits.length > 6 && more("shapes", shapeHits.length, "Shapes")}
      </Section>
    ) });
  }
  if (templateHits.length) {
    groups.push({ tab: "templates", best: templateHits[0].score, node: (
      <Section key="templates" title="Templates" count={templateHits.length}>
        <div className={styles.templateGrid}>
          {templateHits.slice(0, 4).map(({ item }) => (
            <TemplateCard key={item.id} id={`search-${item.id}`} name={item.name} description={item.description} build={item.build}
              provider={item.provider} kind={templateTag(item)} payload={item.payload} {...preview} onInsert={onInsert} />
          ))}
        </div>
        {templateHits.length > 4 && more("templates", templateHits.length, "Templates")}
      </Section>
    ) });
  }
  if (styleHits.length) {
    groups.push({ tab: "styles", best: styleHits[0].score, node: (
      <Section key="styles" title="Styles" count={styleHits.length}>
        <div className={styles.styleGrid}>{styleHits.slice(0, 6).map(({ item }) => <StyleTile key={item.id} preset={item} onApply={() => onApplyStyle(item)} />)}</div>
        {styleHits.length > 6 && more("styles", styleHits.length, "Styles")}
      </Section>
    ) });
  }
  const order: Tab[] = ["cloud", "icons", "shapes", "templates", "styles"];
  groups.sort((a, b) => a.best - b.best || order.indexOf(a.tab) - order.indexOf(b.tab));

  if (!top.length && !groups.length) {
    return <Empty>Nothing matches “{query}”. Try a shorter word, a product name like Postgres, or a service abbreviation like S3, GKE, or AKS.</Empty>;
  }
  return (
    <>
      {top.length > 0 && (
        <Section title="Top results">
          <div className={styles.iconGrid}>{top.map(tile)}</div>
        </Section>
      )}
      {groups.map((group) => group.node)}
    </>
  );
}
