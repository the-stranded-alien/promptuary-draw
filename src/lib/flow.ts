// Animated diagrams (plan 5, part M): flow on connectors and the geometry the
// live overlay, presentations and animated exports share. Pure functions only,
// so they can be unit tested and drawn onto any 2D canvas.
//
// Flow settings travel with the file in an arrow's customData.flow. Nothing here
// touches the engine's canvas: the overlay is a separate layer synced to pan and zoom.

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

export type FlowPattern = "dashes" | "dots" | "pulse" | "particles";
export type FlowSpeed = "slow" | "normal" | "fast";
export type FlowDirection = "forward" | "reverse" | "both";
export type FlowColor = "own" | "accent";
export type Flow = { pattern: FlowPattern; speed: FlowSpeed; direction: FlowDirection; color: FlowColor };

export const FLOW_PATTERNS: { id: FlowPattern; label: string }[] = [
  { id: "dashes", label: "Marching dashes" },
  { id: "dots", label: "Moving dots" },
  { id: "pulse", label: "Pulse" },
  { id: "particles", label: "Particles" },
];
export const FLOW_SPEEDS: { id: FlowSpeed; label: string }[] = [
  { id: "slow", label: "Slow" }, { id: "normal", label: "Normal" }, { id: "fast", label: "Fast" },
];
export const FLOW_DIRECTIONS: { id: FlowDirection; label: string }[] = [
  { id: "forward", label: "Forward" }, { id: "reverse", label: "Reverse" }, { id: "both", label: "Both ways" },
];

/** Scene units per second. */
export const SPEED: Record<FlowSpeed, number> = { slow: 40, normal: 90, fast: 180 };
/** At most this many arrows animate on screen at once, so large boards stay smooth (M6). */
export const MAX_ANIMATED = 60;

export type Point = [number, number];

const isFlowPattern = (value: unknown): value is FlowPattern => FLOW_PATTERNS.some((entry) => entry.id === value);

/** The flow stored on an arrow, or null. Unknown values fall back to safe defaults. */
export function flowOf(element: ExcalidrawElement): Flow | null {
  if (element.type !== "arrow" || element.isDeleted) return null;
  const raw = (element.customData as { flow?: Partial<Flow> } | undefined)?.flow;
  if (!raw || !isFlowPattern(raw.pattern)) return null;
  return {
    pattern: raw.pattern,
    speed: raw.speed === "slow" || raw.speed === "fast" ? raw.speed : "normal",
    direction: raw.direction === "reverse" || raw.direction === "both" ? raw.direction : "forward",
    color: raw.color === "accent" ? "accent" : "own",
  };
}

/** The default flow for a connector, from its meaning (connector presets, S2). */
export function defaultFlow(element: ExcalidrawElement): Flow {
  const meaning = (element.customData as { meaning?: string } | undefined)?.meaning;
  const pattern: FlowPattern = meaning === "async" ? "dots" : meaning === "stream" ? "particles" : meaning === "replication" ? "pulse" : "dashes";
  return { pattern, speed: "normal", direction: meaning === "replication" ? "both" : "forward", color: "own" };
}

/** customData with the flow set (or removed when flow is null). */
export function withFlow(element: ExcalidrawElement, flow: Flow | null): Record<string, unknown> {
  const data = { ...(element.customData ?? {}) } as Record<string, unknown>;
  if (flow) data.flow = flow;
  else delete data.flow;
  return data;
}

/** The arrow's polyline in scene coordinates. Curved arrows are approximated by their points. */
export function arrowPath(element: ExcalidrawElement): Point[] {
  const points = (element as { points?: readonly (readonly [number, number])[] }).points ?? [];
  return points.map(([x, y]) => [element.x + x, element.y + y] as Point);
}

export function pathLength(path: Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return total;
}

