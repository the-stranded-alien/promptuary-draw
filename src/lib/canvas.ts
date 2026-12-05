// Scene helpers shared by the library, templates, and layouts. Everything that
// places content on the canvas goes through `placeSkeleton` so positioning,
// canvas style, grouping, and selection behave the same everywhere.

import { convertToExcalidrawElements, MIME_TYPES, newElementWith, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI, AppState } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import { nanoid } from "nanoid";
import { fileIdFor } from "@/lib/fileIds";
import { iconByRef, iconsForLabel } from "@/lib/cloudIcons/labelMatching";
import type { ImportShape } from "@/lib/diagramFormats";
import type { Provider, Settings } from "@/lib/preferences";
import type { CloudIcon } from "@/lib/cloudIcons";

export type ScenePoint = { x: number; y: number };
type Skeleton = Record<string, unknown> & { type: string };

// Font family ids from the editor: 5 = hand-drawn, 6 = clean sans-serif, 8 = code.
export const FONT_IDS: Record<Settings["font"], number> = { sans: 6, hand: 5, code: 8 };

/** How inserted content should look; derived from settings. */
export type InsertStyle = { roughness: number; fontFamily: number; precise: boolean; iconSize: number; labelIcons: boolean };

export const insertStyleFrom = (settings: Settings): InsertStyle => ({
  roughness: settings.canvasStyle === "sketch" ? 1 : 0,
  fontFamily: FONT_IDS[settings.font],
  precise: settings.canvasStyle === "precise",
  iconSize: settings.iconSize,
  labelIcons: settings.labelIcons,
});

/** Sets the editor's defaults for newly drawn shapes. */
export function applyCanvasDefaults(api: ExcalidrawImperativeAPI, settings: Pick<Settings, "canvasStyle" | "font" | "arrowType" | "strokeWidth">) {
  api.updateScene({
    appState: {
      currentItemRoughness: settings.canvasStyle === "sketch" ? 1 : 0,
      currentItemFontFamily: FONT_IDS[settings.font] as AppState["currentItemFontFamily"],
      currentItemArrowType: settings.arrowType,
      currentItemStrokeWidth: settings.strokeWidth,
    },
  });
}

/** Rewrites roughness, fill and font on skeletons so inserted content matches the board style. */
function styleSkeleton(skeleton: Skeleton[], style: InsertStyle): Skeleton[] {
  return skeleton.map((element) => {
    const next: Skeleton = { ...element };
    if (element.type === "image") return next;
    next.roughness = style.roughness;
    if (style.precise && element.fillStyle && element.fillStyle !== "solid" && element.backgroundColor !== "transparent") next.fillStyle = "solid";
    if (element.type === "text") next.fontFamily = style.fontFamily;
    if (element.label && typeof element.label === "object") next.label = { ...(element.label as object), fontFamily: style.fontFamily };
    return next;
  });
}

/** Converts skeletons to styled elements without adding them to the scene (used for previews). */
export function skeletonToElements(skeleton: readonly unknown[], style: InsertStyle): ExcalidrawElement[] {
  return convertToExcalidrawElements(styleSkeleton(skeleton as Skeleton[], style) as ExcalidrawElementSkeleton[], { regenerateIds: true });
}

/** Template shapes as plain skeletons (no service icons), for previews. */
export function templateSkeleton(shapes: ImportShape[]): Skeleton[] {
  return shapes.map((shape) => templateShape(shape, false));
}

export function viewportCenter(api: ExcalidrawImperativeAPI): ScenePoint {
  const appState = api.getAppState();
  return viewportCoordsToSceneCoords({
    clientX: appState.offsetLeft + appState.width / 2,
    clientY: appState.offsetTop + appState.height / 2,
  }, appState);
}

export function clientToScene(api: ExcalidrawImperativeAPI, clientX: number, clientY: number): ScenePoint {
  return viewportCoordsToSceneCoords({ clientX, clientY }, api.getAppState());
}

function bounds(elements: readonly ExcalidrawElement[]) {
  return {
    minX: Math.min(...elements.map((element) => element.x)),
    minY: Math.min(...elements.map((element) => element.y)),
    maxX: Math.max(...elements.map((element) => element.x + element.width)),
    maxY: Math.max(...elements.map((element) => element.y + element.height)),
  };
}

