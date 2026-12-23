"use client";

// All boards at a glance: thumbnails, search, sort, tags, and new boards from templates.

import { useMemo, useState } from "react";
import { Copy, FilePlus2, LayoutGrid, LayoutTemplate, MoreHorizontal, PenLine, Search, Tag, Trash2 } from "@/icons";
import type { LocalBoard } from "@/lib/localWorkspace";
import type { ThemeBase } from "@/lib/preferences";
import { SceneThumb } from "./SceneThumb";
import { Button, Dialog, IconButton, Menu, MenuItem, MenuSeparator, Segmented } from "./ui";
import styles from "./BoardGallery.module.css";

type Sort = "recent" | "name";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  boards: LocalBoard[];
  activeBoardId?: string;
  base: ThemeBase;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onBrowseTemplates: () => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onSetTags: (id: string, tags: string[]) => void;
};

const ago = (time: number) => {
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return "Edited just now";
  if (minutes < 60) return `Edited ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Edited ${hours} h ago`;
  return `Edited ${new Date(time).toLocaleDateString([], { month: "short", day: "numeric", year: new Date(time).getFullYear() === new Date().getFullYear() ? undefined : "numeric" })}`;
};

/** Filters and sorts boards for the gallery. */
export function galleryBoards(boards: readonly LocalBoard[], query: string, tag: string | null, sort: Sort): LocalBoard[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return boards
    .filter((board) => !tag || board.tags?.includes(tag))
    .filter((board) => words.every((word) => board.name.toLowerCase().includes(word) || board.tags?.some((entry) => entry.includes(word))))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name, undefined, { numeric: true }) : b.updatedAt - a.updatedAt));
}

export function BoardGallery(props: Props) {
  const { open, onOpenChange, boards, activeBoardId, base } = props;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [tag, setTag] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; field: "name" | "tags" } | null>(null);
  const tags = useMemo(() => [...new Set(boards.flatMap((board) => board.tags ?? []))].sort(), [boards]);
  const shown = useMemo(() => galleryBoards(boards, query, tag, sort), [boards, query, tag, sort]);

  const close = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} icon={<LayoutGrid size={16} />} title="Boards" description={`${boards.length} board${boards.length === 1 ? "" : "s"} saved in this browser.`} width={1040}>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={14} aria-hidden />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search boards and tags" aria-label="Search boards" />
        </label>
        <Segmented<Sort> label="Sort boards" value={sort} onChange={setSort} options={[{ value: "recent", label: "Recent" }, { value: "name", label: "Name" }]} />
        <Button variant="ghost" onClick={props.onBrowseTemplates}><LayoutTemplate size={14} />New from template</Button>
        <Button onClick={() => { close(); props.onCreate(); }}><FilePlus2 size={14} />New board</Button>
      </div>
      {tags.length > 0 && (
        <div className={styles.tags} role="group" aria-label="Filter by tag">
          <button type="button" className={styles.chip} aria-pressed={tag === null} onClick={() => setTag(null)}>All</button>
          {tags.map((entry) => (
            <button key={entry} type="button" className={styles.chip} aria-pressed={tag === entry} onClick={() => setTag(tag === entry ? null : entry)}>#{entry}</button>
          ))}
        </div>
      )}
      <ul className={styles.grid} aria-label="Boards">
        {shown.map((board) => (
          <li key={board.id} className={styles.card} data-active={board.id === activeBoardId || undefined}>
            <button type="button" className={styles.open} onClick={() => { close(); props.onOpen(board.id); }} aria-label={`Open ${board.name}`}>
              <span className={styles.thumb} aria-hidden>{open && <SceneThumb scene={board.scene} cacheKey={`${board.id}-${board.updatedAt}`} theme={base} />}</span>
            </button>
            <div className={styles.meta}>
              {editing?.id === board.id && editing.field === "name" ? (
                <input
                  className={styles.inlineInput}
                  autoFocus
                  defaultValue={board.name}
                  aria-label="Board name"
                  onBlur={(event) => { props.onRename(board.id, event.target.value); setEditing(null); }}
                  onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") setEditing(null); }}
                />
              ) : (
                <strong className={styles.name} data-tooltip={board.name}>{board.name}</strong>
              )}
              <Menu align="end" width={200} trigger={<IconButton label={`More actions for ${board.name}`}><MoreHorizontal size={15} /></IconButton>}>
                <MenuItem icon={<PenLine size={14} />} onSelect={() => setTimeout(() => setEditing({ id: board.id, field: "name" }), 0)}>Rename</MenuItem>
                <MenuItem icon={<Tag size={14} />} onSelect={() => setTimeout(() => setEditing({ id: board.id, field: "tags" }), 0)}>Edit tags</MenuItem>
                <MenuItem icon={<Copy size={14} />} onSelect={() => props.onDuplicate(board.id)}>Duplicate</MenuItem>
                <MenuSeparator />
                <MenuItem icon={<Trash2 size={14} />} danger disabled={boards.length < 2} onSelect={() => props.onDelete(board.id)}>Delete</MenuItem>
              </Menu>
            </div>
            <span className={styles.time}>{board.id === activeBoardId ? "Open now · " : ""}{ago(board.updatedAt)}</span>
            {editing?.id === board.id && editing.field === "tags" ? (
              <input
                className={styles.inlineInput}
                autoFocus
                defaultValue={(board.tags ?? []).join(", ")}
                placeholder="payments, prod, draft"
                aria-label={`Tags for ${board.name}, separated by commas`}
                onBlur={(event) => { props.onSetTags(board.id, event.target.value.split(",")); setEditing(null); }}
                onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") setEditing(null); }}
              />
            ) : board.tags?.length ? (
              <span className={styles.cardTags}>{board.tags.map((entry) => <span key={entry}>#{entry}</span>)}</span>
            ) : null}
          </li>
        ))}
      </ul>
      {!shown.length && <p className={styles.empty}>No boards match{query ? ` “${query}”` : ""}{tag ? ` with #${tag}` : ""}.</p>}
    </Dialog>
  );
}
