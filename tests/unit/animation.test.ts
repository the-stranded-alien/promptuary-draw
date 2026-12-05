import { describe, expect, it } from "vitest";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { animatedSvgOverlay, arrowPath, defaultFlow, drawFlows, exportTransform, flowItems, flowOf, MAX_ANIMATED, pathLength, pointAt, subPath, viewportTransform, withFlow } from "@/lib/flow";
import { availableBuildModes, buildPlan, defaultBuildMode, nextBuildStep, withBuildStep } from "@/lib/build";

let seq = 0;
const el = (patch: Record<string, unknown>) => ({
  id: `e${++seq}`, type: "rectangle", x: 0, y: 0, width: 100, height: 60, isDeleted: false, groupIds: [], frameId: null,
  strokeColor: "#1e1e1e", strokeWidth: 2, opacity: 100, customData: undefined, ...patch,
}) as unknown as ExcalidrawElement;
const arrow = (patch: Record<string, unknown> = {}) => el({ type: "arrow", x: 10, y: 20, points: [[0, 0], [100, 0], [100, 50]], ...patch });

describe("connector flow", () => {
  it("reads only valid flows from arrows", () => {
    expect(flowOf(arrow())).toBeNull();
    expect(flowOf(el({ customData: { flow: { pattern: "dots" } } }))).toBeNull();
    expect(flowOf(arrow({ customData: { flow: { pattern: "dots", speed: "warp", direction: "sideways" } } }))).toEqual({ pattern: "dots", speed: "normal", direction: "forward", color: "own" });
    expect(flowOf(arrow({ customData: { flow: { pattern: "lasers" } } }))).toBeNull();
  });

  it("picks a default from the connector meaning", () => {
    expect(defaultFlow(arrow({ customData: { meaning: "async" } })).pattern).toBe("dots");
    expect(defaultFlow(arrow({ customData: { meaning: "stream" } })).pattern).toBe("particles");
    expect(defaultFlow(arrow({ customData: { meaning: "replication" } }))).toMatchObject({ pattern: "pulse", direction: "both" });
    expect(defaultFlow(arrow()).pattern).toBe("dashes");
  });

  it("sets and clears flow without losing other custom data", () => {
    const a = arrow({ customData: { meaning: "async" } });
    const set = withFlow(a, defaultFlow(a));
    expect(set).toMatchObject({ meaning: "async", flow: { pattern: "dots" } });
    expect(withFlow({ ...a, customData: set } as ExcalidrawElement, null)).toEqual({ meaning: "async" });
  });

  it("measures and walks the arrow path", () => {
    const path = arrowPath(arrow());
    expect(path).toEqual([[10, 20], [110, 20], [110, 70]]);
    expect(pathLength(path)).toBe(150);
    expect(pointAt(path, 125)).toEqual([110, 45]);
    expect(pointAt(path, 999)).toEqual([110, 70]);
    expect(subPath(path, 0, 50)).toEqual([[10, 20], [60, 20]]);
    expect(subPath(path, 50, 120)).toEqual([[60, 20], [110, 20], [110, 40]]);
    expect(subPath(path, 10, 10)).toEqual([]);
  });

  it("caps animated arrows and skips ones off screen", () => {
    const many = Array.from({ length: MAX_ANIMATED + 10 }, () => arrow({ customData: { flow: { pattern: "dots" } } }));
    expect(flowItems(many)).toHaveLength(MAX_ANIMATED);
    expect(flowItems(many, { minX: 500, minY: 500, maxX: 900, maxY: 900 })).toHaveLength(0);
  });

  it("maps scene points the same way the viewport and the export do", () => {
    expect(viewportTransform(-10, 5, 2)).toEqual({ scale: 2, offsetX: -20, offsetY: 10 });
    expect(exportTransform(10, 20, 24, 2)).toEqual({ scale: 2, offsetX: 28, offsetY: 8 });
  });

  it("draws a still frame under reduced motion and moves otherwise", () => {
    const items = flowItems([arrow({ customData: { flow: { pattern: "dots" } } })]);
    const record = () => {
      const arcs: number[][] = [];
      const ctx = { save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, setLineDash() {}, arc: (x: number, y: number) => arcs.push([x, y]),
        strokeStyle: "", fillStyle: "", lineWidth: 1, lineCap: "butt" as CanvasLineCap, lineDashOffset: 0, globalAlpha: 1 };
      return { ctx, arcs };
    };
    const t = viewportTransform(0, 0, 1);
    const a = record(); drawFlows(a.ctx, items, 0, t, { accent: "#d41a75" });
    const b = record(); drawFlows(b.ctx, items, 0.5, t, { accent: "#d41a75" });
    const c = record(); drawFlows(c.ctx, items, 0.5, t, { accent: "#d41a75", still: true });
    expect(b.arcs).not.toEqual(a.arcs);
    expect(c.arcs).toEqual(a.arcs);
  });

  it("writes an animated SVG overlay that respects reduced motion", () => {
    const svg = animatedSvgOverlay(flowItems([arrow({ customData: { flow: { pattern: "dashes" } } }), arrow({ customData: { flow: { pattern: "dots", color: "accent" } } })]), exportTransform(0, 0, 24, 1), "#d41a75");
    expect(svg).toContain("@keyframes");
    expect(svg).toContain("<animateMotion");
    expect(svg).toContain('fill="#d41a75"');
    expect(svg).toContain("prefers-reduced-motion");
  });
});

