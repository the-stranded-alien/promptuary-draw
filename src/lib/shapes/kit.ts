// Building blocks for Promptuary Draw's core shapes. Shapes are element skeletons, so they
// pick up the board's canvas style (roughness, font, fill) through lib/canvas.ts on insert.

export type Skeleton = Record<string, unknown> & { type: string };
export type Point = [number, number];

export type CoreShape = {
  id: string;
  name: string;
  section: CoreSection;
  keywords: string;
  width: number;
  height: number;
  /** Where connectors attach, as fractions of the bounding box (used by quick connect and layout). */
  ports: Point[];
  build: () => Skeleton[];
};

// Ordered by how often people reach for them; the Shapes tab lists sections in this order.
export const CORE_SECTIONS = ["Flowchart", "System design", "Network", "Data", "AI", "Arrows", "UML", "C4 model", "BPMN", "Threat model", "Planning", "Wireframe", "Annotations"] as const;
export type CoreSection = (typeof CORE_SECTIONS)[number];

export const INK = "#1e1e1e";
export const MUTED = "#868e96";
export const FILL = {
  white: "#ffffff", blue: "#e7f5ff", amber: "#fff4e6", green: "#ebfbee", violet: "#f3f0ff",
  grey: "#f1f3f5", yellow: "#fff3bf", red: "#ffe3e3", teal: "#e6fcf5", pink: "#fff0f6", indigo: "#edf2ff",
} as const;

export const SIDES: Point[] = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]];

type Style = {
  stroke?: string;
  fill?: string;
  width?: number;
  dashed?: boolean;
  dotted?: boolean;
  round?: boolean;
  opacity?: number;
  label?: string;
  fontSize?: number;
  labelColor?: string;
  align?: "left" | "center" | "right";
  valign?: "top" | "middle" | "bottom";
};

const base = (style: Style) => ({
  strokeColor: style.stroke ?? INK,
  backgroundColor: style.fill ?? "transparent",
  fillStyle: "solid",
  strokeWidth: style.width ?? 2,
  strokeStyle: style.dashed ? "dashed" : style.dotted ? "dotted" : "solid",
  opacity: style.opacity ?? 100,
});

const label = (style: Style) => style.label === undefined ? {} : {
  label: {
    text: style.label,
    fontSize: style.fontSize ?? 16,
    textAlign: style.align ?? "center",
    verticalAlign: style.valign ?? "middle",
    strokeColor: style.labelColor ?? INK,
  },
};

export const rect = (x: number, y: number, width: number, height: number, style: Style = {}): Skeleton =>
  ({ type: "rectangle", x, y, width, height, ...base(style), roundness: style.round ? { type: 3 } : null, ...label(style) });

export const ellipse = (x: number, y: number, width: number, height: number, style: Style = {}): Skeleton =>
  ({ type: "ellipse", x, y, width, height, ...base(style), ...label(style) });

export const diamond = (x: number, y: number, width: number, height: number, style: Style = {}): Skeleton =>
  ({ type: "diamond", x, y, width, height, ...base(style), roundness: style.round ? { type: 2 } : null, ...label(style) });

export const text = (x: number, y: number, value: string, style: Style & { size?: number } = {}): Skeleton =>
  ({ type: "text", x, y, text: value, fontSize: style.size ?? 16, strokeColor: style.stroke ?? INK, textAlign: style.align ?? "left", opacity: style.opacity ?? 100 });

/** A label that stays centered over a silhouette and re-wraps when resized: a borderless box with bound text. */
export const labelBox = (x: number, y: number, width: number, height: number, value: string, style: Style = {}): Skeleton =>
  rect(x, y, width, height, { ...style, stroke: "transparent", fill: "transparent", label: value });

/** A polyline through absolute points. Closed paths repeat the first point and can be filled. */
export function path(points: Point[], style: Style = {}, closed = false): Skeleton {
  const all = closed ? [...points, points[0]] : points;
  const [x0, y0] = all[0];
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  return {
    type: "line", x: x0, y: y0, ...base(style),
    width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys),
    points: all.map(([x, y]) => [x - x0, y - y0]),
    roundness: style.round ? { type: 2 } : null,
  };
}

export const polygon = (points: Point[], style: Style = {}) => path(points, style, true);

export const arrow = (x1: number, y1: number, x2: number, y2: number, style: Style & { start?: string | null; end?: string | null } = {}): Skeleton => ({
  type: "arrow", x: x1, y: y1, ...base(style), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1),
  points: [[0, 0], [x2 - x1, y2 - y1]], startArrowhead: style.start ?? null, endArrowhead: style.end === undefined ? "arrow" : style.end, roundness: null,
});

/** Points along an elliptical arc, from angle a0 to a1 (radians, 0 = east, clockwise on screen). */
export function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, steps = 12): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = a0 + ((a1 - a0) * i) / steps;
    return [Math.round((cx + rx * Math.cos(angle)) * 10) / 10, Math.round((cy + ry * Math.sin(angle)) * 10) / 10] as Point;
  });
}

/** A puffy cloud outline inside the given box. */
export function cloudPoints(x: number, y: number, width: number, height: number): Point[] {
  const cx = x + width / 2;
  const cy = y + height / 2;
  const points: Point[] = [];
  const steps = 72;
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const r = 0.8 + 0.2 * Math.abs(Math.sin(t * 3.5));
    points.push([Math.round(cx + (width / 2) * r * Math.cos(t)), Math.round(cy + (height / 2) * r * Math.sin(t))]);
  }
  return points;
}

/** A cylinder (database, cache, warehouse): body, top ellipse, and the front of the bottom rim. */
export function cylinder(x: number, y: number, width: number, height: number, style: Style = {}): Skeleton[] {
  const lid = Math.min(24, height * 0.28);
  const bottom = y + height - lid / 2;
  return [
    polygon([[x, y + lid / 2], ...arc(x + width / 2, bottom, width / 2, lid / 2, Math.PI, 0, 16), [x + width, y + lid / 2]], { ...style, label: undefined }),
    ellipse(x, y, width, lid, { ...style, label: undefined }),
  ];
}

export const shape = (definition: Omit<CoreShape, "ports"> & { ports?: Point[] }): CoreShape => ({ ports: SIDES, ...definition });

/**
 * An icon with its name underneath, as a borderless box (arrows bind to it) plus the image,
 * grouped. `src` is embedded on insert (see resolveIconSources in lib/canvas.ts).
 */
export function iconBox(x: number, y: number, name: string, src: string, tag: Record<string, unknown> = {}, width = 120, height = 100): [Skeleton, Skeleton] {
  const group = `ib-${Math.random().toString(36).slice(2, 10)}`;
  return [
    { type: "rectangle", x, y, width, height, strokeColor: "transparent", backgroundColor: "transparent", fillStyle: "solid", strokeWidth: 1, roundness: null, groupIds: [group],
      label: { text: name, fontSize: 14, verticalAlign: "bottom", strokeColor: INK } },
    { type: "image", x: x + width / 2 - 26, y: y + 6, width: 52, height: 52, iconSrc: src, customData: tag, groupIds: [group] },
  ];
}