type PlaceOptions = {
  at?: ScenePoint;
  style: InsertStyle;
  /** Keep the inserted elements together as one group. */
  group?: boolean;
  /** Zoom to the inserted content (used for large templates). */
  reveal?: boolean;
  files?: Parameters<ExcalidrawImperativeAPI["addFiles"]>[0];
  /** Elements are inserted below existing content (used for boundaries). */
  behind?: boolean;
};

/** Converts skeletons, centers them on `at` (default: viewport center), adds and selects them. */
export function placeSkeleton(api: ExcalidrawImperativeAPI, skeleton: Skeleton[], options: PlaceOptions): ExcalidrawElement[] {
  if (!skeleton.length) return [];
  return placeElements(api, skeletonToElements(skeleton, options.style), options);
}

/** Centers converted elements on `at` (default: viewport center), adds and selects them. */
/**
 * Clicked (not dropped) items land at the viewport center. When something is already
 * there, step right along a row, then down, so repeated clicks don't stack items.
 */
function freeSpotNear(api: ExcalidrawImperativeAPI, center: ScenePoint, width: number, height: number): ScenePoint {
  const existing = api.getSceneElements().filter((element) => !element.isDeleted);
  if (!existing.length) return center;
  const gap = 32;
  const overlaps = (point: ScenePoint) => existing.some((element) =>
    element.x < point.x + width / 2 + gap / 2 && element.x + element.width > point.x - width / 2 - gap / 2
    && element.y < point.y + height / 2 + gap / 2 && element.y + element.height > point.y - height / 2 - gap / 2);
  for (let index = 0; index < 36; index += 1) {
    const point = { x: center.x + (index % 6) * (width + gap), y: center.y + Math.floor(index / 6) * (height + gap) };
    if (!overlaps(point)) return point;
  }
  return center;
}

export function placeElements(api: ExcalidrawImperativeAPI, converted: readonly ExcalidrawElement[], options: PlaceOptions): ExcalidrawElement[] {
  const box = bounds(converted);
  const target = options.at ?? freeSpotNear(api, viewportCenter(api), box.maxX - box.minX, box.maxY - box.minY);
  const dx = target.x - (box.minX + box.maxX) / 2;
  const dy = target.y - (box.minY + box.maxY) / 2;
  const groupId = options.group ? nanoid() : null;
  const placed = converted.map((element) => ({
    ...element,
    x: element.x + dx,
    y: element.y + dy,
    ...(groupId ? { groupIds: [...element.groupIds, groupId] } : {}),
  })) as ExcalidrawElement[];
  if (options.files?.length) api.addFiles(options.files);
  const scene = api.getSceneElements();
  api.updateScene({
    elements: options.behind ? [...placed, ...scene] : [...scene, ...placed],
    appState: {
        selectedElementIds: Object.fromEntries(placed.filter((element) => !("containerId" in element && element.containerId)).map((element) => [element.id, true])),
      selectedGroupIds: groupId ? { [groupId]: true } : {},
    },
    captureUpdate: "IMMEDIATELY",
  });
  if (options.reveal) api.scrollToContent(placed, { fitToContent: true, animate: true });
  return placed;
}

// ── AWS icons ────────────────────────────────────────────────────────────────

const svgCache = new Map<string, Promise<string>>();

export function loadSvgDataUrl(src: string): Promise<string> {
  let pending = svgCache.get(src);
  if (!pending) {
    pending = fetch(src).then(async (response) => {
      if (!response.ok) throw new Error("This icon could not be loaded.");
      const bytes = new TextEncoder().encode(await response.text());
      let binary = "";
      bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
      return `data:image/svg+xml;base64,${btoa(binary)}`;
    });
    pending.catch(() => svgCache.delete(src));
    svgCache.set(src, pending);
  }
  return pending;
}

/**
 * Recolors a generic (outline) pack icon by swapping its stroke color in a new copy of the SVG.
 * Brand logos and cloud icons are never recolored.
 */
export async function recolorGenericIcon(api: ExcalidrawImperativeAPI, imageId: string, color: string) {
  const image = api.getSceneElements().find((element) => element.id === imageId);
  const id = (image?.customData as { packIcon?: string } | undefined)?.packIcon;
  if (!image || image.type !== "image" || !id?.startsWith("generic:")) return false;
  const response = await fetch(`/icon-packs/generic/${id.slice("generic:".length)}.svg`);
  if (!response.ok) return false;
  const svg = (await response.text()).replace(/stroke="#343a40"/g, `stroke="${color}"`);
  const bytes = new TextEncoder().encode(svg);
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  const dataURL = `data:image/svg+xml;base64,${btoa(binary)}`;
  const fileId = fileIdFor(dataURL);
  api.addFiles([svgFile(fileId, dataURL)]);
  api.updateScene({
    elements: api.getSceneElements().map((element) => element.id === imageId ? newElementWith(element as never, { fileId, customData: { ...element.customData, iconColor: color } } as never) : element),
    captureUpdate: "IMMEDIATELY",
  });
  return true;
}

