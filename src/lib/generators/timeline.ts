// Timelines and roadmaps:
//
//   lane Platform
//   2026-01 - 2026-03: Migrate to Kubernetes     a bar (start - end)
//   2026-04-15: GA launch                        a milestone
//   Q3 2026: Multi-region                        quarters work too

import { FILL, INK, MUTED } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { empty, sourceLines, textWidth } from "./common";
import type { Generated } from "./common";

type Item = { lane: string; start: number; end: number; text: string; milestone: boolean };
const DAY = 86_400_000;

/** A date as a UTC timestamp, plus the end of the period it names (a month, a quarter, or a day). */
export function parsePeriod(value: string): { start: number; end: number } | null {
  const text = value.trim();
  const quarter = /^q([1-4])\s*[- ]?\s*(\d{4})$|^(\d{4})\s*[- ]?\s*q([1-4])$/i.exec(text);
  if (quarter) {
    const q = Number(quarter[1] ?? quarter[4]);
    const year = Number(quarter[2] ?? quarter[3]);
    return { start: Date.UTC(year, (q - 1) * 3, 1), end: Date.UTC(year, q * 3, 1) };
  }
  const date = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(text);
  if (date) {
    const [year, month, day] = [Number(date[1]), Number(date[2]) - 1, date[3] ? Number(date[3]) : 0];
    return day ? { start: Date.UTC(year, month, day), end: Date.UTC(year, month, day) + DAY } : { start: Date.UTC(year, month, 1), end: Date.UTC(year, month + 1, 1) };
  }
  const year = /^(\d{4})$/.exec(text);
  if (year) return { start: Date.UTC(Number(year[1]), 0, 1), end: Date.UTC(Number(year[1]) + 1, 0, 1) };
  return null;
}

export function parseTimeline(source: string) {
  const items: Item[] = [];
  const warnings: string[] = [];
  let lane = "";
  for (const raw of sourceLines(source)) {
    const line = raw.trim();
    const laneMatch = /^(?:lane|section)\s+(.+)$/i.exec(line);
    if (laneMatch) { lane = laneMatch[1].trim(); continue; }
    const match = /^(.+?)\s*:\s*(.+)$/.exec(line);
    const range = match?.[1].split(/\s+(?:-|–|to)\s+/);
    const first = range && parsePeriod(range[0]);
    const last = range && range[1] ? parsePeriod(range[1]) : first;
    if (!match || !first || !last) { warnings.push(`Didn't understand “${line}”.`); continue; }
    const milestone = !range![1] && first.end - first.start <= DAY;
    items.push({ lane, start: first.start, end: Math.max(last.end, first.start + DAY), text: match[2].trim(), milestone });
  }
  return { items, warnings };
}

