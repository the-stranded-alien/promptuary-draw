import { describe, expect, it } from "vitest";
import { exportLibraryFile, folderNames, mergeLibraryItems, moveItem, parseLibraryFile } from "@/lib/libraryFile";
import { cleanTags, pruneSnapshots } from "@/lib/localWorkspace";

const item = (id: string, name?: string) => ({ id, status: "unpublished" as const, created: 1, elements: [{ type: "rectangle" }] as never, ...(name ? { name } : {}) });

describe("library files", () => {
  it("round-trips names and folders", () => {
    const text = exportLibraryFile([item("a", "Gateway"), item("b")], { a: { folder: "Edge" } });
    const { items, meta } = parseLibraryFile(text);
    expect(items.map((entry) => [entry.id, entry.name])).toEqual([["a", "Gateway"], ["b", undefined]]);
    expect(meta).toEqual({ a: { folder: "Edge" } });
  });

  it("reads the engine's library formats", () => {
    expect(parseLibraryFile(JSON.stringify({ type: "excalidrawlib", libraryItems: [item("x")] })).items).toHaveLength(1);
    const legacy = parseLibraryFile(JSON.stringify({ library: [[{ type: "ellipse" }], []] }));
    expect(legacy.items).toHaveLength(1);
    expect(legacy.items[0].id).toBeTruthy();
  });

  it("rejects files with nothing to import", () => {
    expect(() => parseLibraryFile("nope")).toThrow(/valid JSON/);
    expect(() => parseLibraryFile(JSON.stringify({ items: [] }))).toThrow(/No library items/);
  });

  it("merges by id and reorders", () => {
    const merged = mergeLibraryItems([item("a", "old"), item("b")], [item("a", "new"), item("c")]);
    expect(merged.items.map((entry) => entry.id)).toEqual(["a", "b", "c"]);
    expect(merged.items[0].name).toBe("new");
    expect([merged.added, merged.updated]).toEqual([1, 1]);
    expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(folderNames([item("a"), item("b"), item("c")], { a: { folder: "Zeta" }, b: { folder: "Alpha" }, c: {} })).toEqual(["Alpha", "Zeta"]);
  });
});

describe("versions and tags", () => {
  const snap = (updatedAt: number, name?: string) => ({ scene: `{"elements":[${updatedAt}]}`, updatedAt, ...(name ? { name } : {}) });

  it("keeps all named versions and the latest ten automatic ones", () => {
    const auto = Array.from({ length: 15 }, (_, index) => snap(index * 10));
    const kept = pruneSnapshots([...auto, snap(5, "Reviewed"), snap(65, "Launch")]);
    expect(kept.filter((entry) => entry.name).map((entry) => entry.name)).toEqual(["Reviewed", "Launch"]);
    expect(kept.filter((entry) => !entry.name)).toHaveLength(10);
    expect(kept.map((entry) => entry.updatedAt)).toEqual([...kept.map((entry) => entry.updatedAt)].sort((a, b) => a - b));
  });

  it("collapses duplicates, preferring the named one", () => {
    expect(pruneSnapshots([snap(1), snap(1, "Named")])).toEqual([snap(1, "Named")]);
  });

  it("normalizes tags", () => {
    expect(cleanTags([" Prod ", "prod", "Payments API", ""])).toEqual(["prod", "payments-api"]);
  });
});
