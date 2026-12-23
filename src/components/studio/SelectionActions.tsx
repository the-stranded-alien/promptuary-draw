"use client";

// The contextual toolbar for everything but cloud icons (those have IconActions):
//   one shape:  quick connect handles, convert, add a note, number the flow
//   several:    tidy (auto-layout), wrap in a boundary, save to the library
//   one frame:  present from here, export frames, rename

import { useEffect, useRef, useState } from "react";
import { BookmarkPlus, Circle, Diamond, FileStack, ListOrdered, Play, Plus, Square, SquareDashed, StickyNote, Type, Wind, Workflow } from "@/icons";
import { newElementWith, sceneCoordsToViewportCoords } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement, ExcalidrawFrameElement } from "@excalidraw/excalidraw/element/types";
import { autoLayout, LAYOUT_MODES, layoutUnits } from "@/lib/autoLayout";
import type { LayoutMode } from "@/lib/autoLayout";
import { BOUNDARIES, insertBoundary, recolorGenericIcon } from "@/lib/canvas";
import type { InsertStyle } from "@/lib/canvas";
import { PROVIDERS } from "@/lib/cloudIcons";
import { selectedIcon } from "@/lib/iconActions";
import { addNote, CONNECTABLE, connectCopy, convertShape, SIDES } from "@/lib/quickConnect";
import type { Side } from "@/lib/quickConnect";
import { numberFlow } from "@/lib/steps";
import { defaultFlow, FLOW_DIRECTIONS, FLOW_PATTERNS, FLOW_SPEEDS, flowOf, withFlow } from "@/lib/flow";
import type { Flow } from "@/lib/flow";
import { Menu, MenuCheckItem, MenuItem, MenuLabel, MenuSeparator } from "./ui";
import styles from "./IconActions.module.css";
import own from "./SelectionActions.module.css";
import type { Notify, ToastAction } from "./Toasts";

type Kind =
  | { kind: "shape"; element: ExcalidrawElement }
  | { kind: "multiple"; count: number }
  | { kind: "frame"; frame: ExcalidrawFrameElement }
  | { kind: "generic-icon"; element: ExcalidrawElement }
  | { kind: "arrows"; arrows: ExcalidrawElement[] };
type Anchor = Kind & { left: number; top: number; bottom: number; right: number; x: number };

const TIPS: Record<Kind["kind"], string> = {
  shape: "Tip: click a + handle to add a connected shape on that side.",
  multiple: "Tip: Tidy lays out the selection, and Wrap draws a boundary around it.",
  frame: "Tip: frames are slides. Reorder them in More → Frames, or present from this one.",
  "generic-icon": "Tip: outline icons can take any colour from this toolbar.",
  arrows: "Tip: Flow animates an arrow. Turn on View → Play animations to preview it, or present.",
};
const TIPS_KEY = "forgeboard-tips-seen";

/** Shows each tip once per browser (never under automation, so test runs stay deterministic). */
const ICON_COLORS: [string, string][] = [["Ink", "#343a40"], ["Blue", "#1971c2"], ["Teal", "#0c8599"], ["Green", "#2f9e44"], ["Orange", "#e8590c"], ["Red", "#e03131"], ["Violet", "#7048e8"]];

function tipOnce(kind: Kind["kind"], notify: Notify) {
  if (typeof navigator !== "undefined" && navigator.webdriver) return;
  try {
    const seen: string[] = JSON.parse(localStorage.getItem(TIPS_KEY) ?? "[]");
    if (seen.includes(kind)) return;
    localStorage.setItem(TIPS_KEY, JSON.stringify([...seen, kind]));
    notify(TIPS[kind], { id: `tip-${kind}` });
  } catch { /* storage blocked: no tips */ }
}

