import { describe, expect, it } from "vitest";
import { findMatches, replaceText } from "@/lib/findMatches";
import { orderedFrames } from "@/lib/frames";

const el = (id: string, extra: Record<string, unknown>) => ({ id, type: "text", x: 0, y: 0, width: 10, height: 10, isDeleted: false, groupIds: [], ...extra }) as never;

describe("find and replace", () => {
  const scene = [
    el("b", { y: 200, text: "orders-svc", originalText: "orders-svc" }),
    el("a", { y: 10, text: "Orders-svc calls\npayments", originalText: "Orders-svc calls payments" }),
    el("f", { type: "frame", y: 5, name: "orders-svc flow" }),
    el("gone", { text: "orders-svc", originalText: "orders-svc", isDeleted: true }),
  ];
  it("finds labels and frame names in reading order, ignoring deleted ones", () => {
    expect(findMatches(scene, "orders-svc", { matchCase: false, wholeWord: false }).map((match) => match.id)).toEqual(["f", "a", "b"]);
    expect(findMatches(scene, "orders-svc", { matchCase: true, wholeWord: false }).map((match) => match.id)).toEqual(["f", "b"]);
  });
  it("respects whole words and treats the query literally", () => {
    expect(findMatches(scene, "orders", { matchCase: false, wholeWord: true })).toHaveLength(3);
    expect(findMatches(scene, "order", { matchCase: false, wholeWord: true })).toHaveLength(0);
    expect(findMatches([el("x", { text: "a.b", originalText: "a.b" })], ".", { matchCase: false, wholeWord: false })[0].count).toBe(1);
  });
  it("replaces every occurrence, literally", () => {
    expect(replaceText("a-svc and A-svc", "a-svc", "$1 b", { matchCase: false, wholeWord: false })).toBe("$1 b and $1 b");
  });
});

describe("frame order", () => {
  it("puts frames with a set order first, then the rest in reading order", () => {
    const frame = (id: string, x: number, y: number, order?: number) => el(id, { type: "frame", x, y, width: 100, height: 100, ...(order === undefined ? {} : { customData: { frameOrder: order } }) });
    const frames = orderedFrames([frame("a", 0, 0), frame("b", 200, 0, 1), frame("c", 0, 300), frame("d", 400, 0, 0)]);
    expect(frames.map((entry) => entry.id)).toEqual(["d", "b", "a", "c"]);
  });
});
