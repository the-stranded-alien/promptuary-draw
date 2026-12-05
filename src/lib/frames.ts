// Frames on the board, in reading order, for presentation and multi-frame export.

import type { ExcalidrawElement, ExcalidrawFrameLikeElement } from "@excalidraw/excalidraw/element/types";

export const isFrame = (element: ExcalidrawElement): element is ExcalidrawFrameLikeElement =>
  (element.type === "frame" || element.type === "magicframe") && !element.isDeleted;

const frameOrder = (frame: ExcalidrawElement) => {
  const value = (frame.customData as { frameOrder?: unknown } | undefined)?.frameOrder;
  return typeof value === "number" ? value : null;
};

/**
 * Frames in presentation order: an order set in the frame navigator first, then the rest
 * top-to-bottom in rows and left-to-right, the way people read a storyboard.
 */
export function orderedFrames(elements: readonly ExcalidrawElement[]): ExcalidrawFrameLikeElement[] {
  const all = elements.filter(isFrame);
  const ordered = all.filter((frame) => frameOrder(frame) !== null).sort((a, b) => frameOrder(a)! - frameOrder(b)!);
  return [...ordered, ...readingOrder(all.filter((frame) => frameOrder(frame) === null))];
}

function readingOrder(frames: ExcalidrawFrameLikeElement[]): ExcalidrawFrameLikeElement[] {
  if (!frames.length) return [];
  const tolerance = Math.min(...frames.map((frame) => frame.height)) / 2;
  const byTop = [...frames].sort((a, b) => a.y - b.y);
  const rows: ExcalidrawFrameLikeElement[][] = [];
  for (const frame of byTop) {
    const row = rows.find((candidate) => Math.abs(candidate[0].y - frame.y) <= tolerance);
    if (row) row.push(frame);
    else rows.push([frame]);
  }
  return rows.flatMap((row) => row.sort((a, b) => a.x - b.x));
}

export const frameTitle = (frame: ExcalidrawFrameLikeElement, index: number) => frame.name?.trim() || `Frame ${index + 1}`;
