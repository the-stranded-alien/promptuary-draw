import { describe, expect, it } from "vitest";
import { mergePreference, parseWorkspaceBackup } from "@/lib/localWorkspace";

const scene = JSON.stringify({ type: "excalidraw", elements: [] });
const backup = (boards: unknown[], extra: object = {}) => JSON.stringify({ format: "forgeboard-workspace", version: 1, boards, ...extra });

describe("parseWorkspaceBackup", () => {
  it("imports boards as renamed copies with new ids", () => {
    const { incoming } = parseWorkspaceBackup(backup([{ id: "old", name: "Payments", scene, updatedAt: 1 }]));
    expect(incoming).toHaveLength(1);
    expect(incoming[0].name).toBe("Imported · Payments");
    expect(incoming[0].id).not.toBe("old");
  });

  it("drops invalid snapshots but keeps the board", () => {
    const { incoming } = parseWorkspaceBackup(backup([{ name: "A", scene, snapshots: [{ scene: "{bad", updatedAt: 2 }, { scene, updatedAt: 3 }] }]));
    expect(incoming[0].snapshots).toHaveLength(1);
  });

  it("rejects files that aren't backups", () => {
    expect(() => parseWorkspaceBackup("not json")).toThrow(/not valid/);
    expect(() => parseWorkspaceBackup(JSON.stringify({ format: "other" }))).toThrow(/format marker/);
    expect(() => parseWorkspaceBackup(backup([{ name: "A", scene: "{}" }]))).toThrow(/unsupported scene/);
  });
});

describe("mergePreference", () => {
  it("unions favorites without duplicates", () => {
    const merged = mergePreference("forgeboard-favorite-aws-icons", JSON.stringify(["a", "b"]), JSON.stringify(["b", "c"]));
    expect(JSON.parse(merged!)).toEqual(["a", "b", "c"]);
  });

  it("adds saved styles without dropping the ones here, and keeps the higher use counts", () => {
    const styles = mergePreference("forgeboard-custom-styles", JSON.stringify({ presets: [{ id: "a" }], kits: [] }), JSON.stringify({ presets: [{ id: "b" }], kits: [{ id: "k" }] }));
    expect(JSON.parse(styles!)).toEqual({ presets: [{ id: "a" }, { id: "b" }], kits: [{ id: "k" }] });
    expect(mergePreference("forgeboard-custom-styles", "{bad", "{}")).toBeNull();
    expect(JSON.parse(mergePreference("forgeboard-usage", '{"x":2,"y":1}', '{"x":5}')!)).toEqual({ x: 5, y: 1 });
  });

  it("caps recents at 24", () => {
    const many = JSON.stringify(Array.from({ length: 30 }, (_, index) => `icon-${index}`));
    expect(JSON.parse(mergePreference("forgeboard-recent-aws-icons", many, "[]")!)).toHaveLength(24);
  });

  it("merges saved library items by id", () => {
    const merged = mergePreference("forgeboard-library-items", JSON.stringify([{ id: "x", v: 2 }, { id: "y" }]), JSON.stringify([{ id: "x", v: 1 }, { id: "z" }]));
    expect(JSON.parse(merged!)).toEqual([{ id: "x", v: 2 }, { id: "z" }, { id: "y" }]);
  });

  it("ignores malformed values and replaces other keys", () => {
    expect(mergePreference("forgeboard-favorite-aws-icons", "{bad", "[]")).toBeNull();
    expect(mergePreference("forgeboard-settings", "{\"theme\":\"dark\"}", "{}")).toBe("{\"theme\":\"dark\"}");
  });
});
