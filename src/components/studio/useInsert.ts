"use client";

import { useCallback } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { BOUNDARIES, LAYOUTS, insertBoundary, insertCloudIcon, insertDiagram, insertIconImage, insertLayout, insertLibraryElements, insertTemplate } from "@/lib/canvas";
import { DIAGRAM_STARTERS_BY_ID } from "@/lib/diagramStarters";
import { findPackIcon } from "@/lib/iconPacks";
import type { DragPayload, InsertStyle, ScenePoint } from "@/lib/canvas";
import { CLOUD_ICONS_BY_ID } from "@/lib/cloudIcons";
import { ALL_BUILT_IN_SHAPES } from "@/lib/libraryCatalog";
import type { ShapeItem } from "@/lib/libraryCatalog";
import { STARTER_TEMPLATES } from "@/lib/starterTemplates";
import type { Notify } from "./Toasts";
import { itemKey } from "./useIconPrefs";

type Options = {
  apiRef: React.RefObject<ExcalidrawImperativeAPI | null>;
  insertStyle: InsertStyle;
  savedShapes: ShapeItem[];
  /** Called with the item key of everything added, for recents and ranking. */
  onIconUsed: (key: string) => void;
  onInserted: () => void;
  notify: Notify;
  /** Tells screen reader users what was added; no visible toast. */
  announce: (message: string) => void;
};

/** Adds any library payload (icon, boundary, layout, template, shape) to the canvas. */
export function useInsert({ apiRef, insertStyle, savedShapes, onIconUsed, onInserted, notify, announce }: Options) {
  return useCallback(async (payload: DragPayload, at?: ScenePoint) => {
    const editor = apiRef.current;
    if (!editor) return;
    let name = "";
    try {
      if (payload.kind === "icon") {
        const icon = CLOUD_ICONS_BY_ID.get(payload.id);
        if (!icon) return;
        await insertCloudIcon(editor, icon, insertStyle, at);
        name = icon.name;
      } else if (payload.kind === "boundary") {
        const preset = BOUNDARIES.find((entry) => entry.id === payload.id);
        if (preset) { insertBoundary(editor, preset, insertStyle, at); name = preset.name; }
      } else if (payload.kind === "layout") {
        const layout = LAYOUTS.find((entry) => entry.id === payload.id);
        if (layout) { insertLayout(editor, layout, insertStyle, at); name = layout.name; }
      } else if (payload.kind === "pack-icon") {
        const icon = await findPackIcon(payload.id);
        // Placeholders carry no logo, so they always get their name.
        if (icon) { await insertIconImage(editor, icon, { packIcon: icon.id }, insertStyle, at, icon.placeholder); name = icon.name; }
      } else if (payload.kind === "diagram") {
        const starter = DIAGRAM_STARTERS_BY_ID.get(payload.id);
        if (starter) { await insertDiagram(editor, starter.build(), insertStyle, at); name = starter.name; }
      } else if (payload.kind === "template") {
        const template = STARTER_TEMPLATES.find((entry) => entry.id === payload.id);
        if (template) { await insertTemplate(editor, template.shapes, insertStyle, at); name = template.name; }
      } else {
        const item = [...savedShapes, ...ALL_BUILT_IN_SHAPES].find((entry) => entry.id === payload.id);
        if (item) { insertLibraryElements(editor, item.elements, insertStyle, at); name = item.name; }
      }
      if (name) { announce(`Added ${name} to the board.`); onIconUsed(itemKey(payload)); }
      onInserted();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Couldn't add this item.", { tone: "error" });
    }
  }, [announce, apiRef, insertStyle, notify, onIconUsed, onInserted, savedShapes]);
}