/** The point at distance d along the path (clamped). */
export function pointAt(path: Point[], d: number): Point {
  if (!path.length) return [0, 0];
  let left = Math.max(0, d);
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    const segment = Math.hypot(bx - ax, by - ay);
    if (left <= segment) {
      const t = segment ? left / segment : 0;
      return [ax + (bx - ax) * t, ay + (by - ay) * t];
    }
    left -= segment;
  }
  return path[path.length - 1];
}

/** The part of the path from distance a to b, for drawing an arrow "along its path". */
export function subPath(path: Point[], a: number, b: number): Point[] {
  if (path.length < 2 || b <= a) return [];
  const out: Point[] = [pointAt(path, a)];
  let walked = 0;
  for (let i = 1; i < path.length; i++) {
    walked += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (walked > a && walked < b) out.push(path[i]);
  }
  out.push(pointAt(path, b));
  return out;
}

export type FlowItem = { id: string; path: Point[]; length: number; flow: Flow; color: string; width: number };

/** Arrows with a flow, ready to draw. Capped at MAX_ANIMATED, preferring those inside `visible`. */
export function flowItems(elements: readonly ExcalidrawElement[], visible?: { minX: number; minY: number; maxX: number; maxY: number }, cap = MAX_ANIMATED): FlowItem[] {
  const items: FlowItem[] = [];
  for (const element of elements) {
    const flow = flowOf(element);
    if (!flow) continue;
    const path = arrowPath(element);
    if (path.length < 2) continue;
    if (visible && !path.some(([x, y]) => x >= visible.minX && x <= visible.maxX && y >= visible.minY && y <= visible.maxY)) continue;
    items.push({ id: element.id, path, length: pathLength(path), flow, color: element.strokeColor, width: element.strokeWidth });
    if (items.length >= cap) break;
  }
  return items;
}

export type Transform = { scale: number; offsetX: number; offsetY: number };
/** Scene → screen for the live overlay: (x + scrollX) × zoom. */
export const viewportTransform = (scrollX: number, scrollY: number, zoom: number): Transform => ({ scale: zoom, offsetX: scrollX * zoom, offsetY: scrollY * zoom });
/** Scene → exported image, matching the engine's export: (x − minX + padding) × scale. */
export const exportTransform = (minX: number, minY: number, padding: number, scale: number): Transform => ({ scale, offsetX: (padding - minX) * scale, offsetY: (padding - minY) * scale });

const apply = (t: Transform, [x, y]: Point): Point => [x * t.scale + t.offsetX, y * t.scale + t.offsetY];

/** One loop of every pattern lasts this long, so exports can loop seamlessly. */
export function loopSeconds(items: FlowItem[]): number {
  return items.length ? 2 : 0;
}

type Ctx = Pick<CanvasRenderingContext2D, "save" | "restore" | "beginPath" | "moveTo" | "lineTo" | "stroke" | "arc" | "fill" | "setLineDash"> & {
  strokeStyle: CanvasRenderingContext2D["strokeStyle"]; fillStyle: CanvasRenderingContext2D["fillStyle"];
  lineWidth: number; lineCap: CanvasLineCap; lineDashOffset: number; globalAlpha: number;
};

/**
 * Draws every flow at time `seconds`. `still` draws a static pattern (reduced motion).
 * `accent` is the color used when a flow's color is "accent". `dark` brightens default ink.
 */
