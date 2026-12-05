import { describe, expect, it } from "vitest";
import { lintDiagram } from "@/lib/diagramLint";

const el = (id: string, extra: Record<string, unknown> = {}) => ({
  id, type: "rectangle", x: 0, y: 0, width: 100, height: 60, groupIds: [], isDeleted: false, strokeColor: "#000", backgroundColor: "#fff", ...extra,
}) as never;

describe("diagram lint", () => {
  it("flags overlapping shapes but not grouped or nested ones", () => {
    expect(lintDiagram([el("a"), el("b", { x: 20, y: 10 })]).map((f) => f.kind)).toEqual(["overlap"]);
    expect(lintDiagram([el("a", { groupIds: ["g"] }), el("b", { x: 20, groupIds: ["g"] })])).toEqual([]);
    expect(lintDiagram([el("box", { width: 500, height: 400 }), el("inner", { x: 50, y: 50 })])).toEqual([]);
  });
  it("flags dangling arrows and unlabeled ones when others have labels", () => {
    const findings = lintDiagram([
      el("a"), el("b", { x: 300 }),
      el("l1", { type: "arrow", startBinding: { elementId: "a" }, endBinding: { elementId: "b" } }),
      el("t", { type: "text", containerId: "l1", text: "calls" }),
      el("l2", { type: "arrow", startBinding: { elementId: "a" }, endBinding: { elementId: "b" } }),
      el("l3", { type: "arrow", startBinding: { elementId: "a" }, endBinding: null }),
    ]);
    expect(findings.map((f) => f.kind).sort()).toEqual(["dangling-arrow", "unlabeled-arrows"]);
    expect(findings.find((f) => f.kind === "unlabeled-arrows")?.relatedIds).toEqual(["l2"]);
  });
  it("flags off-grid shapes only when the grid is on, and odd icon sizes", () => {
    expect(lintDiagram([el("a", { x: 13 })], { gridSize: 20 }).map((f) => f.kind)).toEqual(["off-grid"]);
    expect(lintDiagram([el("a", { x: 13 })])).toEqual([]);
    const icon = (id: string, x: number, size: number) => el(id, { type: "image", x, width: size, height: size, customData: { cloudIcon: "aws-s3" } });
    const [finding] = lintDiagram([icon("i1", 0, 64), icon("i2", 200, 64), icon("i3", 400, 96)]);
    expect(finding).toMatchObject({ kind: "icon-size", relatedIds: ["i3"], data: { size: 64 } });
  });
});
