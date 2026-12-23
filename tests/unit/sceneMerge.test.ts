import { describe, expect, it } from "vitest";
import { mergeScenes } from "@/lib/sceneMerge";

const el = (id: string, version = 1, extra: object = {}) => ({ id, version, versionNonce: version * 10, updated: version, index: `a${id}`, ...extra });
const scene = (elements: object[], extra: object = {}) => JSON.stringify({ type: "excalidraw", elements, files: {}, ...extra });
const merge = (base: object[], mine: object[], theirs: object[]) => (JSON.parse(mergeScenes(scene(base), scene(mine), scene(theirs))).elements as { id: string; version: number }[]).map((e) => `${e.id}${e.version}`);

describe("mergeScenes", () => {
  it("keeps what each tab added", () => {
    expect(merge([el("1")], [el("1"), el("2")], [el("1"), el("3")])).toEqual(["11", "21", "31"]);
  });
  it("takes the change from whichever tab made it", () => {
    expect(merge([el("1"), el("2")], [el("1", 2), el("2")], [el("1"), el("2", 3)])).toEqual(["12", "23"]);
  });
  it("lets the later change win when both edited one shape", () => {
    expect(merge([el("1")], [el("1", 2, { updated: 50 })], [el("1", 5, { updated: 40 })])).toEqual(["12"]);
  });
  it("applies a deletion, but never deletes something edited since", () => {
    expect(merge([el("1"), el("2")], [el("2")], [el("1"), el("2")])).toEqual(["21"]);
    expect(merge([el("1"), el("2")], [el("1"), el("2")], [el("2")])).toEqual(["21"]);
    expect(merge([el("1")], [el("1", 2)], [])).toEqual(["12"]);
    expect(merge([el("1")], [], [el("1", 2)])).toEqual(["12"]);
  });
  it("keeps files from both, and copes with an empty or broken starting point", () => {
    const merged = JSON.parse(mergeScenes("", scene([el("1")], { files: { a: 1 } }), scene([el("2")], { files: { b: 2 } })));
    expect(Object.keys(merged.files).sort()).toEqual(["a", "b"]);
    expect(merged.elements).toHaveLength(2);
    expect(JSON.parse(mergeScenes("{bad", scene([el("1")]), "")).elements).toHaveLength(1);
  });
});
