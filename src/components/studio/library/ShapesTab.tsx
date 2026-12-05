"use client";

import { useMemo } from "react";
import { BookmarkPlus } from "@/icons";
import type { DragPayload } from "@/lib/canvas";
import { BUILT_IN_SHAPES, CLASSIC_SECTIONS, CORE_SHAPE_ITEMS, SHAPE_SECTIONS } from "@/lib/libraryCatalog";
import type { ShapeItem } from "@/lib/libraryCatalog";
import { Button } from "../ui";
import { Empty, Section, ShapeTile, matches } from "./parts";
import type { PreviewProps } from "./parts";
import styles from "../LibraryPanel.module.css";

const sectionId = (section: string) => `shapes-${section.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

/** Saved items, core shapes, and (when enabled) the classic shapes that match the search. */
export function useShapeMatches(needle: string, savedShapes: ShapeItem[], showClassic: boolean) {
  return useMemo(() => {
    const classic = showClassic ? BUILT_IN_SHAPES.filter((item) => item.section !== "Whiteboard templates") : [];
    const pool = [...savedShapes, ...CORE_SHAPE_ITEMS, ...classic];
    return pool.filter((item) => matches(needle, item.name, item.section, item.keywords));
  }, [needle, savedShapes, showClassic]);
}

export function ShapesTab({ needle, query, savedShapes, shapeMatches, showClassic, preview, onInsert, onSaveSelection, onManageLibrary, onRemoveSaved, onShowClassic }: {
  needle: string;
  query: string;
  savedShapes: ShapeItem[];
  shapeMatches: ShapeItem[];
  showClassic: boolean;
  preview: PreviewProps;
  onInsert: (payload: DragPayload) => void;
  onSaveSelection: () => void;
  onManageLibrary: () => void;
  onRemoveSaved: (id: string) => void;
  onShowClassic: (show: boolean) => void;
}) {
  const saved = shapeMatches.filter((item) => item.custom);
  const unfiled = saved.filter((item) => item.section === "Saved");
  const folders = [...new Set(saved.map((item) => item.section).filter((section) => section !== "Saved"))].sort((a, b) => a.localeCompare(b));
  const tile = (item: ShapeItem) => <ShapeTile key={item.id} item={item} {...preview} onInsert={onInsert} onRemoveSaved={onRemoveSaved} />;

  const savedSection = (
      <Section
        title="Saved"
        count={savedShapes.length}
        action={(
          <span className={styles.sectionActions}>
            <Button size="sm" variant="ghost" onClick={onSaveSelection}><BookmarkPlus size={14} />Save selection</Button>
            <Button size="sm" variant="ghost" onClick={onManageLibrary} title="Rename, organize, export, or import saved items">Manage</Button>
          </span>
        )}
      >
        {savedShapes.length === 0 && !needle && <Empty>Select shapes on the canvas and choose “Save selection” to reuse them on any board.</Empty>}
        {unfiled.length > 0 && <div className={styles.shapeGrid}>{unfiled.map(tile)}</div>}
        {folders.map((folder) => {
          const inFolder = saved.filter((item) => item.section === folder);
          return (
            <div key={folder} className={styles.folder}>
              <h4 className={styles.folderTitle}>{folder}<span>{inFolder.length}</span></h4>
              <div className={styles.shapeGrid}>{inFolder.map(tile)}</div>
            </div>
          );
        })}
      </Section>
  );

  return (
    <>
      {(savedShapes.length > 0 || needle) && saved.length > 0 && savedSection}
      {!needle && (
        <nav className={styles.jump} aria-label="Jump to a shape section">
          {SHAPE_SECTIONS.map((section) => (
            <button key={section} type="button" onClick={() => document.getElementById(sectionId(section))?.scrollIntoView({ behavior: "smooth", block: "start" })}>{section}</button>
          ))}
        </nav>
      )}

      {SHAPE_SECTIONS.map((section) => {
        const items = shapeMatches.filter((item) => !item.custom && !item.classic && item.section === section);
        if (!items.length) return null;
        return <Section key={section} id={sectionId(section)} title={section} count={items.length}><div className={styles.shapeGrid}>{items.map(tile)}</div></Section>;
      })}

      {showClassic && CLASSIC_SECTIONS.map((section) => {
        const items = shapeMatches.filter((item) => item.classic && item.section === section);
        if (!items.length) return null;
        return <Section key={`classic-${section}`} title={`Classic · ${section}`} count={items.length}><div className={styles.shapeGrid}>{items.map(tile)}</div></Section>;
      })}

      {needle && !shapeMatches.length && <Empty>No shapes match “{query}”.</Empty>}
      {/* With nothing saved yet, the Saved box sits below the catalog instead of above it. */}
      {!savedShapes.length && !needle && savedSection}
      <p className={styles.attribution}>
        {showClassic
          ? <>Classic shapes are the earlier drawings. <button type="button" className={styles.inlineLink} onClick={() => onShowClassic(false)}>Hide them</button></>
          : <>Looking for the earlier shape drawings? <button type="button" className={styles.inlineLink} onClick={() => onShowClassic(true)}>Show classic shapes</button></>}
      </p>
    </>
  );
}
