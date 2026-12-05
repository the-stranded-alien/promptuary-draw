import { describe, expect, it } from "vitest";
import { GENERATORS } from "@/lib/generators";
import { parseTextDiagram, rankNodes, textToDiagram } from "@/lib/generators/text";
import { parseSequence } from "@/lib/generators/sequence";
import { parseShortErd, parseSql } from "@/lib/generators/erd";
import { parseTable } from "@/lib/generators/table";
import { parseOutline } from "@/lib/generators/mindmap";
import { parsePeriod, parseTimeline } from "@/lib/generators/timeline";

describe("generators", () => {
  it("every example produces elements without warnings", () => {
    for (const generator of GENERATORS) {
      const result = generator.run(generator.example, {});
      expect(result.items.length, generator.id).toBeGreaterThan(3);
      expect(result.warnings, generator.id).toEqual([]);
      for (const item of result.items) {
        for (const key of ["x", "y"]) expect(Number.isFinite(item[key] as number), `${generator.id} ${item.type} ${key}`).toBe(true);
      }
    }
  });

  it("text: chains, labels, shapes, and types", () => {
    const parsed = parseTextDiagram("User -> [ECS: api] -> {Valid?}: yes\napi --> Queue\napi <-> Peer");
    expect(parsed.nodes.map((node) => node.label)).toEqual(["User", "api", "Valid?", "Queue", "Peer"]);
    expect(parsed.nodes[1].hint).toBe("ECS");
    expect(parsed.nodes[2].shape).toBe("decision");
    expect(parsed.edges).toHaveLength(4);
    expect(parsed.edges[1]).toMatchObject({ from: "api", to: "valid?", label: "yes" });
    expect(parsed.edges[2].dashed).toBe(true);
    expect(parsed.edges[3].both).toBe(true);
  });

  it("text: ranks survive cycles", () => {
    const rank = rankNodes(["a", "b", "c"], [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "c", to: "a" }]);
    expect([rank.get("a"), rank.get("b"), rank.get("c")]).toEqual([0, 1, 2]);
  });

  it("text: icons come from the lookup and bind arrows to their box", () => {
    const result = textToDiagram("User -> [S3: assets]", (hint) => (hint === "S3" ? { name: "S3", src: "/s3.svg", tag: { cloudIcon: "aws-s3" } } : null));
    expect(result.items.filter((item) => item.type === "image")).toHaveLength(1);
    const arrow = result.items.find((item) => item.type === "arrow")!;
    expect(arrow.end).toEqual({ id: "n1" });
    expect(result.summary).toContain("1 with icons");
  });

  it("sequence: participants, replies, and notes", () => {
    const parsed = parseSequence("A -> B: hi\nB --> A: ok\nnote over B: thinks");
    expect(parsed.participants).toEqual(["A", "B"]);
    expect(parsed.steps.map((step) => step.kind)).toEqual(["message", "message", "note"]);
    expect(parsed.steps[1]).toMatchObject({ reply: true });
  });

  it("erd: SQL with inline and table-level keys", () => {
    const tables = parseSql("create table a (id int primary key);\ncreate table `b` (\n id int, a_id int not null, total numeric(10,2),\n primary key (id),\n foreign key (a_id) references a(id)\n);");
    expect(tables.map((table) => table.name)).toEqual(["a", "b"]);
    expect(tables[1].columns.map((column) => column.name)).toEqual(["id", "a_id", "total"]);
    expect(tables[1].columns[0].pk).toBe(true);
    expect(tables[1].columns[1].fk).toEqual({ table: "a", column: "id" });
    expect(tables[1].columns[2].type).toBe("numeric(10,2)");
  });

  it("erd: short form", () => {
    const [users] = parseShortErd("users: id pk int, team_id fk teams.id int");
    expect(users.columns[0]).toMatchObject({ name: "id", pk: true, type: "int" });
    expect(users.columns[1]).toMatchObject({ fk: { table: "teams", column: "id" }, type: "int" });
  });

  it("table: CSV with quotes, TSV, and Markdown", () => {
    expect(parseTable('a,b\n"x, y",z')).toEqual([["a", "b"], ["x, y", "z"]]);
    expect(parseTable("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseTable("| a | b |\n|---|---|\n| 1 | 2 |")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("mind map: indentation and bullets", () => {
    const root = parseOutline("Root\n- One\n  - One.a\n- Two")!;
    expect(root.children.map((child) => child.text)).toEqual(["One", "Two"]);
    expect(root.children[0].children[0].text).toBe("One.a");
  });

  it("timeline: months, days, quarters, and lanes", () => {
    expect(parsePeriod("Q3 2026")).toEqual({ start: Date.UTC(2026, 6, 1), end: Date.UTC(2026, 9, 1) });
    const { items } = parseTimeline("lane A\n2026-01 - 2026-02: Build\n2026-03-15: Ship");
    expect(items[0]).toMatchObject({ lane: "A", milestone: false, end: Date.UTC(2026, 2, 1) });
    expect(items[1].milestone).toBe(true);
  });
});