describe("step-by-step builds", () => {
  it("reveals custom steps in order, with labels and connecting arrows", () => {
    const a = el({ customData: { buildStep: 2 } });
    const b = el({ customData: { buildStep: 1 } });
    const label = el({ type: "text", containerId: a.id });
    const link = el({ type: "arrow", startBinding: { elementId: b.id }, endBinding: { elementId: a.id } });
    const loose = el({});
    const elements = [a, b, label, link, loose];
    const plan = buildPlan(elements, "custom");
    expect(plan.steps).toEqual([[b.id], [a.id, label.id, link.id]]);
    expect([...plan.always]).toEqual([loose.id]);
    expect(availableBuildModes(elements)).toEqual(["custom"]);
    expect(defaultBuildMode(elements)).toBe("custom");
    expect(nextBuildStep(elements)).toBe(3);
  });

  it("orders numbered steps by their number and brings the marked shape along", () => {
    const shape1 = el({});
    const shape2 = el({});
    const badge2 = el({ type: "ellipse", customData: { stepBadge: true, stepFor: shape2.id } });
    const text2 = el({ type: "text", containerId: badge2.id, text: "2" });
    const badge1 = el({ type: "ellipse", customData: { stepBadge: true, stepFor: shape1.id } });
    const text1 = el({ type: "text", containerId: badge1.id, text: "1" });
    const plan = buildPlan([shape1, shape2, badge2, text2, badge1, text1], "steps");
    expect(plan.steps[0]).toEqual(expect.arrayContaining([badge1.id, shape1.id, text1.id]));
    expect(plan.steps[1]).toEqual(expect.arrayContaining([badge2.id, shape2.id, text2.id]));
    expect(plan.always.size).toBe(0);
  });

  it("reveals frames with their contents and keeps groups together", () => {
    const frame1 = el({ type: "frame", name: "One", x: 0 });
    const frame2 = el({ type: "frame", name: "Two", x: 500 });
    const inside = el({ frameId: frame2.id, groupIds: ["g"] });
    const sibling = el({ groupIds: ["g"] });
    const plan = buildPlan([frame1, frame2, inside, sibling], "frames");
    expect(plan.steps).toHaveLength(2);
    expect(plan.steps[1]).toEqual(expect.arrayContaining([frame2.id, inside.id, sibling.id]));
  });

  it("adds and removes custom steps without touching other data", () => {
    const a = el({ customData: { meaning: "x" } });
    expect(withBuildStep(a, 4)).toEqual({ meaning: "x", buildStep: 4 });
    expect(withBuildStep({ ...a, customData: { meaning: "x", buildStep: 4 } } as ExcalidrawElement, null)).toEqual({ meaning: "x" });
  });
});
