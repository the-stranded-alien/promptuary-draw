"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { CornerDownLeft, Search } from "@/icons";
import type { Command, CommandGroup } from "./commands";
import styles from "./CommandPalette.module.css";

const GROUP_ORDER: CommandGroup[] = ["Suggested", "Actions", "Boards", "Icons", "Templates", "Appearance"];
const GROUP_LIMIT: Record<CommandGroup, number> = { Suggested: 10, Actions: 8, Boards: 6, Icons: 12, Templates: 8, Appearance: 8 };

function rank(command: Command, words: string[]): number {
  const label = command.label.toLowerCase();
  const haystack = `${label} ${command.keywords ?? ""}`;
  if (!words.every((word) => haystack.includes(word))) return -1;
  const phrase = words.join(" ");
  if (label === phrase) return 0;
  if (label.startsWith(phrase)) return 1;
  if (label.split(/[\s:/()-]+/).some((part) => part.startsWith(words[0]))) return 2;
  return label.includes(words[0]) ? 3 : 4;
}

type Props = { open: boolean; onOpenChange: (open: boolean) => void; commands: Command[] };

export default function CommandPalette({ open, onOpenChange, commands }: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) {
      const suggested = commands.filter((command) => command.suggested);
      return [
        { group: "Suggested" as const, items: suggested.filter((command) => command.group !== "Icons") },
        { group: "Icons" as const, items: suggested.filter((command) => command.group === "Icons") },
        { group: "Boards" as const, items: commands.filter((command) => command.group === "Boards").slice(0, 5) },
      ].filter((section) => section.items.length);
    }
    const byGroup = new Map<CommandGroup, { command: Command; score: number }[]>();
    commands.forEach((command) => {
      const score = rank(command, words);
      if (score < 0) return;
      byGroup.set(command.group, [...(byGroup.get(command.group) ?? []), { command, score }]);
    });
    return GROUP_ORDER.flatMap((group) => {
      const matches = byGroup.get(group);
      if (!matches) return [];
      const items = matches.sort((a, b) => a.score - b.score || a.command.label.length - b.command.label.length).slice(0, GROUP_LIMIT[group]).map((entry) => entry.command);
      return [{ group, items }];
    });
  }, [commands, query]);

  const flat = useMemo(() => sections.flatMap((section) => section.items), [sections]);
  const offsets = useMemo(() => sections.map((_, sectionIndex) => sections.slice(0, sectionIndex).reduce((sum, section) => sum + section.items.length, 0)), [sections]);
  const activeIndex = Math.min(active, Math.max(0, flat.length - 1));

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const run = (command?: Command) => {
    if (!command) return;
    onOpenChange(false);
    // Let the dialog close and return focus before the action opens anything else.
    requestAnimationFrame(() => command.run());
  };

  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) { setQuery(""); setActive(0); } }}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={styles.overlay} />
        <RadixDialog.Content className={styles.palette} aria-describedby={undefined} onOpenAutoFocus={(event) => { event.preventDefault(); (event.currentTarget as HTMLElement).querySelector("input")?.focus(); }}>
          <RadixDialog.Title className="visually-hidden">Command palette</RadixDialog.Title>
          <div className={styles.searchRow}>
            <Search size={17} />
            <input
              className={styles.input}
              value={query}
              placeholder="Search actions, boards, icons, templates…"
              aria-label="Search commands"
              role="combobox"
              aria-expanded="true"
              aria-controls="fb-command-list"
              aria-activedescendant={flat[activeIndex] ? `fb-cmd-${activeIndex}` : undefined}
              onChange={(event) => { setQuery(event.target.value); setActive(0); }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") { event.preventDefault(); setActive((activeIndex + 1) % Math.max(1, flat.length)); }
                else if (event.key === "ArrowUp") { event.preventDefault(); setActive((activeIndex - 1 + flat.length) % Math.max(1, flat.length)); }
                else if (event.key === "Enter") { event.preventDefault(); run(flat[activeIndex]); }
              }}
            />
            <kbd className={styles.esc}>Esc</kbd>
          </div>
          <div className={styles.list} id="fb-command-list" role="listbox" ref={listRef} aria-label="Commands">
            {sections.map((section, sectionIndex) => (
              <div key={section.group} role="group" aria-label={section.group}>
                <div className={styles.groupLabel}>{section.group === "Icons" && !query ? "Favourite and recent icons" : section.group}</div>
                {section.items.map((command, itemIndex) => {
                  const current = offsets[sectionIndex] + itemIndex;
                  return (
                    <div
                      key={command.id}
                      id={`fb-cmd-${current}`}
                      role="option"
                      aria-selected={current === activeIndex}
                      data-index={current}
                      className={styles.item}
                      onMouseMove={() => { if (current !== activeIndex) setActive(current); }}
                      onClick={() => run(command)}
                    >
                      <span className={styles.itemIcon}>{command.icon}</span>
                      <span className={styles.itemLabel}>{command.label}</span>
                      {command.hint && <span className={styles.hint}>{command.hint}</span>}
                      {command.shortcut && <kbd className={styles.shortcut}>{command.shortcut}</kbd>}
                      {current === activeIndex && <CornerDownLeft size={14} className={styles.enter} />}
                    </div>
                  );
                })}
              </div>
            ))}
            {!flat.length && <p className={styles.empty}>No matches for “{query}”.</p>}
          </div>
          <div className={styles.footer}>
            <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
            <span><kbd>↵</kbd> run</span>
            <span>Icons from AWS, Google Cloud, and Azure are searchable here</span>
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
