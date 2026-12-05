// Sequence diagrams:
//
//   participant User            optional; order of first mention otherwise
//   User -> API: POST /orders   call (solid)
//   API --> User: 201 Created   reply (dashed); ends the caller's activation
//   note over API: validates    note (also "note left of" / "note right of")

import { FILL, INK, MUTED } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { empty, sourceLines, textWidth } from "./common";
import type { Generated } from "./common";

type Step =
  | { kind: "message"; from: string; to: string; text: string; reply: boolean }
  | { kind: "note"; over: string; text: string };

export function parseSequence(source: string) {
  const participants: string[] = [];
  const steps: Step[] = [];
  const warnings: string[] = [];
  const add = (name: string) => { if (!participants.includes(name)) participants.push(name); return name; };
  for (const raw of sourceLines(source)) {
    const line = raw.trim();
    const participant = /^(?:participant|actor)\s+(.+)$/i.exec(line);
    if (participant) { add(participant[1].trim().replace(/^["']|["']$/g, "")); continue; }
    const note = /^note\s+(?:over|left of|right of)\s+([^:]+):\s*(.+)$/i.exec(line);
    if (note) { steps.push({ kind: "note", over: add(note[1].trim()), text: note[2].trim() }); continue; }
    const message = /^(.+?)\s*(-->>|->>|-->|->)\s*(.+?)\s*(?::\s*(.*))?$/.exec(line);
    if (message) {
      steps.push({ kind: "message", from: add(message[1].trim()), to: add(message[3].trim()), text: (message[4] ?? "").trim(), reply: message[2].startsWith("--") });
      continue;
    }
    warnings.push(`Didn't understand “${line}”.`);
  }
  return { participants, steps, warnings };
}

export function sequenceDiagram(source: string): Generated {
  const { participants, steps, warnings } = parseSequence(source);
  if (participants.length < 1 || !steps.length) return empty("Add messages such as “User -> API: request”.");
  const widths = participants.map((name) => Math.max(130, textWidth(name, 16) + 32));
  const gap = Math.max(200, ...steps.map((step) => (step.kind === "message" ? textWidth(step.text, 14) + 60 : 0)));
  const centers: number[] = [];
  participants.forEach((_, index) => { centers.push(index === 0 ? widths[0] / 2 : centers[index - 1] + gap); });
  const column = new Map(participants.map((name, index) => [name, index]));
  const top = 60;
  const row = 58;
  const items: Skeleton[] = [];
  const bars: { index: number; from: number; to: number; level: number }[] = [];
  const open = new Map<number, { y: number; level: number }[]>();
  let y = top + 40;
  const after: Skeleton[] = [];

  for (const step of steps) {
    if (step.kind === "note") {
      const cx = centers[column.get(step.over)!];
      const w = Math.max(140, textWidth(step.text, 14) + 28);
      after.push({ type: "rectangle", x: cx - w / 2, y: y - 18, width: w, height: 40, strokeColor: "#f08c00", backgroundColor: FILL.yellow, fillStyle: "solid", strokeWidth: 1, roundness: null,
        label: { text: step.text, fontSize: 14 } });
      y += row;
      continue;
    }
    const a = column.get(step.from)!;
    const b = column.get(step.to)!;
    if (!step.reply && a !== b) {
      const stack = open.get(b) ?? [];
      stack.push({ y, level: stack.length });
      open.set(b, stack);
    }
    if (step.reply) {
      const stack = open.get(a);
      const started = stack?.pop();
      if (started) bars.push({ index: a, from: started.y, to: y, level: started.level });
    }
    const level = (index: number) => Math.max(0, (open.get(index)?.length ?? 0) - (index === b && !step.reply && a !== b ? 1 : 0));
    const offset = (index: number, toward: number) => (open.get(index)?.length || bars.some((bar) => bar.index === index && bar.to === y) ? 6 + level(index) * 6 : 0) * Math.sign(toward - centers[index] || 1);
    if (a === b) {
      const x = centers[a] + 6;
      after.push({ type: "arrow", x, y: y - 10, width: 50, height: 24, points: [[0, 0], [50, 0], [50, 24], [0, 24]], strokeColor: INK, strokeWidth: 2,
        strokeStyle: step.reply ? "dashed" : "solid", startArrowhead: null, endArrowhead: "arrow", roundness: null });
      if (step.text) after.push({ type: "text", x: x + 58, y: y - 4, text: step.text, fontSize: 14, strokeColor: INK });
      y += row + 10;
      continue;
    }
    const x1 = centers[a] + offset(a, centers[b]);
    const x2 = centers[b] - (6 * Math.sign(centers[b] - centers[a]));
    after.push({
      type: "arrow", x: x1, y, width: Math.abs(x2 - x1), height: 0, points: [[0, 0], [x2 - x1, 0]], strokeColor: INK, strokeWidth: 2,
      strokeStyle: step.reply ? "dashed" : "solid", startArrowhead: null, endArrowhead: step.reply ? "arrow" : "triangle", roundness: null,
    });
    if (step.text) {
      const w = textWidth(step.text, 14);
      after.push({ type: "text", x: (x1 + x2) / 2 - w / 2, y: y - 22, text: step.text, fontSize: 14, strokeColor: INK, textAlign: "center" });
    }
    y += row;
  }
  for (const [index, stack] of open) for (const started of stack) bars.push({ index, from: started.y, to: y - row / 2, level: started.level });
  const bottom = y + 10;

  participants.forEach((name, index) => {
    const cx = centers[index];
    const w = widths[index];
    items.push({ type: "rectangle", x: cx - w / 2, y: 0, width: w, height: 48, strokeColor: INK, backgroundColor: FILL.blue, fillStyle: "solid", strokeWidth: 2, roundness: { type: 3 },
      label: { text: name, fontSize: 16 } });
    items.push({ type: "line", x: cx, y: 48, width: 0, height: bottom - 48, points: [[0, 0], [0, bottom - 48]], strokeColor: MUTED, strokeWidth: 1, strokeStyle: "dashed" });
  });
  for (const bar of bars) {
    items.push({ type: "rectangle", x: centers[bar.index] - 6 + bar.level * 6, y: bar.from - 8, width: 12, height: Math.max(20, bar.to - bar.from + 16),
      strokeColor: INK, backgroundColor: "#ffffff", fillStyle: "solid", strokeWidth: 1, roundness: null });
  }
  items.push(...after);
  const messages = steps.filter((step) => step.kind === "message").length;
  return { items, summary: `${participants.length} participants, ${messages} message${messages === 1 ? "" : "s"}.`, warnings };
}
