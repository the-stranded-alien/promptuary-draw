"use client";

import { Maximize2 } from "@/icons";
import type { DragPayload } from "@/lib/canvas";
import { PROVIDERS } from "@/lib/cloudIcons";
import type { Provider } from "@/lib/preferences";
import { Button } from "../ui";
import { Chips, Empty, Section, TemplateCard } from "./parts";
import type { PreviewProps } from "./parts";
import { POPULAR, START_HERE, TEMPLATE_ENTRIES, TEMPLATE_GROUPS, matchesTemplate, templateTag } from "./templateEntries";
import type { TemplateEntry } from "./templateEntries";
import styles from "../LibraryPanel.module.css";

export type TemplateFilter = Provider | "all" | "generic";

export function useTemplateMatches(needle: string, templateFilter: TemplateFilter) {
  const entries = TEMPLATE_ENTRIES.filter((entry) =>
    (templateFilter === "all" || (templateFilter === "generic" ? !entry.provider : entry.provider === templateFilter)) && matchesTemplate(entry, needle));
  return { entries, count: entries.length };
}

export function TemplatesTab({ needle, query, templateFilter, setTemplateFilter, matches: found, preview, onInsert, onOpenGallery }: {
  needle: string;
  query: string;
  templateFilter: TemplateFilter;
  setTemplateFilter: (filter: TemplateFilter) => void;
  matches: ReturnType<typeof useTemplateMatches>;
  preview: PreviewProps;
  onInsert: (payload: DragPayload) => void;
  onOpenGallery: () => void;
}) {
  return (
    <>
      <Button className={styles.galleryButton} onClick={onOpenGallery}><Maximize2 size={14} />Open the template gallery</Button>
      <Chips
        label="Template provider"
        value={templateFilter}
        onChange={setTemplateFilter}
        options={[
          { value: "all", label: "All" },
          ...PROVIDERS.map((entry) => ({ value: entry.id, label: entry.label, color: entry.color })),
          { value: "generic", label: "Generic" },
        ]}
      />
      {!needle && templateFilter === "all" && ([["Start here", START_HERE], ["Popular", POPULAR]] as const).map(([title, ids]) => (
        <Section key={title} title={title} count={ids.length}>
          <div className={styles.templateGrid}>
            {ids.map((id) => TEMPLATE_ENTRIES.find((entry) => entry.id === id)).filter((entry): entry is TemplateEntry => Boolean(entry)).map((entry) => (
              <TemplateCard key={entry.id} id={`${title === "Popular" ? "popular" : "start"}-${entry.id}`} name={entry.name} description={entry.description} build={entry.build}
                provider={entry.provider} kind={templateTag(entry)} payload={entry.payload} {...preview} onInsert={onInsert} />
            ))}
          </div>
        </Section>
      ))}
      {TEMPLATE_GROUPS.map((group) => {
        const items = found.entries.filter((entry) => entry.group === group.value);
        if (!items.length) return null;
        return (
          <Section key={group.value} title={group.label} count={items.length}>
            <div className={styles.templateGrid}>
              {items.map((entry) => (
                <TemplateCard key={entry.id} id={`tab-${entry.id}`} name={entry.name} description={entry.description} build={entry.build}
                  provider={entry.provider} kind={templateTag(entry)} payload={entry.payload} {...preview} onInsert={onInsert} />
              ))}
            </div>
          </Section>
        );
      })}
      {!found.count && <Empty>{needle ? `No templates match “${query}”.` : "No templates for this filter yet."}</Empty>}
      <p className={styles.attribution}>Templates are starting points. Check security, resilience, and cost for your workload.</p>
    </>
  );
}