function classify(elements: readonly ExcalidrawElement[], appState: AppState): Kind | null {
  const selected = elements.filter((element) => appState.selectedElementIds[element.id] && !element.isDeleted);
  if (!selected.length || selectedIcon(elements, appState)) return null;
  const core = selected.filter((element) => !(element.type === "text" && element.containerId));
  const generic = core.find((element) => element.type === "image" && String((element.customData as { packIcon?: string } | undefined)?.packIcon ?? "").startsWith("generic:"));
  if (generic && core.length <= 2 && core.every((element) => element === generic || element.type === "text")) return { kind: "generic-icon", element: generic };
  if (core.every((element) => element.type === "arrow")) return { kind: "arrows", arrows: core };
  if (core.length === 1 && core[0].type === "frame") return { kind: "frame", frame: core[0] as ExcalidrawFrameElement };
  if (core.length === 1 && CONNECTABLE.has(core[0].type) && !core[0].groupIds.length) return { kind: "shape", element: core[0] };
  const units = layoutUnits(selected).units.length;
  return units >= 2 ? { kind: "multiple", count: units } : null;
}

export function SelectionActions({ api, insertStyle, notify, undoAction, onPresent, onExportFrame, onSaveSelection, onFlowSet }: {
  api: ExcalidrawImperativeAPI;
  insertStyle: InsertStyle;
  notify: Notify;
  undoAction: ToastAction;
  onPresent: (frameId?: string) => void;
  onExportFrame: (frameId: string) => void;
  onSaveSelection: () => void;
  /** Called after a flow is set, so the caller can switch the animation preview on. */
  onFlowSet?: () => void;
}) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [renaming, setRenaming] = useState(false);
  const key = useRef("");
  const notifyRef = useRef(notify);
  useEffect(() => { notifyRef.current = notify; }, [notify]);

  useEffect(() => api.onChange((elements, appState) => {
    const busy = appState.selectedElementsAreBeingDragged || appState.isResizing || appState.isRotating
      || appState.editingTextElement || appState.newElement || appState.activeTool.type !== "selection" || appState.viewModeEnabled;
    const kind = busy ? null : classify(elements, appState);
    if (!kind) {
      if (key.current) { key.current = ""; setAnchor(null); setRenaming(false); }
      return;
    }
    const parts = elements.filter((element) => appState.selectedElementIds[element.id] && !element.isDeleted);
    const minX = Math.min(...parts.map((part) => part.x));
    const maxX = Math.max(...parts.map((part) => part.x + part.width));
    const minY = Math.min(...parts.map((part) => part.y));
    const maxY = Math.max(...parts.map((part) => part.y + part.height));
    const topLeft = sceneCoordsToViewportCoords({ sceneX: minX, sceneY: minY }, appState);
    const bottomRight = sceneCoordsToViewportCoords({ sceneX: maxX, sceneY: maxY }, appState);
    const next = `${kind.kind}:${parts.map((part) => `${part.id}.${part.version}`).join(",")}:${Math.round(topLeft.x)}:${Math.round(topLeft.y)}:${Math.round(bottomRight.x)}:${Math.round(bottomRight.y)}`;
    if (next === key.current) return;
    if (!key.current.startsWith(`${kind.kind}:`)) { setRenaming(false); tipOnce(kind.kind, notifyRef.current); }
    key.current = next;
    setAnchor({ ...kind, left: topLeft.x, top: topLeft.y, right: bottomRight.x, bottom: bottomRight.y, x: (topLeft.x + bottomRight.x) / 2 });
  }), [api]);

  if (!anchor) return null;
  const above = anchor.top - 70 > 64;
  // Keep the bar inside the window; it is centered on `left`.
  const half = anchor.kind === "frame" ? 190 : anchor.kind === "multiple" ? 120 : anchor.kind === "arrows" ? 50 : 180;
  const clampedX = Math.min(Math.max(anchor.x, half + 8), (typeof window === "undefined" ? 1e6 : window.innerWidth) - half - 8);
  const barStyle = { left: clampedX, top: above ? anchor.top - (anchor.kind === "shape" ? 40 : 14) : anchor.bottom + (anchor.kind === "shape" ? 40 : 14) };

  const tidy = async (mode: LayoutMode) => {
    try {
      const count = await autoLayout(api, mode, "selection");
      notify(count ? `Tidied ${count} items (${LAYOUT_MODES.find((entry) => entry.value === mode)?.label.toLowerCase()}).` : "Select at least two items to tidy.", count ? { tone: "success", action: undoAction } : {});
    } catch (error) {
      notify(error instanceof Error ? error.message : "Couldn't tidy the selection.", { tone: "error" });
    }
  };

  const currentFlow = anchor.kind === "arrows" ? flowOf(anchor.arrows[0]) : null;
  const applyFlow = (patch: Partial<Flow> | null) => {
    if (anchor.kind !== "arrows") return;
    const ids = new Set(anchor.arrows.map((arrow) => arrow.id));
    api.updateScene({
      elements: api.getSceneElements().map((element) => (ids.has(element.id)
        ? newElementWith(element, { customData: withFlow(element, patch === null ? null : { ...(flowOf(element) ?? defaultFlow(element)), ...patch }) })
        : element)),
      captureUpdate: "IMMEDIATELY",
    });
    if (patch) onFlowSet?.();
  };
  const option = <T extends string>(label: string, selected: boolean, value: T, onPick: (value: T) => void) => (
    <MenuCheckItem key={value} checked={selected} onCheckedChange={() => onPick(value)}>{label}</MenuCheckItem>
  );

  const handle = (side: Side) => {
    const offset = 22;
    const midX = (anchor.left + anchor.right) / 2;
    const midY = (anchor.top + anchor.bottom) / 2;
    const position = side === "up" ? { left: midX, top: anchor.top - offset } : side === "down" ? { left: midX, top: anchor.bottom + offset }
      : side === "left" ? { left: anchor.left - offset, top: midY } : { left: anchor.right + offset, top: midY };
    return (
      <button key={side} type="button" className={own.handle} style={position} aria-label={`Add a connected shape ${side === "up" ? "above" : side === "down" ? "below" : `to the ${side}`}`}
        data-tooltip="Add a connected shape" onPointerDown={(event) => event.stopPropagation()}
        onClick={() => anchor.kind === "shape" && connectCopy(api, anchor.element, side, insertStyle)}>
        <Plus size={12} strokeWidth={2.5} />
      </button>
    );
  };

  return (
    <>
      {anchor.kind === "shape" && SIDES.map(handle)}
      <div className={styles.bar} role="toolbar" aria-label="Selection actions" style={barStyle} data-placement={above ? "above" : "below"} onPointerDown={(event) => event.stopPropagation()}>
        {anchor.kind === "shape" && (
          <>
            {([["rectangle", Square, "Rectangle"], ["ellipse", Circle, "Ellipse"], ["diamond", Diamond, "Diamond"]] as const).map(([type, Icon, label]) => (
              <button key={type} type="button" className={styles.action} aria-pressed={anchor.element.type === type} data-tooltip={`Convert to ${label.toLowerCase()}`} aria-label={`Convert to ${label.toLowerCase()}`}
                onClick={() => convertShape(api, anchor.element, type)}><Icon size={14} /></button>
            ))}
            <span className={styles.divider} aria-hidden />
            <button type="button" className={styles.action} onClick={() => addNote(api, anchor.element, insertStyle)} data-tooltip="Add a note beside this shape"><StickyNote size={14} /><span>Note</span></button>
            <button type="button" className={styles.action} data-tooltip="Number every shape reachable from here along arrows"
              onClick={() => { const count = numberFlow(api, anchor.element, insertStyle); notify(`Numbered ${count} step${count === 1 ? "" : "s"} from here.`, { action: undoAction }); }}>
              <ListOrdered size={14} /><span>Number flow</span>
            </button>
          </>
        )}
        {anchor.kind === "arrows" && (
          <Menu align="start" width={230} trigger={<button type="button" className={styles.action} aria-pressed={Boolean(currentFlow)} data-tooltip="Animate the flow along this arrow"><Wind size={14} /><span>{currentFlow ? "Flow on" : "Flow"}</span></button>}>
            <MenuLabel>Pattern</MenuLabel>
            {FLOW_PATTERNS.map((entry) => option(entry.label, currentFlow?.pattern === entry.id, entry.id, (pattern) => applyFlow({ pattern })))}
            <MenuSeparator />
            <MenuLabel>Speed</MenuLabel>
            {FLOW_SPEEDS.map((entry) => option(entry.label, (currentFlow?.speed ?? "") === entry.id, entry.id, (speed) => applyFlow({ speed })))}
            <MenuSeparator />
            <MenuLabel>Direction</MenuLabel>
            {FLOW_DIRECTIONS.map((entry) => option(entry.label, (currentFlow?.direction ?? "") === entry.id, entry.id, (direction) => applyFlow({ direction })))}
            <MenuSeparator />
            <MenuLabel>Colour</MenuLabel>
            {option("Arrow's own colour", currentFlow?.color === "own", "own", (color) => applyFlow({ color }))}
            {option("Accent", currentFlow?.color === "accent", "accent", (color) => applyFlow({ color }))}
            <MenuSeparator />
            <MenuItem onSelect={() => applyFlow(null)} disabled={!currentFlow}>No flow</MenuItem>
          </Menu>
        )}
        {anchor.kind === "generic-icon" && (
          <>
            <span className={own.colorLabel}>Colour</span>
            {ICON_COLORS.map(([name, color]) => (
              <button key={color} type="button" className={own.swatch} style={{ background: color }} data-tooltip={name} aria-label={`Colour the icon ${name.toLowerCase()}`}
                aria-pressed={((anchor.element.customData as { iconColor?: string } | undefined)?.iconColor ?? "#343a40") === color}
                onClick={() => void recolorGenericIcon(api, anchor.element.id, color)} />
            ))}
          </>
        )}
        {anchor.kind === "multiple" && (
          <>
            <Menu align="start" width={200} trigger={<button type="button" className={styles.action} data-tooltip="Auto-layout the selection"><Workflow size={14} /><span>Tidy</span></button>}>
              <MenuLabel>Auto-layout {anchor.count} items</MenuLabel>
              {LAYOUT_MODES.map((mode) => <MenuItem key={mode.value} onSelect={() => void tidy(mode.value)}>{mode.label}</MenuItem>)}
            </Menu>
            <Menu align="start" width={240} trigger={<button type="button" className={styles.action} data-tooltip="Draw a boundary around the selection"><SquareDashed size={14} /><span>Wrap</span></button>}>
              {PROVIDERS.map((provider) => (
                <div key={provider.id}>
                  <MenuLabel>{provider.label}</MenuLabel>
                  {BOUNDARIES.filter((preset) => preset.provider === provider.id).map((preset) => (
                    <MenuItem key={preset.id} onSelect={() => insertBoundary(api, preset, insertStyle)}>{preset.name}</MenuItem>
                  ))}
                </div>
              ))}
            </Menu>
            <span className={styles.divider} aria-hidden />
            <button type="button" className={styles.action} onClick={onSaveSelection} data-tooltip="Save the selection to your library"><BookmarkPlus size={14} /><span>Save</span></button>
          </>
        )}
        {anchor.kind === "frame" && (renaming ? (
          <input
            className={own.rename}
            autoFocus
            defaultValue={anchor.frame.name ?? ""}
            aria-label="Frame name"
            onKeyDown={(event) => {
              if (event.key === "Escape") setRenaming(false);
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            onBlur={(event) => {
              const name = event.target.value.trim();
              if (name && name !== anchor.frame.name) {
                api.updateScene({ elements: api.getSceneElements().map((element) => (element.id === anchor.frame.id ? newElementWith(anchor.frame, { name }) : element)), captureUpdate: "IMMEDIATELY" });
              }
              setRenaming(false);
            }}
          />
        ) : (
          <>
            <button type="button" className={styles.action} onClick={() => onPresent(anchor.frame.id)} data-tooltip="Present, starting at this frame"><Play size={14} /><span>Present from here</span></button>
            <button type="button" className={styles.action} onClick={() => onExportFrame(anchor.frame.id)} data-tooltip="Export this frame as an image"><FileStack size={14} /><span>Export</span></button>
            <button type="button" className={styles.action} onClick={() => setRenaming(true)} data-tooltip="Rename this frame"><Type size={14} /><span>Rename</span></button>
          </>
        ))}
      </div>
    </>
  );
}
