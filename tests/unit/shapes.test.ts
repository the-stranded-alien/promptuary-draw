import { describe, expect, it } from "vitest";
import { CORE_SECTIONS, CORE_SHAPES } from "@/lib/shapes";
import { ALL_BUILT_IN_SHAPES, CORE_SHAPE_ITEMS } from "@/lib/libraryCatalog";

type El = { type: string; x: number; y: number; width?: number; height?: number; points?: [number, number][]; text?: string; fontSize?: number };

function bounds(elements: El[]) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const el of elements) {
    if (el.points) {
      for (const [px, py] of el.points) { minX = Math.min(minX, el.x + px); maxX = Math.max(maxX, el.x + px); minY = Math.min(minY, el.y + py); maxY = Math.max(maxY, el.y + py); }
    } else if (el.type === "text") {
      minX = Math.min(minX, el.x); minY = Math.min(minY, el.y); maxX = Math.max(maxX, el.x); maxY = Math.max(maxY, el.y);
    } else {
      minX = Math.min(minX, el.x); minY = Math.min(minY, el.y); maxX = Math.max(maxX, el.x + (el.width ?? 0)); maxY = Math.max(maxY, el.y + (el.height ?? 0));
    }
  }
  return { minX, minY, maxX, maxY };
}

describe("core shapes", () => {
  it("has a large, unique, well-described set", () => {
    expect(CORE_SHAPES.length).toBeGreaterThanOrEqual(130);
    expect(new Set(CORE_SHAPES.map((item) => item.id)).size).toBe(CORE_SHAPES.length);
    expect(new Set(ALL_BUILT_IN_SHAPES.map((item) => item.id)).size).toBe(ALL_BUILT_IN_SHAPES.length);
    for (const item of CORE_SHAPES) {
      expect(item.name.trim(), item.id).not.toBe("");
      expect(item.keywords.split(" ").length, item.id).toBeGreaterThanOrEqual(2);
      expect(CORE_SECTIONS, item.id).toContain(item.section);
    }
  });

  it("fills every section", () => {
    for (const section of CORE_SECTIONS) expect(CORE_SHAPES.filter((item) => item.section === section).length, section).toBeGreaterThanOrEqual(7);
  });

  it("builds elements within the declared box", () => {
    for (const item of CORE_SHAPES) {
      const elements = item.build() as El[];
      expect(elements.length, item.id).toBeGreaterThan(0);
      for (const el of elements) for (const key of ["x", "y"] as const) expect(Number.isFinite(el[key]), `${item.id} ${key}`).toBe(true);
      const box = bounds(elements);
      // Labels below a silhouette may overhang a little; nothing should land far outside.
      expect(box.minX, item.id).toBeGreaterThanOrEqual(-24);
      expect(box.minY, item.id).toBeGreaterThanOrEqual(-4);
      expect(box.maxX, item.id).toBeLessThanOrEqual(item.width + 24);
      expect(box.maxY, item.id).toBeLessThanOrEqual(item.height + 6);
    }
  });

  it("declares ports on the bounding box", () => {
    for (const item of CORE_SHAPES) for (const [px, py] of item.ports) {
      expect(px, item.id).toBeGreaterThanOrEqual(0); expect(px, item.id).toBeLessThanOrEqual(1);
      expect(py, item.id).toBeGreaterThanOrEqual(0); expect(py, item.id).toBeLessThanOrEqual(1);
    }
  });

  it("builds fresh skeletons each time and exposes them to the library", () => {
    const [first] = CORE_SHAPES;
    expect(first.build()).not.toBe(first.build());
    expect(CORE_SHAPE_ITEMS.map((item) => item.id)).toEqual(CORE_SHAPES.map((item) => `core-${item.id}`));
  });
});