/** Width over height of an image, or 1 when it can't be measured. */
const imageRatio = (src: string) => new Promise<number>((resolve) => {
  const image = new Image();
  image.onload = () => resolve(image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1);
  image.onerror = () => resolve(1);
  image.src = src;
});

const svgFile = (id: string, dataURL: string) => ({ id: id as never, mimeType: MIME_TYPES.svg, dataURL: dataURL as never, created: Date.now() });

/** Marks an image element with the icon it shows, so it can be swapped or restyled later. */
export const iconTag = (icon: CloudIcon) => ({ cloudIcon: icon.id });

export async function insertCloudIcon(api: ExcalidrawImperativeAPI, icon: CloudIcon, style: InsertStyle, at?: ScenePoint) {
  return insertIconImage(api, icon, iconTag(icon), style, at);
}

/** Any bundled SVG icon as an image, labeled when the setting is on (or when `alwaysLabel`). */
export async function insertIconImage(api: ExcalidrawImperativeAPI, icon: { name: string; src: string }, tag: Record<string, unknown>, style: InsertStyle, at?: ScenePoint, alwaysLabel = false) {
  // Your own icons are already data URLs, and may be PNG or JPEG rather than SVG.
  const own = icon.src.startsWith("data:");
  const dataURL = own ? icon.src : await loadSvgDataUrl(icon.src);
  const fileId = fileIdFor(dataURL);
  const size = style.iconSize;
  const mimeType = own ? (icon.src.slice(5, icon.src.indexOf(";")) || MIME_TYPES.svg) : MIME_TYPES.svg;
  const files = [{ ...svgFile(fileId, dataURL), mimeType: mimeType as never }];
  // Bundled icons are square; your own keep their proportions, fitted inside the icon size.
  const ratio = own ? await imageRatio(dataURL) : 1;
  const width = ratio >= 1 ? size : Math.round(size * ratio);
  const height = ratio >= 1 ? Math.round(size / ratio) : size;
  if (!style.labelIcons && !alwaysLabel) {
    placeElements(api, skeletonToElements([{ type: "image", x: 0, y: 0, width, height, fileId, customData: tag }], style), { at, style, files });
    return;
  }
  const [image, label] = skeletonToElements([
    { type: "image", x: 0, y: 0, width, height, fileId, customData: tag },
    { type: "text", x: 0, y: height + 8, text: icon.name, customData: { cloudIconLabel: true }, fontSize: size >= 96 ? 18 : size <= 48 ? 12 : 14, textAlign: "center" },
  ], style);
  // Text is measured during conversion, so center it under the icon afterwards.
  const centeredLabel = { ...label, x: image.x + image.width / 2 - label.width / 2 } as ExcalidrawElement;
  placeElements(api, [image, centeredLabel], { at, style, group: true, files });
}

// ── Generated diagrams ───────────────────────────────────────────────────────

/** Embeds icons named by `iconSrc` on generated image skeletons. Returns the skeleton and its files. */
export async function resolveIconSources(items: Skeleton[]) {
  const sources = [...new Set(items.flatMap((item) => (typeof item.iconSrc === "string" ? [item.iconSrc] : [])))];
  const loaded = await Promise.all(sources.map(async (src) => [src, await loadSvgDataUrl(src).catch(() => null)] as const));
  const ids = new Map<string, string>();
  const files = loaded.flatMap(([src, dataURL]) => {
    if (!dataURL) return [];
    const id = nanoid();
    ids.set(src, id);
    return [svgFile(id, dataURL)];
  });
  const resolved = items.flatMap((item) => {
    if (typeof item.iconSrc !== "string") return [item];
    const { iconSrc, ...rest } = item;
    const fileId = ids.get(iconSrc as string);
    return fileId ? [{ ...rest, fileId }] : [];
  });
  return { items: resolved as Skeleton[], files };
}

/** Inserts a generated diagram at the center of the view (or `at`), selected, in one undoable step. */
export async function insertGenerated(api: ExcalidrawImperativeAPI, items: Skeleton[], style: InsertStyle, at?: ScenePoint) {
  const { items: resolved, files } = await resolveIconSources(items);
  return placeSkeleton(api, resolved, { at, style, files, reveal: true });
}

