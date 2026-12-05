// Frame navigator actions: reorder (sets presentation and export order), rename, and jump.

import { newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

/** Stores `ids` as the frame order, in one undoable step. */
export function setFrameOrder(api: ExcalidrawImperativeAPI, ids: string[]) {
  const position = new Map(ids.map((id, index) => [id, index]));
  api.updateScene({
    elements: api.getSceneElements().map((element) => (position.has(element.id)
      ? newElementWith(element, { customData: { ...element.customData, frameOrder: position.get(element.id) } }) : element)),
    captureUpdate: "IMMEDIATELY",
  });
}

export function renameFrame(api: ExcalidrawImperativeAPI, id: string, name: string) {
  api.updateScene({
    elements: api.getSceneElements().map((element) => (element.id === id ? newElementWith(element as ExcalidrawElement & { name: string | null }, { name }) : element)),
    captureUpdate: "IMMEDIATELY",
  });
}

export function goToFrame(api: ExcalidrawImperativeAPI, frame: ExcalidrawElement) {
  api.scrollToContent([frame], { fitToViewport: true, viewportZoomFactor: 0.9, animate: true, duration: 300 });
  api.updateScene({ appState: { selectedElementIds: { [frame.id]: true } } });
}
