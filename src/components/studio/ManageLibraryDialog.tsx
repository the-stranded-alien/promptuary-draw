"use client";

// Rename, file into folders, reorder, export, and import saved library items.

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, GripVertical, Library, Trash2, Upload } from "@/icons";
import type { ShapeItem } from "@/lib/libraryCatalog";
import { LEGACY_LIBRARY_EXTENSION, LIBRARY_EXTENSION } from "@/lib/libraryFile";
import type { InsertStyle } from "@/lib/canvas";
import type { ThemeBase } from "@/lib/preferences";
import ItemPreview from "./ItemPreview";
import type { SavedLibraryController } from "./useSavedLibrary";
import { Button, Dialog, IconButton } from "./ui";
import styles from "./ManageLibraryDialog.module.css";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  library: SavedLibraryController;
  insertStyle: InsertStyle;
  base: ThemeBase;
};

export function ManageLibraryDialog({ open, onOpenChange, library, insertStyle, base }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const items = library.savedShapes;

  const drop = () => {
    if (dragging !== null && dropIndex !== null) {
      const from = items.findIndex((item) => item.id === dragging);
      library.moveSaved(dragging, dropIndex > from ? dropIndex - 1 : dropIndex);
    }
    setDragging(null);
    setDropIndex(null);
  };

  return (
    <Dialog icon={<Library size={16} />}
      open={open}
      onOpenChange={onOpenChange}
      title="Manage library"
      description="Name, organize, and reorder the shapes you've saved. Changes apply right away."
      width={640}
      footer={(
        <>
          <input ref={fileInput} type="file" hidden accept={`${LIBRARY_EXTENSION},${LEGACY_LIBRARY_EXTENSION},.excalidrawlib,.json,application/json`} onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void library.importLibrary(file);
            event.currentTarget.value = "";
          }} />
          <Button variant="ghost" onClick={() => fileInput.current?.click()}><Upload size={14} />Import library…</Button>
          <Button variant="ghost" disabled={!items.length} onClick={library.exportLibrary}><Download size={14} />Export library</Button>
          <span className={styles.spacer} />
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </>
      )}
    >
      {!items.length ? (
        <p className={styles.empty}>Nothing saved yet. Select shapes on the canvas and choose “Save selection” in the Shapes tab, or import a library file.</p>
      ) : (
        <>
          <datalist id="library-folders">{library.folders.map((folder) => <option key={folder} value={folder} />)}</datalist>
          <ol className={styles.list} onDragOver={(event) => event.preventDefault()} onDrop={drop}>
            {items.map((item, index) => (
              <Row
                key={item.id}
                item={item}
                index={index}
                count={items.length}
                library={library}
                insertStyle={insertStyle}
                base={base}
                dragging={dragging === item.id}
                dropBefore={dropIndex === index && dragging !== null}
                dropAfter={dropIndex === items.length && index === items.length - 1 && dragging !== null}
                onDragStart={() => setDragging(item.id)}
                onDragOver={(after) => setDropIndex(after ? index + 1 : index)}
                onDragEnd={() => { setDragging(null); setDropIndex(null); }}
              />
            ))}
          </ol>
        </>
      )}
    </Dialog>
  );
}

function Row({ item, index, count, library, insertStyle, base, dragging, dropBefore, dropAfter, onDragStart, onDragOver, onDragEnd }: {
  item: ShapeItem; index: number; count: number; library: SavedLibraryController; insertStyle: InsertStyle; base: ThemeBase;
  dragging: boolean; dropBefore: boolean; dropAfter: boolean;
  onDragStart: () => void; onDragOver: (after: boolean) => void; onDragEnd: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [folder, setFolder] = useState(item.section === "Saved" ? "" : item.section);
  return (
    <li
      className={styles.row}
      data-dragging={dragging || undefined}
      data-drop-before={dropBefore || undefined}
      data-drop-after={dropAfter || undefined}
      draggable
      onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", item.id); onDragStart(); }}
      onDragOver={(event) => {
        event.preventDefault();
        const box = event.currentTarget.getBoundingClientRect();
        onDragOver(event.clientY > box.top + box.height / 2);
      }}
      onDragEnd={onDragEnd}
    >
      <span className={styles.grip} aria-hidden><GripVertical size={14} /></span>
      <span className={styles.preview}>
        <ItemPreview id={`manage-${item.id}-${item.elements.length}`} build={() => item.elements} style={insertStyle} theme={base} />
      </span>
      <input
        className={styles.input}
        value={name}
        aria-label={`Name for item ${index + 1}`}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => name !== item.name && library.renameSaved(item.id, name)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
      />
      <input
        className={styles.input}
        value={folder}
        list="library-folders"
        placeholder="No folder"
        aria-label={`Folder for ${item.name}`}
        onChange={(event) => setFolder(event.target.value)}
        onBlur={() => library.setFolder(item.id, folder)}
        onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
      />
      <span className={styles.actions}>
        <IconButton label={`Move ${item.name} up`} disabled={index === 0} onClick={() => library.moveSaved(item.id, index - 1)}><ArrowUp size={14} /></IconButton>
        <IconButton label={`Move ${item.name} down`} disabled={index === count - 1} onClick={() => library.moveSaved(item.id, index + 1)}><ArrowDown size={14} /></IconButton>
        <IconButton label={`Remove ${item.name}`} onClick={() => library.removeSaved(item.id)}><Trash2 size={14} /></IconButton>
      </span>
    </li>
  );
}