// ── Library items ────────────────────────────────────────────────────────────

export function insertLibraryElements(api: ExcalidrawImperativeAPI, elements: readonly unknown[], style: InsertStyle, at?: ScenePoint) {
  if (!elements.length) return;
  placeSkeleton(api, elements as Skeleton[], { at, style, group: elements.length > 1 });
}

// ── Templates ────────────────────────────────────────────────────────────────

const BOUNDARY_LABEL = /region|availability zone|subnet|data lake|vpc|organization|boundary|^aws cloud|resource group|virtual network|vnet|project|subscription/i;

/** One template shape as a skeleton. Boundaries get a transparent fill and a top-left label. */
function templateShape(shape: ImportShape, hasIcons: boolean): Skeleton {
  if (shape.type === "arrow" || shape.type === "line") {
    return {
      type: shape.type, x: shape.x, y: shape.y,
      points: shape.points ?? [[0, 0], [shape.width ?? 100, shape.height ?? 0]],
      strokeColor: shape.stroke ?? "#495057", endArrowhead: shape.type === "arrow" ? "arrow" : null,
      ...(shape.text ? { label: { text: shape.text, fontSize: 14 } } : {}),
    };
  }
  if (shape.type === "text") return { type: "text", x: shape.x, y: shape.y, text: shape.text ?? "", fontSize: 16 };
  if (shape.type === "rectangle" && shape.text && BOUNDARY_LABEL.test(shape.text)) {
    const dashed = /region|availability zone|spoke/i.test(shape.text);
    const color = shape.stroke && shape.stroke !== "#495057" && shape.stroke !== "#9775fa" ? shape.stroke : "#8c4fff";
    return {
      type: "rectangle", x: shape.x, y: shape.y, width: shape.width ?? 300, height: shape.height ?? 200,
      backgroundColor: "transparent", strokeColor: color, strokeWidth: 2, strokeStyle: dashed ? "dashed" : "solid", roundness: null,
      label: { text: shape.text, fontSize: 14, textAlign: "left", verticalAlign: "top", strokeColor: color },
    };
  }
  return {
    type: shape.type, x: shape.x, y: shape.y - (hasIcons ? 7 : 0),
    width: shape.width ?? 150, height: (shape.height ?? 70) + (hasIcons ? 14 : 0),
    backgroundColor: shape.fill ?? "#ffffff", strokeColor: shape.stroke ?? "#495057", fillStyle: "solid",
    ...(shape.text ? { label: { text: shape.text, fontSize: hasIcons ? 12 : 14, verticalAlign: hasIcons ? "bottom" : "middle" } } : {}),
  };
}

/** Places a starter template, decorating service boxes with their cloud icons. */
export async function insertTemplate(api: ExcalidrawImperativeAPI, shapes: ImportShape[], style: InsertStyle, at?: ScenePoint) {
  const iconsPerShape = await Promise.all(shapes.map(async (shape) => {
    if (!shape.text || shape.type === "arrow" || shape.type === "line" || shape.type === "text") return [];
    const icons = shape.icons
      ? shape.icons.map(iconByRef).filter((icon): icon is CloudIcon => Boolean(icon))
      : BOUNDARY_LABEL.test(shape.text) ? [] : iconsForLabel(shape.text);
    return Promise.all(icons.map(async (icon) => ({ icon, dataURL: await loadSvgDataUrl(icon.src) })));
  }));
  const fileIds = new Map<string, string>();
  iconsPerShape.flat().forEach(({ icon, dataURL }) => { if (!fileIds.has(icon.src)) fileIds.set(icon.src, fileIdFor(dataURL)); });
  const files = iconsPerShape.flat().filter(({ icon }, index, all) => all.findIndex((entry) => entry.icon.src === icon.src) === index)
    .map(({ icon, dataURL }) => svgFile(fileIds.get(icon.src)!, dataURL));

  const skeleton: Skeleton[] = shapes.map((shape, index) => templateShape(shape, iconsPerShape[index].length > 0));
  shapes.forEach((shape, index) => {
    const icons = iconsPerShape[index];
    const size = icons.length > 1 ? 26 : 32;
    const totalWidth = icons.length * size + (icons.length - 1) * 3;
    icons.forEach(({ icon }, iconIndex) => skeleton.push({
      type: "image", width: size, height: size, fileId: fileIds.get(icon.src)!, customData: iconTag(icon),
      x: shape.x + ((shape.width ?? 150) - totalWidth) / 2 + iconIndex * (size + 3), y: shape.y - 3,
    } as Skeleton));
  });
  placeSkeleton(api, skeleton, { at: at ?? besideExistingContent(api, shapes), style, files, reveal: true });
}

