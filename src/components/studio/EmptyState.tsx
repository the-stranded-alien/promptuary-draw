"use client";

// Shown over an empty board. It doesn't block the canvas: drawing anywhere,
// or adding anything, makes it disappear.

import { ChevronRight, Command, FileInput, LayoutTemplate, Shapes, Type } from "@/icons";
import { ALL_CLOUD_ICONS, PROVIDERS } from "@/lib/cloudIcons";
import type { InsertStyle } from "@/lib/canvas";
import type { ThemeBase } from "@/lib/preferences";
import ItemPreview from "./ItemPreview";
import { START_HERE, TEMPLATE_ENTRIES } from "./library/templateEntries";
import type { TemplateEntry } from "./library/templateEntries";
import styles from "./EmptyState.module.css";

const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
const iconCount = Math.floor(ALL_CLOUD_ICONS.length / 100) * 100;
const FEATURED = START_HERE;
const featured = FEATURED.map((id) => TEMPLATE_ENTRIES.find((entry) => entry.id === id)).filter((entry): entry is TemplateEntry => Boolean(entry));

export default function EmptyState({ onBrowseIcons, onTemplates, onImport, onPalette, onStartFromText, onUseTemplate, insertStyle, theme }: {
  onBrowseIcons: () => void; onTemplates: () => void; onImport: () => void; onPalette: () => void; onStartFromText: () => void;
  onUseTemplate: (entry: TemplateEntry) => void; insertStyle: InsertStyle; theme: ThemeBase;
}) {
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.providers} aria-hidden="true">
          {PROVIDERS.map((provider) => <i key={provider.id} style={{ background: provider.color }} />)}
        </div>
        <h2>Start your diagram</h2>
        <p>Draw with the toolbar above, or start from something ready-made.</p>
        <div className={styles.actions}>
          <button onClick={onStartFromText}><span className={styles.icon}><Type size={18} /></span><span><strong>Start from text</strong><small>Type “User -&gt; API -&gt; Database” and get a diagram</small></span></button>
          <button onClick={onBrowseIcons}><span className={styles.icon}><Shapes size={18} /></span><span><strong>Add cloud icons</strong><small>{iconCount}+ official AWS, Google Cloud, and Azure icons</small></span></button>
          <button onClick={onImport}><span className={styles.icon}><FileInput size={18} /></span><span><strong>Import a file</strong><small>diagrams.net, Mermaid, Terraform, CloudFormation…</small></span></button>
        </div>
        <div className={styles.templatesHead}>
          <span><LayoutTemplate size={14} />Templates</span>
          <button type="button" onClick={onTemplates}>Browse all<ChevronRight size={13} /></button>
        </div>
        <ul className={styles.carousel} aria-label="Featured templates">
          {featured.map((entry) => (
            <li key={entry.id}>
              <button type="button" onClick={() => onUseTemplate(entry)} data-tooltip={`Use the ${entry.name} template`}>
                <ItemPreview id={`empty-${entry.id}`} build={entry.build} style={insertStyle} theme={theme} />
                <span>{entry.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <button className={styles.palette} onClick={onPalette}><Command size={13} />Press <kbd>{mod}K</kbd> to search everything</button>
      </div>
    </div>
  );
}
