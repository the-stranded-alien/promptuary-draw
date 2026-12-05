// Collects element skeletons and remembers node boxes, so connectors can be bound to them.
// Used by the diagram starters, planning boards, and platform templates.

import { INK } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";

export type Box = { id: string; x: number; y: number; w: number; h: number };

/** Collects elements and remembers node boxes so connectors can be bound to them. */
export class Sketch {
  items: Skeleton[] = [];
  private boxes = new Map<string, Box>();
  private count = 0;

  node(id: string, element: Skeleton, ...extra: Skeleton[]) {
    const box: Box = { id, x: element.x as number, y: element.y as number, w: element.width as number, h: element.height as number };
    this.boxes.set(id, box);
    this.items.push({ ...element, id }, ...extra);
    return this;
  }

  add(...elements: Skeleton[]) { this.items.push(...elements); return this; }

  /** A bound arrow between two nodes, leaving from the facing sides. */
  link(from: string, to: string, options: { label?: string; dashed?: boolean; end?: string | null; start?: string | null; side?: "h" | "v"; meaning?: string } = {}) {
    const a = this.boxes.get(from)!;
    const b = this.boxes.get(to)!;
    const dx = b.x + b.w / 2 - (a.x + a.w / 2);
    const dy = b.y + b.h / 2 - (a.y + a.h / 2);
    const vertical = options.side ? options.side === "v" : Math.abs(dy) > Math.abs(dx);
    const [x1, y1, x2, y2] = vertical
      ? [a.x + a.w / 2, dy > 0 ? a.y + a.h : a.y, b.x + b.w / 2, dy > 0 ? b.y : b.y + b.h]
      : [dx > 0 ? a.x + a.w : a.x, a.y + a.h / 2, dx > 0 ? b.x : b.x + b.w, b.y + b.h / 2];
    this.items.push({
      type: "arrow", id: `link-${(this.count += 1)}`, x: x1, y: y1, width: Math.abs(x2 - x1), height: Math.abs(y2 - y1),
      points: [[0, 0], [x2 - x1, y2 - y1]], strokeColor: INK, strokeWidth: 2, strokeStyle: options.dashed ? "dashed" : "solid",
      startArrowhead: options.start ?? null, endArrowhead: options.end === undefined ? "arrow" : options.end, roundness: null,
      start: { id: from }, end: { id: to },
      ...(options.label ? { label: { text: options.label, fontSize: 14 } } : {}),
      // A connector meaning (see stylePresets) names the line in legends and drives flow animation.
      ...(options.meaning ? { customData: { meaning: options.meaning } } : {}),
    });
    return this;
  }

  /** A frame around the given node ids plus anything else listed, sized to fit with padding. */
  frame(id: string, name: string, x: number, y: number, width: number, height: number, children: string[]) {
    this.items.push({ type: "frame", id, name, x, y, width, height, children });
    return this;
  }

  ids(prefix: string) { return this.items.map((item) => item.id as string).filter((id) => id?.startsWith(prefix)); }
}

