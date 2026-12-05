import { describe, expect, it } from "vitest";
import { connectorPoints, edgePoint } from "@/lib/connectors";
import { layoutUnits } from "@/lib/layoutUnits";

const el = (id: string, extra: Record<string, unknown> = {}) => ({
  id, type: "rectangle", x: 0, y: 0, width: 100, height: 60, groupIds: [], isDeleted: false, ...extra,
}) as never;

describe("connectors", () => {
  it("meets the box edge in the direction of the target", () => {
    const point = edgePoint({ x: 0, y: 0, width: 100, height: 60 }, { x: 500, y: 30 }, 0);
    expect(point).toEqual({ x: 100, y: 30 });
  });
  it("routes straight when aligned and with bends otherwise", () => {
    const a = { x: 0, y: 0, width: 100, height: 60 };
    expect(connectorPoints(a, { x: 300, y: 0, width: 100, height: 60 }, true).points).toHaveLength(2);
    expect(connectorPoints(a, { x: 300, y: 200, width: 100, height: 60 }, true).points).toHaveLength(4);
  });
});

describe("layoutUnits", () => {
  it("keeps groups and bound text together and treats bound arrows as edges", () => {
    const { units, arrows } = layoutUnits([
      el("a", { groupIds: ["g"] }),
      el("b", { groupIds: ["g"], x: 120 }),
      el("c", { x: 400 }),
      el("t", { type: "text", containerId: "c", x: 410, y: 10, width: 40, height: 20 }),
      el("arrow", { type: "arrow", startBinding: { elementId: "a" }, endBinding: { elementId: "c" } }),
    ]);
    expect(arrows.map((arrow) => arrow.id)).toEqual(["arrow"]);
    expect(units).toHaveLength(2);
    expect(units.map((unit) => unit.members.map((member) => member.id).sort())).toEqual(expect.arrayContaining([["a", "b"], ["c", "t"]]));
  });
  it("carries items inside a boundary", () => {
    const { units } = layoutUnits([el("box", { width: 400, height: 300 }), el("inner", { x: 50, y: 50 }), el("out", { x: 600 })]);
    expect(units).toHaveLength(2);
  });
});