export function timelineDiagram(source: string): Generated {
  const { items, warnings } = parseTimeline(source);
  if (!items.length) return empty("Add dated lines such as “2026-01 - 2026-03: Beta” or “Q3 2026: Launch”.");
  const min = Math.min(...items.map((item) => item.start));
  const max = Math.max(...items.map((item) => item.end));
  const first = new Date(min);
  const months: number[] = [];
  for (let cursor = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1); cursor < max; cursor = Date.UTC(new Date(cursor).getUTCFullYear(), new Date(cursor).getUTCMonth() + 1, 1)) months.push(cursor);
  const monthW = Math.max(70, Math.min(160, 1100 / Math.max(1, months.length)));
  const start = months[0];
  const end = Date.UTC(new Date(months[months.length - 1]).getUTCFullYear(), new Date(months[months.length - 1]).getUTCMonth() + 1, 1);
  const labelW = items.some((item) => item.lane) ? Math.max(120, ...items.map((item) => textWidth(item.lane, 15) + 32)) : 0;
  const width = months.length * monthW;
  const xOf = (time: number) => labelW + ((time - start) / (end - start)) * width;
  const lanes = [...new Set(items.map((item) => item.lane))];
  const out: Skeleton[] = [];
  const axisH = 40;
  // Rows inside a lane, so overlapping bars don't collide.
  const laneRows = lanes.map((lane) => {
    const rows: number[] = [];
    return items.filter((item) => item.lane === lane).sort((a, b) => a.start - b.start).map((item) => {
      const textEnd = item.milestone ? xOf(item.start) + 18 + textWidth(item.text, 14) : Math.max(xOf(item.end), xOf(item.start) + textWidth(item.text, 14) + 20);
      let row = rows.findIndex((free) => free <= xOf(item.start) - 8);
      if (row < 0) { row = rows.length; rows.push(0); }
      rows[row] = textEnd;
      return { item, row };
    });
  });
  const rowH = 46;
  let y = axisH + 10;
  months.forEach((month, index) => {
    const x = xOf(month);
    const date = new Date(month);
    const label = date.getUTCMonth() === 0 || index === 0 ? `${date.toLocaleString("en", { month: "short", timeZone: "UTC" })} ${date.getUTCFullYear()}` : date.toLocaleString("en", { month: "short", timeZone: "UTC" });
    out.push({ type: "text", x: x + 6, y: 10, text: label, fontSize: 13, strokeColor: MUTED });
  });
  const laneTops: number[] = [];
  laneRows.forEach((rows) => {
    laneTops.push(y);
    y += Math.max(1, Math.max(0, ...rows.map((entry) => entry.row)) + 1) * rowH + 14;
  });
  const bottom = y;
  months.forEach((month) => out.push({ type: "line", x: xOf(month), y: axisH - 6, width: 0, height: bottom - axisH + 6, points: [[0, 0], [0, bottom - axisH + 6]], strokeColor: "#dee2e6", strokeWidth: 1 }));
  out.push({ type: "line", x: labelW, y: axisH, width, height: 0, points: [[0, 0], [width, 0]], strokeColor: INK, strokeWidth: 2 });
  laneRows.forEach((rows, index) => {
    const top = laneTops[index];
    const height = (laneTops[index + 1] ?? bottom) - top - 6;
    if (lanes[index]) {
      out.push({ type: "rectangle", x: 0, y: top, width: labelW - 10, height, strokeColor: "transparent", backgroundColor: FILL.grey, fillStyle: "solid", strokeWidth: 1, roundness: { type: 3 },
        label: { text: lanes[index], fontSize: 15, strokeColor: INK } });
    }
    for (const { item, row } of rows) {
      const ry = top + row * rowH + 6;
      const color = ["#1971c2", "#2f9e44", "#e8590c", "#7048e8", "#0c8599"][index % 5];
      const fill = [FILL.blue, FILL.green, FILL.amber, FILL.violet, FILL.teal][index % 5];
      if (item.milestone) {
        const cx = xOf(item.start);
        out.push({ type: "diamond", x: cx - 11, y: ry + 6, width: 22, height: 22, strokeColor: color, backgroundColor: color, fillStyle: "solid", strokeWidth: 2 });
        out.push({ type: "text", x: cx + 16, y: ry + 8, text: item.text, fontSize: 14, strokeColor: INK });
      } else {
        const x1 = xOf(item.start);
        const w = Math.max(24, xOf(item.end) - x1);
        const fits = textWidth(item.text, 14) + 20 <= w;
        out.push({ type: "rectangle", x: x1, y: ry, width: w, height: 34, strokeColor: color, backgroundColor: fill, fillStyle: "solid", strokeWidth: 2, roundness: { type: 3 },
          ...(fits ? { label: { text: item.text, fontSize: 14 } } : {}) });
        if (!fits) out.push({ type: "text", x: x1 + w + 8, y: ry + 8, text: item.text, fontSize: 14, strokeColor: INK });
      }
    }
  });
  return { items: out, summary: `${items.length} item${items.length === 1 ? "" : "s"} across ${months.length} month${months.length === 1 ? "" : "s"}${lanes.length > 1 ? ` in ${lanes.length} lanes` : ""}.`, warnings };
}
