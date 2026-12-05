"use client";

import { useCallback, useRef, useState } from "react";
import { newElementWith } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

/** What the selection is, so the Styles tab can lead with what applies. */
export type SelectionKind = "none" | "shape" | "connector" | "text";
export type ViewState = { grid: boolean; snap: boolean; background: string; hasSelection: boolean; selectionKind: SelectionKind };
export type ViewChange = Partial<Pick<ViewState, "grid" | "snap" | "background">>;
export type ZoomMode = "fit" | "selection" | "reset";

/** View state mirrored from the editor (grid, snap, background, selection) and the actions that change it. */
export function useCanvasView(apiRef: React.RefObject<ExcalidrawImperativeAPI | null>, notify: (message: string) => void) {
  const [view, setView] = useState<ViewState>({ grid: false, snap: false, background: "#ffffff", hasSelection: false, selectionKind: "none" });
  const lastSelection = useRef<{ key: string; kind: SelectionKind }>({ key: "", kind: "none" });

  const trackAppState = useCallback((appState: AppState) => {
    const ids = Object.keys(appState.selectedElementIds).filter((id) => appState.selectedElementIds[id]);
    const hasSelection = ids.length > 0;
    // Work out the kind only when the selection changes; onChange fires on every pointer move.
    const key = ids.join(",");
    if (key !== lastSelection.current.key) {
      const chosen = new Set(ids);
      const types = (apiRef.current?.getSceneElements() ?? []).filter((element) => chosen.has(element.id)).map((element) => element.type);
      const kind: SelectionKind = !types.length ? "none" : types.every((type) => type === "arrow" || type === "line") ? "connector" : types.every((type) => type === "text") ? "text" : "shape";
      lastSelection.current = { key, kind };
    }
    const selectionKind = lastSelection.current.kind;
    setView((current) => (
      current.grid === appState.gridModeEnabled && current.snap === appState.objectsSnapModeEnabled
      && current.background === appState.viewBackgroundColor && current.hasSelection === hasSelection && current.selectionKind === selectionKind
        ? current
        : { grid: appState.gridModeEnabled, snap: appState.objectsSnapModeEnabled, background: appState.viewBackgroundColor, hasSelection, selectionKind }
    ));
  }, [apiRef]);

  const changeView = useCallback((change: ViewChange) => {
    const editor = apiRef.current;
    if (!editor) return;
    const current = editor.getAppState();
    editor.updateScene({
      appState: {
        gridModeEnabled: change.grid ?? current.gridModeEnabled,
        objectsSnapModeEnabled: change.snap ?? current.objectsSnapModeEnabled,
        viewBackgroundColor: change.background ?? current.viewBackgroundColor,
      },
    });
  }, [apiRef]);

  const zoom = useCallback((mode: ZoomMode) => {
    const editor = apiRef.current;
    if (!editor) return;
    if (mode === "reset") {
      editor.updateScene({ appState: { zoom: { value: 1 as AppState["zoom"]["value"] } } });
      return;
    }
    const elements = editor.getSceneElements();
    const selectedIds = editor.getAppState().selectedElementIds;
    const target = mode === "selection" ? elements.filter((element) => selectedIds[element.id]) : elements;
    if (target.length) editor.scrollToContent(target, { fitToContent: true, animate: true });
  }, [apiRef]);

  const clearBoard = useCallback(() => {
    const editor = apiRef.current;
    if (!editor) return;
    editor.updateScene({
      elements: editor.getSceneElements().map((element) => newElementWith(element, { isDeleted: true })),
      captureUpdate: "IMMEDIATELY",
    });
    notify("Board cleared. Undo restores it.");
  }, [apiRef, notify]);

  return { view, trackAppState, changeView, zoom, clearBoard };
}
