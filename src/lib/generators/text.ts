// Text to diagram. One connection chain per line:
//
//   direction: right            (or down)
//   User -> [ALB] -> [ECS: api] -> (RDS)
//   api --> Queue: async        dashed, with a label
//   api <-> Peer                two-way
//
// [x] box, (x) rounded, {x} decision, ((x)) circle. "Type: label" inside brackets shows
// the Type's icon with the label; a plain name gets an icon when it names a service.

import { FILL, INK } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { empty, groupId, sourceLines, splitOutside, textWidth } from "./common";
import type { Generated, IconLookup } from "./common";

type Shape = "box" | "round" | "decision" | "circle";
type Node = { key: string; label: string; hint: string; shape: Shape; order: number };
type Edge = { from: string; to: string; label?: string; dashed: boolean; both: boolean };

const ARROW = /\s*(<->|<-->|-->|->)\s*/;

function parseNode(token: string, order: number): Node | null {
  let value = token.trim();
  if (!value) return null;
  let shape: Shape = "box";
  const wrapped = [["((", "))", "circle"], ["[", "]", "box"], ["(", ")", "round"], ["{", "}", "decision"]] as const;
  for (const [open, close, kind] of wrapped) {
    if (value.startsWith(open) && value.endsWith(close)) { value = value.slice(open.length, -close.length).trim(); shape = kind; break; }
  }
  const typed = /^([^:]+):\s*(.+)$/.exec(value);
  const label = (typed ? typed[2] : value).replace(/^["']|["']$/g, "").trim();
  const hint = (typed ? typed[1] : value).trim();
  return label ? { key: label.toLowerCase(), label, hint, shape, order } : null;
}

export function parseTextDiagram(source: string) {
  const nodes = new Map<string, Node>();
  const edges: Edge[] = [];
  let direction: "right" | "down" = "right";
  const warnings: string[] = [];
  const remember = (node: Node | null) => {
    if (!node) return null;
    const existing = nodes.get(node.key);
    // A later, more specific mention (brackets or a type) refines an earlier plain one.
    if (existing) {
      if (node.shape !== "box" || node.hint !== node.label) nodes.set(node.key, { ...existing, shape: node.shape, hint: node.hint });
      return existing.key;
    }
    nodes.set(node.key, node);
    return node.key;
  };
  for (const raw of sourceLines(source)) {
    const line = raw.trim();
    const setting = /^direction\s*:?\s*(right|down|lr|td|tb)$/i.exec(line);
    if (setting) { direction = /right|lr/i.test(setting[1]) ? "right" : "down"; continue; }
    const parts = line.split(ARROW);
    if (parts.length === 1) { remember(parseNode(line, nodes.size)); continue; }
    // The edge label is ": text" after the last node, outside brackets.
    const tail = splitOutside(parts[parts.length - 1], ":");
    let label: string | undefined;
    if (tail.length > 1) {
      parts[parts.length - 1] = tail[0];
      label = tail.slice(1).join(":").trim() || undefined;
    }
    let previous: string | null = null;
    for (let index = 0; index < parts.length; index += 2) {
      const key = remember(parseNode(parts[index], nodes.size));
      if (!key) { warnings.push(`Skipped an empty name in “${line}”.`); previous = null; continue; }
      if (previous && index >= 2) {
        const arrow = parts[index - 1];
        const last = index === parts.length - 1;
        edges.push({ from: previous, to: key, dashed: arrow.includes("--"), both: arrow.startsWith("<"), ...(last && label ? { label } : {}) });
      }
      previous = key;
    }
  }
  return { nodes: [...nodes.values()], edges, direction, warnings };
}

/** Longest-path ranks, ignoring edges that close a cycle. */
export function rankNodes(keys: string[], edges: { from: string; to: string }[]) {
  const out = new Map(keys.map((key) => [key, [] as string[]]));
  for (const edge of edges) out.get(edge.from)?.push(edge.to);
  const state = new Map<string, number>();
  const forward: { from: string; to: string }[] = [];
  const visit = (key: string) => {
    state.set(key, 1);
    for (const next of out.get(key) ?? []) {
      if (state.get(next) === 1) continue; // back edge
      forward.push({ from: key, to: next });
      if (!state.get(next)) visit(next);
    }
    state.set(key, 2);
  };
  for (const key of keys) if (!state.get(key)) visit(key);
  const rank = new Map(keys.map((key) => [key, 0]));
  for (let pass = 0; pass < keys.length; pass += 1) {
    let changed = false;
    for (const { from, to } of forward) {
      if (rank.get(to)! < rank.get(from)! + 1) { rank.set(to, rank.get(from)! + 1); changed = true; }
    }
    if (!changed) break;
  }
  return rank;
}

export function textToDiagram(source: string, iconFor: IconLookup = () => null): Generated {
  const { nodes, edges, direction, warnings } = parseTextDiagram(source);
  if (!nodes.length) return empty("Type a chain such as “User -> API -> Database”.");
  const rank = rankNodes(nodes.map((node) => node.key), edges);
  const icons = new Map(nodes.map((node) => [node.key, node.shape === "box" || node.shape === "round" ? iconFor(node.hint) ?? (node.hint !== node.label ? iconFor(node.label) : null) : null]));
  const size = (node: Node) => {
    if (icons.get(node.key)) return { w: Math.max(120, textWidth(node.label, 14) + 24), h: 108 };
    const w = Math.max(node.shape === "decision" ? 170 : 150, textWidth(node.label, 16) + (node.shape === "decision" ? 80 : 40));
    return { w, h: node.shape === "decision" ? 100 : node.shape === "circle" ? Math.max(90, w * 0.6) : 70 };
  };
  const ranks: Node[][] = [];
  for (const node of nodes) (ranks[rank.get(node.key)!] ??= []).push(node);
  const along = direction === "right" ? (node: Node) => size(node).w : (node: Node) => size(node).h;
  const across = direction === "right" ? (node: Node) => size(node).h : (node: Node) => size(node).w;
  const gapAlong = 110;
  const gapAcross = 56;
  const spans = ranks.map((list) => list.reduce((sum, node) => sum + across(node), 0) + gapAcross * (list.length - 1));
  const widest = Math.max(...spans);
  const positions = new Map<string, { x: number; y: number; w: number; h: number }>();
  let offset = 0;
  ranks.forEach((list, index) => {
    const depth = Math.max(...list.map(along));
    let cursor = (widest - spans[index]) / 2;
    for (const node of list) {
      const { w, h } = size(node);
      const pos = direction === "right" ? { x: offset + (depth - w) / 2, y: cursor } : { x: cursor, y: offset + (depth - h) / 2 };
      positions.set(node.key, { ...pos, w, h });
      cursor += across(node) + gapAcross;
    }
    offset += depth + gapAlong;
  });

  const ids = new Map(nodes.map((node, index) => [node.key, `n${index}`]));
  const items: Skeleton[] = [];
  for (const node of nodes) {
    const { x, y, w, h } = positions.get(node.key)!;
    const id = ids.get(node.key)!;
    const icon = icons.get(node.key);
    if (icon) {
      const group = groupId();
      items.push(
        { type: "rectangle", id, x, y, width: w, height: h, strokeColor: "transparent", backgroundColor: "transparent", fillStyle: "solid", strokeWidth: 1, roundness: null, groupIds: [group],
          label: { text: node.label, fontSize: 14, verticalAlign: "bottom", strokeColor: INK } },
        { type: "image", x: x + w / 2 - 28, y: y + 6, width: 56, height: 56, iconSrc: icon.src, customData: icon.tag, groupIds: [group] },
      );
      continue;
    }
    const fill = node.shape === "decision" ? FILL.amber : node.shape === "circle" ? FILL.green : FILL.blue;
    const type = node.shape === "decision" ? "diamond" : node.shape === "circle" ? "ellipse" : "rectangle";
    items.push({
      type, id, x, y, width: w, height: h, strokeColor: INK, backgroundColor: fill, fillStyle: "solid", strokeWidth: 2,
      roundness: type === "ellipse" ? null : node.shape === "round" ? { type: 3 } : type === "diamond" ? { type: 2 } : null, label: { text: node.label, fontSize: 16 },
    });
  }
  edges.forEach((edge, index) => {
    const a = positions.get(edge.from)!;
    const b = positions.get(edge.to)!;
    const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
    const cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const horizontal = Math.abs(cb.x - ca.x) >= Math.abs(cb.y - ca.y);
    const start = horizontal ? { x: cb.x > ca.x ? a.x + a.w : a.x, y: ca.y } : { x: ca.x, y: cb.y > ca.y ? a.y + a.h : a.y };
    const end = horizontal ? { x: cb.x > ca.x ? b.x : b.x + b.w, y: cb.y } : { x: cb.x, y: cb.y > ca.y ? b.y : b.y + b.h };
    items.push({
      type: "arrow", id: `e${index}`, x: start.x, y: start.y, width: Math.abs(end.x - start.x), height: Math.abs(end.y - start.y),
      points: [[0, 0], [end.x - start.x, end.y - start.y]], strokeColor: INK, strokeWidth: 2, strokeStyle: edge.dashed ? "dashed" : "solid",
      startArrowhead: edge.both ? "arrow" : null, endArrowhead: "arrow", roundness: null,
      start: { id: ids.get(edge.from) }, end: { id: ids.get(edge.to) },
      ...(edge.label ? { label: { text: edge.label, fontSize: 14 } } : {}),
    });
  });
  const iconCount = [...icons.values()].filter(Boolean).length;
  return {
    items,
    summary: `${nodes.length} node${nodes.length === 1 ? "" : "s"}, ${edges.length} connection${edges.length === 1 ? "" : "s"}${iconCount ? `, ${iconCount} with icons` : ""}.`,
    warnings,
  };
}
