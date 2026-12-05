import { describe, expect, it } from "vitest";
import { dedupeFiles, fileIdFor } from "@/lib/fileIds";
import { isNewerFormat, markScene, migrateScene, SCENE_FORMAT } from "@/lib/sceneFormat";
import { parseWorkspaceBackup } from "@/lib/localWorkspace";
import { cleanMyIcons } from "@/lib/myIcons";
import { needsBackupReminder } from "@/components/studio/useDataSafety";

const DAY = 86_400_000;
const svg = (n: number) => `data:image/svg+xml;base64,${btoa(`<svg id="${n}"/>`)}`;

describe("content-addressed files", () => {
  it("gives the same bytes the same id, and different bytes different ids", () => {
    expect(fileIdFor(svg(1))).toBe(fileIdFor(svg(1)));
    expect(fileIdFor(svg(1))).not.toBe(fileIdFor(svg(2)));
  });

  it("collapses duplicate files and repoints images", () => {
    const files = { a: { id: "a", dataURL: svg(1) }, b: { id: "b", dataURL: svg(1) }, c: { id: "c", dataURL: svg(2) } };
    const elements = [{ type: "image", fileId: "a" }, { type: "image", fileId: "b" }, { type: "image", fileId: "c" }, { type: "rectangle" }];
    const result = dedupeFiles(elements, files);
    expect(Object.keys(result.files)).toEqual(["a", "c"]);
    expect(result.elements.map((element) => element.fileId)).toEqual(["a", "a", "c", undefined]);
    expect(result.removed).toBe(1);
    const unique = elements.slice(2);
    expect(dedupeFiles(unique, { c: files.c }).elements).toBe(unique);
  });
});

describe("save format", () => {
  it("migrates a 0.x scene (no marker) to the current format", () => {
    const old = { type: "excalidraw", elements: [{ type: "image", fileId: "x" }, { type: "image", fileId: "y" }], files: { x: { id: "x", dataURL: svg(1) }, y: { id: "y", dataURL: svg(1) } } };
    const scene = migrateScene(old);
    expect(scene.pdrawFormat).toBe(SCENE_FORMAT);
    expect(Object.keys(scene.files!)).toEqual(["x"]);
    expect((scene.elements as { fileId: string }[]).every((element) => element.fileId === "x")).toBe(true);
  });

  it("leaves current scenes alone and never downgrades newer ones", () => {
    const current = { pdrawFormat: SCENE_FORMAT, elements: [], files: {} };
    expect(migrateScene(current)).toEqual(current);
    expect(migrateScene({ pdrawFormat: SCENE_FORMAT + 3, elements: [] }).pdrawFormat).toBe(SCENE_FORMAT + 3);
    expect(isNewerFormat({ pdrawFormat: SCENE_FORMAT + 1 })).toBe(true);
    expect(isNewerFormat({})).toBe(false);
  });

  it("marks serialized scenes without re-parsing them", () => {
    const marked = markScene('{\n  "type": "excalidraw",\n  "elements": []\n}');
    expect(JSON.parse(marked)).toEqual({ pdrawFormat: SCENE_FORMAT, type: "excalidraw", elements: [] });
  });
});

describe("workspace backup with your icons", () => {
  const board = { name: "B", scene: JSON.stringify({ elements: [] }), updatedAt: 1 };
  const icon = { id: "mine:1", name: "Logo", src: svg(1), added: 5 };

  it("reads version 1 backups (no icons)", () => {
    const { incoming, icons } = parseWorkspaceBackup(JSON.stringify({ format: "forgeboard-workspace", version: 1, boards: [board], myIcons: [icon] }));
    expect(incoming).toHaveLength(1);
    expect(icons).toEqual([]);
  });

  it("restores valid icons from version 2 and drops bad ones", () => {
    const bad = [{ id: "x", src: svg(1) }, { id: "mine:2", src: "javascript:alert(1)" }, null, { id: "mine:3", src: `data:image/svg+xml;base64,${"A".repeat(800_000)}` }];
    const { icons } = parseWorkspaceBackup(JSON.stringify({ format: "forgeboard-workspace", version: 2, boards: [board], myIcons: [icon, ...bad] }));
    expect(icons).toEqual([icon]);
    expect(cleanMyIcons("nope")).toEqual([]);
  });

  it("rejects unknown backup versions", () => {
    expect(() => parseWorkspaceBackup(JSON.stringify({ format: "forgeboard-workspace", version: 9, boards: [board] }))).toThrow();
  });
});

describe("backup reminder", () => {
  const boards = [{ scene: "x".repeat(500) }];
  const now = 100 * DAY;
  it("waits 30 days from the last backup, or from first use", () => {
    expect(needsBackupReminder(now, boards, { lastBackup: now - 29 * DAY })).toBe(false);
    expect(needsBackupReminder(now, boards, { lastBackup: now - 31 * DAY })).toBe(true);
    expect(needsBackupReminder(now, boards, { firstSeen: now - 40 * DAY })).toBe(true);
    expect(needsBackupReminder(now, boards, {})).toBe(false);
  });
  it("stays quiet for empty boards and while snoozed", () => {
    expect(needsBackupReminder(now, [{ scene: "" }], { firstSeen: 0 })).toBe(false);
    expect(needsBackupReminder(now, boards, { firstSeen: 0, snoozeUntil: now + DAY })).toBe(false);
  });
});
