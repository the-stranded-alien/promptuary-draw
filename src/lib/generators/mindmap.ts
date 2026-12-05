// Mind maps from an indented outline (spaces, tabs, "-", "*", or numbered items).
// The first line is the center. "Balanced" puts half the branches on each side.

import { FILL, INK } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { empty, sourceLines, textWidth } from "./common";
import type { Generated } from "./common";

export type OutlineNode = { text: string; children: OutlineNode[] };

export function parseOutline(source: string): OutlineNode | null {
  const lines = sourceLines(source).map((line) => {
    const indent = /^[\t ]*/.exec(line)![0].replace(/\t/g, "    ").length;
    return { indent, text: line.trim().replace(/^([-*+•]|\d+[.)])\s+/, "") };
  }).filter((line) => line.text);
  if (!lines.length) return null;
  const root: OutlineNode = { text: lines[0].text, children: [] };
  const stack: { indent: number; node: OutlineNode }[] = [{ indent: -1, node: root }];
  for (const line of lines.slice(1)) {
    while (stack.length > 1 && stack[stack.length - 1].indent >= line.indent) stack.pop();
    const node = { text: line.text, children: [] };
    stack[stack.length - 1].node.children.push(node);
    stack.push({ indent: line.indent, node });
  }
  return root;
}

const PALETTE = [FILL.blue, FILL.green, FILL.amber, FILL.violet, FILL.pink, FILL.teal, FILL.red, FILL.indigo];
const STROKES = ["#1971c2", "#2f9e44", "#e8590c", "#7048e8", "#c2255c", "#0c8599", "#e03131", "#3b5bdb"];

export function mindMap(source: string, layout: "balanced" | "right" = "balanced"): Generated {
  const root = parseOutline(source);
  if (!root) return empty("Write an outline: the first line is the center, indented lines are branches.");
  const items: Skeleton[] = [];
  const rowH = 54;
  const leaves = (node: OutlineNode): number => (node.children.length ? node.children.reduce((sum, child) => sum + leaves(child), 0) : 1);
  const sizeOf = (node: OutlineNode, depth: number) => ({ w: Math.max(depth === 1 ? 130 : 100, textWidth(node.text, depth === 1 ? 16 : 14) + 32), h: depth === 1 ? 48 : 38 });
  let count = 0;
  const rootSize = { w: Math.max(160, textWidth(root.text, 20) + 48), h: 70 };
  items.push({ type: "ellipse", id: "root", x: -rootSize.w / 2, y: -rootSize.h / 2, width: rootSize.w, height: rootSize.h, strokeColor: INK, backgroundColor: FILL.yellow, fillStyle: "solid", strokeWidth: 2,
    label: { text: root.text, fontSize: 20 } });

  const place = (node: OutlineNode, parentId: string, parentEdge: number, depth: number, side: 1 | -1, top: number, branch: number) => {
    const span = leaves(node) * rowH;
    const { w, h } = sizeOf(node, depth);
    const cy = top + span / 2;
    const x = side > 0 ? parentEdge + 70 : parentEdge - 70 - w;
    const id = `m${(count += 1)}`;
    const stroke = STROKES[branch % STROKES.length];
    items.push({
      type: "rectangle", id, x, y: cy - h / 2, width: w, height: h, strokeColor: stroke, backgroundColor: depth === 1 ? PALETTE[branch % PALETTE.length] : "#ffffff", fillStyle: "solid",
      strokeWidth: depth === 1 ? 2 : 1, roundness: { type: 3 }, label: { text: node.text, fontSize: depth === 1 ? 16 : 14 },
    });
    items.push({
      type: "arrow", x: parentEdge, y: 0, width: 0, height: 0, points: [[0, 0], [0, 0]], strokeColor: stroke, strokeWidth: depth === 1 ? 2 : 1.5, roundness: { type: 2 },
      startArrowhead: null, endArrowhead: null, start: { id: parentId }, end: { id }, _link: { parentId, x: side > 0 ? x : x + w, y: cy },
    });
    let cursor = top;
    for (const child of node.children) {
      place(child, id, side > 0 ? x + w : x, depth + 1, side, cursor, branch);
      cursor += leaves(child) * rowH;
    }
  };

  const branches = root.children;
  const split = layout === "balanced" ? Math.ceil(branches.length / 2) : branches.length;
  const sides: [OutlineNode[], 1 | -1][] = [[branches.slice(0, split), 1], [branches.slice(split), -1]];
  for (const [list, side] of sides) {
    const total = list.reduce((sum, child) => sum + leaves(child), 0) * rowH;
    let cursor = -total / 2;
    for (const child of list) {
      place(child, "root", side > 0 ? rootSize.w / 2 : -rootSize.w / 2, 1, side, cursor, branches.indexOf(child));
      cursor += leaves(child) * rowH;
    }
  }
  // Point each connector from its parent's edge to the child's near edge.
  const byId = new Map(items.filter((item) => item.id).map((item) => [item.id as string, item]));
  for (const item of items) {
    const link = item._link as { parentId: string; x: number; y: number } | undefined;
    if (!link) continue;
    const parent = byId.get(link.parentId)!;
    const py = (parent.y as number) + (parent.height as number) / 2;
    item.y = py;
    item.points = [[0, 0], [link.x - (item.x as number), link.y - py]];
    item.width = Math.abs(link.x - (item.x as number));
    item.height = Math.abs(link.y - py);
    delete item._link;
  }
  return { items, summary: `${count + 1} topics, ${branches.length} branch${branches.length === 1 ? "" : "es"}.`, warnings: [] };
}
