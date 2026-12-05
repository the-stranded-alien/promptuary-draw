// Tables and matrices from pasted CSV, TSV, or a Markdown table. The first row is the header.

import { FILL, INK } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { empty, textWidth } from "./common";
import type { Generated } from "./common";

function parseDelimited(line: string, delimiter: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === "\"" && line[index + 1] === "\"") { current += "\""; index += 1; } else if (char === "\"") quoted = false; else current += char;
    } else if (char === "\"" && !current.trim()) quoted = true;
    else if (char === delimiter) { cells.push(current.trim()); current = ""; } else current += char;
  }
  cells.push(current.trim());
  return cells;
}

export function parseTable(source: string): string[][] {
  const lines = source.split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];
  if (lines.every((line) => line.trim().startsWith("|"))) {
    return lines.filter((line) => !/^\s*\|?\s*:?-{2,}/.test(line)).map((line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
  }
  const delimiter = lines[0].includes("\t") ? "\t" : lines[0].includes(";") && !lines[0].includes(",") ? ";" : ",";
  return lines.map((line) => parseDelimited(line, delimiter));
}

export function tableDiagram(source: string): Generated {
  const rows = parseTable(source);
  if (!rows.length) return empty("Paste CSV, TSV, or a Markdown table. The first row is the header.");
  const columns = Math.max(...rows.map((row) => row.length));
  const widths = Array.from({ length: columns }, (_, column) => Math.min(320, Math.max(90, ...rows.map((row) => textWidth(row[column] ?? "", 15) + 28))));
  const height = 40;
  const items: Skeleton[] = [];
  rows.forEach((row, r) => {
    let x = 0;
    for (let column = 0; column < columns; column += 1) {
      const header = r === 0;
      items.push({
        type: "rectangle", x, y: r * height, width: widths[column], height, strokeColor: INK, strokeWidth: header ? 2 : 1, roundness: null, fillStyle: "solid",
        backgroundColor: header ? FILL.indigo : r % 2 === 0 ? FILL.grey : "#ffffff",
        ...(row[column] ? { label: { text: row[column], fontSize: 15, textAlign: column === 0 || header ? "center" : "left" } } : {}),
      });
      x += widths[column];
    }
  });
  const warnings = rows.some((row) => row.length !== columns) ? ["Some rows have fewer cells than the header; they were padded."] : [];
  return { items, summary: `${rows.length - 1} row${rows.length === 2 ? "" : "s"} × ${columns} column${columns === 1 ? "" : "s"}.`, warnings };
}
