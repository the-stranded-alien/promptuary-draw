// Entity-relationship diagrams from SQL DDL (CREATE TABLE … with PRIMARY KEY, REFERENCES,
// and FOREIGN KEY), or a short form:
//
//   users: id pk int, email text, team_id fk teams.id
//   teams: id pk int, name text

import { FILL, INK, MUTED } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { empty, sourceLines, splitOutside, textWidth } from "./common";
import type { Generated } from "./common";

export type Column = { name: string; type: string; pk: boolean; fk?: { table: string; column: string }; nullable: boolean };
export type Table = { name: string; columns: Column[] };

const unquote = (value: string) => value.trim().replace(/^[`"[]|[`"\]]$/g, "").split(".").pop()!.replace(/^[`"[]|[`"\]]$/g, "");

export function parseSql(source: string): Table[] {
  const tables: Table[] = [];
  const pattern = /create\s+table\s+(?:if\s+not\s+exists\s+)?([`"[\]\w.]+)\s*\(([\s\S]*?)\)\s*;/gi;
  const text = source.replace(/--.*$/gm, "") + (/;\s*$/.test(source.trim()) ? "" : ";");
  for (const match of text.matchAll(pattern)) {
    const table: Table = { name: unquote(match[1]), columns: [] };
    const extras: string[] = [];
    for (const part of splitOutside(match[2], ",").map((value) => value.trim()).filter(Boolean)) {
      if (/^(constraint\s+\S+\s+)?(primary\s+key|foreign\s+key|unique|check|index|key)\b/i.test(part)) { extras.push(part); continue; }
      const [name, ...rest] = part.split(/\s+/);
      const definition = rest.join(" ");
      const type = (/^([\w]+(?:\s*\([^)]*\))?)/.exec(definition)?.[1] ?? "").toLowerCase();
      const ref = /references\s+([`"[\]\w.]+)\s*(?:\(\s*([`"[\]\w]+)\s*\))?/i.exec(definition);
      table.columns.push({
        name: unquote(name), type, pk: /primary\s+key/i.test(definition), nullable: !/not\s+null|primary\s+key/i.test(definition),
        ...(ref ? { fk: { table: unquote(ref[1]), column: ref[2] ? unquote(ref[2]) : "id" } } : {}),
      });
    }
    for (const extra of extras) {
      const pk = /primary\s+key\s*\(([^)]+)\)/i.exec(extra);
      if (pk) for (const name of pk[1].split(",").map(unquote)) { const column = table.columns.find((entry) => entry.name === name); if (column) { column.pk = true; column.nullable = false; } }
      const fk = /foreign\s+key\s*\(([^)]+)\)\s*references\s+([`"[\]\w.]+)\s*(?:\(([^)]+)\))?/i.exec(extra);
      if (fk) {
        const names = fk[1].split(",").map(unquote);
        const targets = fk[3] ? fk[3].split(",").map(unquote) : names.map(() => "id");
        names.forEach((name, index) => {
          const column = table.columns.find((entry) => entry.name === name);
          if (column) column.fk = { table: unquote(fk[2]), column: targets[index] ?? "id" };
        });
      }
    }
    tables.push(table);
  }
  return tables;
}

export function parseShortErd(source: string): Table[] {
  const tables: Table[] = [];
  for (const line of sourceLines(source)) {
    const match = /^\s*([\w.]+)\s*:\s*(.+)$/.exec(line);
    if (!match) continue;
    const columns = match[2].split(",").map((value) => value.trim()).filter(Boolean).map((value): Column => {
      const words = value.split(/\s+/);
      const name = words.shift()!;
      const pk = words.some((word) => /^pk$/i.test(word));
      const fkIndex = words.findIndex((word) => /^fk$/i.test(word));
      const target = fkIndex >= 0 ? words[fkIndex + 1] : undefined;
      const type = words.filter((word, index) => !/^(pk|fk)$/i.test(word) && !(fkIndex >= 0 && index === fkIndex + 1)).join(" ");
      const [table, column] = (target ?? "").split(".");
      return { name, type, pk, nullable: !pk, ...(target ? { fk: { table, column: column ?? "id" } } : {}) };
    });
    tables.push({ name: match[1], columns });
  }
  return tables;
}

export function erdDiagram(source: string): Generated {
  const tables = /create\s+table/i.test(source) ? parseSql(source) : parseShortErd(source);
  if (!tables.length) return empty("Paste CREATE TABLE statements, or write “users: id pk int, email text”.");
  const rowH = 30;
  const headH = 40;
  const sized = tables.map((table) => {
    const rowText = (column: Column) => `${column.name}  ${column.type}`;
    const width = Math.max(200, textWidth(table.name, 16) + 40, ...table.columns.map((column) => textWidth(rowText(column), 14) + 76));
    return { table, width, height: headH + Math.max(1, table.columns.length) * rowH };
  });
  const columns = Math.min(3, Math.ceil(Math.sqrt(tables.length)));
  const colWidth = Math.max(...sized.map((entry) => entry.width)) + 140;
  const rowHeights: number[] = [];
  sized.forEach((entry, index) => { const r = Math.floor(index / columns); rowHeights[r] = Math.max(rowHeights[r] ?? 0, entry.height); });
  const items: Skeleton[] = [];
  const boxes = new Map<string, { id: string; x: number; y: number; w: number; h: number }>();
  sized.forEach((entry, index) => {
    const x = (index % columns) * colWidth;
    const y = rowHeights.slice(0, Math.floor(index / columns)).reduce((sum, h) => sum + h + 110, 0);
    const id = `t${index}`;
    boxes.set(entry.table.name.toLowerCase(), { id, x, y, w: entry.width, h: entry.height });
    items.push({ type: "rectangle", id, x, y, width: entry.width, height: entry.height, strokeColor: INK, backgroundColor: "#ffffff", fillStyle: "solid", strokeWidth: 2, roundness: null });
    items.push({ type: "rectangle", x, y, width: entry.width, height: headH, strokeColor: INK, backgroundColor: FILL.indigo, fillStyle: "solid", strokeWidth: 2, roundness: null,
      label: { text: entry.table.name, fontSize: 16 } });
    entry.table.columns.forEach((column, row) => {
      const ry = y + headH + row * rowH;
      if (row) items.push({ type: "line", x, y: ry, width: entry.width, height: 0, points: [[0, 0], [entry.width, 0]], strokeColor: "#dee2e6", strokeWidth: 1 });
      const marker = column.pk ? "PK" : column.fk ? "FK" : "";
      if (marker) items.push({ type: "text", x: x + 10, y: ry + 7, text: marker, fontSize: 12, strokeColor: column.pk ? "#e8590c" : "#1971c2" });
      items.push({ type: "text", x: x + 42, y: ry + 6, text: column.name, fontSize: 14, strokeColor: INK });
      if (column.type) items.push({ type: "text", x: x + entry.width - 12 - textWidth(column.type, 13), y: ry + 7, text: column.type, fontSize: 13, strokeColor: MUTED });
    });
  });
  let links = 0;
  const warnings: string[] = [];
  for (const entry of sized) {
    const from = boxes.get(entry.table.name.toLowerCase())!;
    for (const column of entry.table.columns) {
      if (!column.fk) continue;
      const to = boxes.get(column.fk.table.toLowerCase());
      if (!to) { warnings.push(`${entry.table.name}.${column.name} refers to ${column.fk.table}, which isn't in the list.`); continue; }
      if (to === from) continue;
      const right = to.x > from.x + from.w / 2 ? 1 : to.x + to.w < from.x ? -1 : 0;
      const [x1, y1, x2, y2] = right
        ? [right > 0 ? from.x + from.w : from.x, from.y + from.h / 2, right > 0 ? to.x : to.x + to.w, to.y + to.h / 2]
        : [from.x + from.w / 2, to.y > from.y ? from.y + from.h : from.y, to.x + to.w / 2, to.y > from.y ? to.y : to.y + to.h];
      links += 1;
      items.push({
        type: "arrow", x: x1, y: y1, width: Math.abs(x2 - x1), height: Math.abs(y2 - y1), points: [[0, 0], [x2 - x1, y2 - y1]], strokeColor: INK, strokeWidth: 2, roundness: null,
        startArrowhead: column.nullable ? "crowfoot_many" : "crowfoot_one_or_many", endArrowhead: "crowfoot_one", start: { id: from.id }, end: { id: to.id },
      });
    }
  }
  return { items, summary: `${tables.length} table${tables.length === 1 ? "" : "s"}, ${links} relationship${links === 1 ? "" : "s"}.`, warnings };
}