export function drawFlows(ctx: Ctx, items: FlowItem[], seconds: number, t: Transform, options: { accent: string; still?: boolean; dark?: boolean }) {
  for (const item of items) {
    const color = item.flow.color === "accent" ? options.accent : options.dark && /^#1e1e1e$/i.test(item.color) ? "#f3f1ff" : item.color;
    const time = options.still ? 0 : seconds;
    const travel = SPEED[item.flow.speed] * time;
    const directions = item.flow.direction === "both" ? [1, -1] : [item.flow.direction === "reverse" ? -1 : 1];
    const screen = item.path.map((point) => apply(t, point));
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = "round";
    for (const dir of directions) {
      if (item.flow.pattern === "dashes") {
        // A brighter dash train over the arrow; the offset runs along the path.
        const dash = 10 * t.scale;
        ctx.setLineDash([dash, dash * 1.2]);
        ctx.lineDashOffset = -dir * travel * t.scale;
        ctx.lineWidth = Math.max(1.5, (item.width + 1.5) * t.scale);
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        screen.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        ctx.setLineDash([]);
        continue;
      }
      const spacing = item.flow.pattern === "particles" ? 26 : item.flow.pattern === "pulse" ? Math.max(item.length, 1) : 60;
      const radius = (item.flow.pattern === "particles" ? 2.2 : item.flow.pattern === "pulse" ? 5 : 3.6) * Math.max(0.6, t.scale) + item.width * 0.4 * t.scale;
      const count = Math.max(1, Math.ceil(item.length / spacing));
      for (let k = 0; k < count; k++) {
        let d = ((travel + k * spacing) % (count * spacing)) % Math.max(item.length, 1);
        if (dir < 0) d = item.length - d;
        const jitter = item.flow.pattern === "particles" ? Math.sin(k * 12.9898 + time * 3) * 2.5 * t.scale : 0;
        const [x, y] = apply(t, pointAt(item.path, d));
        if (item.flow.pattern === "pulse") {
          // A soft halo that travels the line once per loop.
          ctx.globalAlpha = 0.25;
          ctx.beginPath(); ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 0.95;
        ctx.beginPath(); ctx.arc(x + jitter, y - jitter, radius, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
}

/** A path as an SVG "d" attribute in export coordinates. */
export function svgPathData(path: Point[], t: Transform): string {
  return path.map((point, i) => {
    const [x, y] = apply(t, point);
    return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
}

/**
 * An overlay group for an exported SVG: CSS-animated dashes and SMIL-animated dots,
 * which play in browsers and in README images. `still` gives the reduced-motion version.
 */
export function animatedSvgOverlay(items: FlowItem[], t: Transform, accent: string, dark = false): string {
  const parts: string[] = [];
  items.forEach((item, index) => {
    const color = item.flow.color === "accent" ? accent : dark && /^#1e1e1e$/i.test(item.color) ? "#f3f1ff" : item.color;
    const d = svgPathData(item.path, t);
    const seconds = Math.max(0.4, item.length / SPEED[item.flow.speed]);
    const width = Math.max(1.5, (item.width + 1.5) * t.scale);
    const directions = item.flow.direction === "both" ? [1, -1] : [item.flow.direction === "reverse" ? -1 : 1];
    if (item.flow.pattern === "dashes") {
      const dash = 10 * t.scale;
      for (const dir of directions) {
        const name = `pd-flow-${index}-${dir > 0 ? "f" : "r"}`;
        parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width.toFixed(1)}" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${(dash * 1.2).toFixed(1)}" style="animation:${name} ${(dash * 2.2 / (SPEED[item.flow.speed] * t.scale)).toFixed(2)}s linear infinite"/>`);
        parts.push(`<style>@keyframes ${name}{to{stroke-dashoffset:${(-dir * dash * 2.2).toFixed(1)}}}</style>`);
      }
      return;
    }
    const spacing = item.flow.pattern === "particles" ? 26 : item.flow.pattern === "pulse" ? item.length : 60;
    const count = Math.max(1, Math.ceil(item.length / Math.max(spacing, 1)));
    const radius = (item.flow.pattern === "particles" ? 2.2 : item.flow.pattern === "pulse" ? 5 : 3.6) * Math.max(0.6, t.scale);
    for (const dir of directions) {
      for (let k = 0; k < count; k++) {
        const begin = -(k / count) * seconds;
        parts.push(`<circle r="${radius.toFixed(1)}" fill="${color}"><animateMotion dur="${seconds.toFixed(2)}s" begin="${begin.toFixed(2)}s" repeatCount="indefinite" path="${d}"${dir < 0 ? ' keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : ""}/></circle>`);
      }
    }
  });
  return `<g class="pd-flows">${parts.join("")}</g><style>@media (prefers-reduced-motion: reduce){.pd-flows *{animation:none!important}}</style>`;
}
