// Actions for a single selected cloud icon: replace, label, resize, and swap to
// another provider. Each is one undoable step.

import { convertToExcalidrawElements, newElementWith } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement, ExcalidrawImageElement, ExcalidrawTextElement, FileId } from "@excalidraw/excalidraw/element/types";
import { nanoid } from "nanoid";
import { fileIdFor } from "@/lib/fileIds";
import type { CloudIcon } from "@/lib/cloudIcons";
import { iconTag, loadSvgDataUrl } from "@/lib/canvas";
import { identifyIcon, relabelText } from "@/lib/providerSwap";

export type IconSelection = { image: ExcalidrawImageElement; icon: CloudIcon; label?: ExcalidrawTextElement };

export const ICON_SIZES = { S: 48, M: 64, L: 96 } as const;
export type IconSize = keyof typeof ICON_SIZES;

const sharesGroup = (a: ExcalidrawElement, b: ExcalidrawElement) => a.groupIds.some((group) => b.groupIds.includes(group));

/** The label under an icon: free text in the same group that was placed as its label or reads as the icon name. */
function labelFor(image: ExcalidrawImageElement, icon: CloudIcon, elements: readonly ExcalidrawElement[]) {
  return elements.find((element): element is ExcalidrawTextElement => element.type === "text" && !element.isDeleted && !element.containerId
    && sharesGroup(element, image) && (Boolean((element.customData as { cloudIconLabel?: boolean } | undefined)?.cloudIconLabel) || element.text === icon.name));
}

/** The selected cloud icon, when the selection is one icon (with or without its label). */
export function selectedIcon(elements: readonly ExcalidrawElement[], appState: Pick<AppState, "selectedElementIds">): IconSelection | null {
  const ids = Object.keys(appState.selectedElementIds).filter((id) => appState.selectedElementIds[id]);
  if (!ids.length || ids.length > 3) return null;
  const selected = elements.filter((element) => ids.includes(element.id) && !element.isDeleted);
  const images = selected.filter((element): element is ExcalidrawImageElement => element.type === "image");
  if (images.length !== 1) return null;
  const [image] = images;
  const icon = identifyIcon(image);
  if (!icon) return null;
  if (selected.some((element) => element !== image && !sharesGroup(element, image))) return null;
  return { image, icon, label: labelFor(image, icon, elements) };
}

const labelFontSize = (size: number) => (size >= 96 ? 18 : size <= 48 ? 12 : 14);

function measureLabel(text: string, fontSize: number, fontFamily: number) {
  const [measured] = convertToExcalidrawElements([{ type: "text", x: 0, y: 0, text, fontSize, fontFamily, textAlign: "center" } as never]);
  return measured;
}

function commit(api: ExcalidrawImperativeAPI, replacements: Map<string, ExcalidrawElement>, added: ExcalidrawElement[] = [], select?: string[]) {
  const elements = api.getSceneElements().map((element) => replacements.get(element.id) ?? element);
  api.updateScene({
    elements: [...elements, ...added],
    ...(select ? { appState: { selectedElementIds: Object.fromEntries(select.map((id) => [id, true])) } } : {}),
    captureUpdate: "IMMEDIATELY",
  });
}

/** Shows a different icon in place, renaming the label when it still reads as the old icon name. */
export async function replaceIcon(api: ExcalidrawImperativeAPI, selection: IconSelection, next: CloudIcon) {
  const dataURL = await loadSvgDataUrl(next.src);
  const fileId = fileIdFor(dataURL) as FileId;
  api.addFiles([{ id: fileId, mimeType: "image/svg+xml", dataURL: dataURL as never, created: Date.now() }]);
  const replacements = new Map<string, ExcalidrawElement>();
  replacements.set(selection.image.id, newElementWith(selection.image, { fileId, status: "saved", customData: { ...selection.image.customData, ...iconTag(next) } }));
  if (selection.label && selection.label.text === selection.icon.name) replacements.set(selection.label.id, relabelText(selection.label, next.name));
  commit(api, replacements);
}

/** Removes the icon's label, or adds one under it, grouped with the icon. */
export function toggleLabel(api: ExcalidrawImperativeAPI, selection: IconSelection, fontFamily: number) {
  const { image, icon, label } = selection;
  if (label) {
    commit(api, new Map([[label.id, newElementWith(label, { isDeleted: true })]]), [], [image.id]);
    return;
  }
  const groupId = image.groupIds.at(-1) ?? nanoid();
  const groupIds = image.groupIds.length ? image.groupIds : [groupId];
  const measured = measureLabel(icon.name, labelFontSize(image.width), fontFamily);
  const text = {
    ...measured, groupIds, customData: { cloudIconLabel: true },
    x: image.x + image.width / 2 - measured.width / 2, y: image.y + image.height + 8,
  } as ExcalidrawElement;
  const replacements = new Map<string, ExcalidrawElement>();
  if (!image.groupIds.length) replacements.set(image.id, newElementWith(image, { groupIds }));
  commit(api, replacements, [text], [image.id, text.id]);
}

/** Resizes the icon around its center and moves its label to stay underneath. */
export function resizeIcon(api: ExcalidrawImperativeAPI, selection: IconSelection, size: number) {
  const { image, label } = selection;
  const centerX = image.x + image.width / 2;
  const centerY = image.y + image.height / 2;
  const scale = size / Math.max(image.width, image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const resized = newElementWith(image, { width, height, x: centerX - width / 2, y: centerY - height / 2 });
  const replacements = new Map<string, ExcalidrawElement>([[image.id, resized]]);
  if (label) {
    const fontSize = labelFontSize(size);
    const measured = measureLabel(label.text, fontSize, label.fontFamily);
    replacements.set(label.id, newElementWith(label, {
      fontSize, width: measured.width, height: measured.height,
      x: centerX - measured.width / 2, y: resized.y + height + 8,
    }));
  }
  commit(api, replacements);
}

/** The size preset closest to the icon's current size. */
export function currentSize(image: ExcalidrawImageElement): IconSize {
  const size = Math.max(image.width, image.height);
  return (Object.entries(ICON_SIZES) as [IconSize, number][]).reduce((best, entry) =>
    Math.abs(entry[1] - size) < Math.abs(ICON_SIZES[best] - size) ? entry[0] : best, "M" as IconSize);
}