/** Puts new templates to the right of current work so nothing is covered. */
function besideExistingContent(api: ExcalidrawImperativeAPI, shapes: ImportShape[]): ScenePoint | undefined {
  const existing = api.getSceneElements().filter((element) => !element.isDeleted);
  if (!existing.length) return undefined;
  const width = Math.max(...shapes.map((shape) => shape.x + (shape.width ?? 0))) - Math.min(...shapes.map((shape) => shape.x));
  const box = bounds(existing);
  return { x: box.maxX + 160 + width / 2, y: (box.minY + box.maxY) / 2 };
}

// ── Boundaries and layouts ───────────────────────────────────────────────────

export type BoundaryPreset = { id: string; provider: Provider; name: string; width: number; height: number; color: string; dashed?: boolean };

const boundaryPresets = (provider: Provider, list: Omit<BoundaryPreset, "provider" | "id">[]): BoundaryPreset[] =>
  list.map((preset) => ({ ...preset, provider, id: `${provider}-${preset.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` }));

export const BOUNDARIES: BoundaryPreset[] = [
  ...boundaryPresets("aws", [
    { name: "AWS account", width: 760, height: 500, color: "#e7157b" },
    { name: "AWS Region", width: 760, height: 500, color: "#00a4a6", dashed: true },
    { name: "VPC", width: 650, height: 400, color: "#8c4fff" },
    { name: "Availability Zone", width: 360, height: 280, color: "#00a4a6", dashed: true },
    { name: "Public subnet", width: 300, height: 210, color: "#7aa116" },
    { name: "Private subnet", width: 300, height: 210, color: "#00a4a6" },
    { name: "Security group", width: 300, height: 210, color: "#dd344c" },
  ]),
  ...boundaryPresets("gcp", [
    { name: "Organization", width: 820, height: 540, color: "#5f6368" },
    { name: "Folder", width: 760, height: 500, color: "#fbbc04" },
    { name: "Project", width: 700, height: 460, color: "#4285f4" },
    { name: "Google Cloud region", width: 650, height: 420, color: "#34a853", dashed: true },
    { name: "Zone", width: 360, height: 280, color: "#34a853", dashed: true },
    { name: "VPC network", width: 600, height: 380, color: "#4285f4" },
    { name: "Subnet", width: 300, height: 210, color: "#ea4335" },
  ]),
  ...boundaryPresets("azure", [
    { name: "Entra tenant", width: 800, height: 520, color: "#0078d4" },
    { name: "Subscription", width: 760, height: 500, color: "#f2c811" },
    { name: "Resource group", width: 650, height: 420, color: "#0078d4", dashed: true },
    { name: "Azure region", width: 760, height: 500, color: "#50e6ff", dashed: true },
    { name: "Virtual network", width: 600, height: 380, color: "#5c2d91" },
    { name: "Subnet", width: 300, height: 210, color: "#107c10" },
    { name: "NSG", width: 300, height: 210, color: "#d13438" },
  ]),
];

const boundarySkeleton = (name: string, x: number, y: number, width: number, height: number, color: string, dashed = false): Skeleton => ({
  type: "rectangle", x, y, width, height, backgroundColor: "transparent", strokeColor: color, strokeWidth: 2,
  strokeStyle: dashed ? "dashed" : "solid", roundness: null,
  label: { text: name, fontSize: 16, textAlign: "left", verticalAlign: "top", strokeColor: color },
} as Skeleton);

/** Wraps the current selection in a boundary, or adds an empty one at `at`. */
export function insertBoundary(api: ExcalidrawImperativeAPI, preset: BoundaryPreset, style: InsertStyle, at?: ScenePoint) {
  const selectedIds = api.getAppState().selectedElementIds;
  const selected = api.getSceneElements().filter((element) => selectedIds[element.id] && !element.isDeleted);
  if (selected.length && !at) {
    const box = bounds(selected);
    const width = Math.max(240, box.maxX - box.minX + 64);
    const height = Math.max(160, box.maxY - box.minY + 88);
    placeSkeleton(api, [boundarySkeleton(preset.name, 0, 0, width, height, preset.color, preset.dashed)], {
      at: { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 - 12 }, style, behind: true,
    });
    return;
  }
  placeSkeleton(api, [boundarySkeleton(preset.name, 0, 0, preset.width, preset.height, preset.color, preset.dashed)], { at, style, behind: true });
}

export type Layout = { id: string; provider?: Provider; name: string; description: string; build: () => Skeleton[] };

export const LAYOUTS: Layout[] = [
  {
    id: "multi-az-vpc",
    provider: "aws",
    name: "AWS multi-AZ VPC",
    description: "Region, VPC, two availability zones with public and private subnets.",
    build: () => [
      boundarySkeleton("AWS Region", 0, 0, 1000, 640, "#00a4a6", true),
      boundarySkeleton("VPC · 10.0.0.0/16", 28, 48, 944, 560, "#8c4fff"),
      boundarySkeleton("Availability Zone A", 52, 104, 438, 476, "#00a4a6", true),
      boundarySkeleton("Availability Zone B", 510, 104, 438, 476, "#00a4a6", true),
      boundarySkeleton("Public subnet", 70, 160, 402, 170, "#7aa116"),
      boundarySkeleton("Private subnet", 70, 365, 402, 190, "#00a4a6"),
      boundarySkeleton("Public subnet", 528, 160, 402, 170, "#7aa116"),
      boundarySkeleton("Private subnet", 528, 365, 402, 190, "#00a4a6"),
    ],
  },
  {
    id: "gcp-project-zones",
    provider: "gcp",
    name: "Google Cloud project and zones",
    description: "Project, VPC network, and a region with two zones.",
    build: () => [
      boundarySkeleton("Project", 0, 0, 1000, 640, "#4285f4"),
      boundarySkeleton("VPC network", 28, 48, 944, 560, "#4285f4"),
      boundarySkeleton("Region · us-central1", 52, 104, 896, 476, "#34a853", true),
      boundarySkeleton("Zone a", 76, 160, 412, 396, "#34a853", true),
      boundarySkeleton("Zone b", 512, 160, 412, 396, "#34a853", true),
    ],
  },
  {
    id: "azure-hub-spoke",
    provider: "azure",
    name: "Azure hub and spoke",
    description: "Subscription with a hub VNet and two peered spoke VNets.",
    build: () => [
      boundarySkeleton("Subscription", 0, 0, 1040, 600, "#f2c811"),
      boundarySkeleton("Hub VNet · 10.0.0.0/16", 32, 56, 440, 512, "#5c2d91"),
      boundarySkeleton("GatewaySubnet", 56, 112, 392, 120, "#107c10"),
      boundarySkeleton("AzureFirewallSubnet", 56, 252, 392, 120, "#d13438"),
      boundarySkeleton("AzureBastionSubnet", 56, 392, 392, 150, "#107c10"),
      boundarySkeleton("Spoke VNet · workload A", 528, 56, 480, 240, "#5c2d91"),
      boundarySkeleton("Spoke VNet · workload B", 528, 328, 480, 240, "#5c2d91"),
    ],
  },
  {
    id: "three-tier-lanes",
    name: "Three-tier swimlanes",
    description: "Presentation, application, and data lanes.",
    build: () => [
      { name: "Presentation", color: "#3b9ca6" },
      { name: "Application services", color: "#4385bd" },
      { name: "Data", color: "#8268b6" },
    ].map((lane, index) => boundarySkeleton(lane.name, 0, index * 220, 1000, 200, lane.color)),
  },
];

export function insertLayout(api: ExcalidrawImperativeAPI, layout: Layout, style: InsertStyle, at?: ScenePoint) {
  placeSkeleton(api, layout.build(), { at, style, behind: true, reveal: !at });
}

/** A diagram starter: ungrouped, editable shapes with bound connectors (and frames where it has stages). */
export async function insertDiagram(api: ExcalidrawImperativeAPI, skeleton: Skeleton[], style: InsertStyle, at?: ScenePoint) {
  const { items, files } = await resolveIconSources(skeleton);
  placeSkeleton(api, items, { at, style, files, reveal: !at });
}

// ── Drag and drop ────────────────────────────────────────────────────────────

/** MIME type for items dragged from the library panel onto the canvas. */
export const DRAG_MIME = "application/x-forgeboard-item";
export type DragPayload =
  | { kind: "icon"; id: string }
  | { kind: "boundary"; id: string }
  | { kind: "layout"; id: string }
  | { kind: "shape"; id: string }
  | { kind: "template"; id: string }
  | { kind: "diagram"; id: string }
  | { kind: "pack-icon"; id: string };
