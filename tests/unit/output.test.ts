import { describe, expect, it, vi } from "vitest";

vi.mock("@excalidraw/excalidraw", () => ({ newElementWith: vi.fn(), convertToExcalidrawElements: vi.fn(), viewportCoordsToSceneCoords: vi.fn(), MIME_TYPES: {} }));

const { orderedFrames, frameTitle } = await import("@/lib/frames");
const { createZip, crc32 } = await import("@/lib/zip");
const { createPdf } = await import("@/lib/pdf");
const { legendEntries } = await import("@/lib/legend");
const { ALL_CLOUD_ICONS } = await import("@/lib/cloudIcons");

const frame = (id: string, x: number, y: number, name?: string) => ({ id, type: "frame", x, y, width: 400, height: 300, isDeleted: false, name: name ?? null });

describe("frames", () => {
  it("orders frames in rows, then left to right", () => {
    const frames = [frame("c", 0, 420), frame("b", 460, 10), frame("a", 0, 0), frame("d", 460, 430)];
    expect(orderedFrames(frames as never).map((entry) => entry.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("names unnamed frames by position", () => {
    expect(frameTitle(frame("a", 0, 0, " Intro ") as never, 0)).toBe("Intro");
    expect(frameTitle(frame("a", 0, 0) as never, 2)).toBe("Frame 3");
  });
});

describe("zip", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789")).toString(16)).toBe("cbf43926");
  });

  it("writes local headers, a central directory, and the end record", () => {
    const zip = createZip([{ name: "01-a.png", data: new Uint8Array([1, 2, 3]) }, { name: "02-b.png", data: new Uint8Array([4]) }]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    const centralOffset = view.getUint32(end + 16, true);
    expect(view.getUint32(centralOffset, true)).toBe(0x02014b50);
  });
});

describe("pdf", () => {
  it("writes one page per image with a valid cross-reference table", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdf = createPdf([{ jpeg, width: 10, height: 5, widthPt: 7.5, heightPt: 3.75 }, { jpeg, width: 4, height: 4, widthPt: 3, heightPt: 3 }], "Board (draft)");
    const text = new TextDecoder("latin1").decode(pdf);
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("/Count 2");
    expect(text).toContain("/Title (Board \\(draft\\))");
    expect(text.match(/\/Subtype \/Image/g)).toHaveLength(2);
    const xref = Number(text.match(/startxref\n(\d+)/)![1]);
    expect(text.slice(xref, xref + 4)).toBe("xref");
    // Each xref offset points at its object.
    const offsets = [...text.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map((match) => Number(match[1]));
    offsets.forEach((offset, index) => expect(text.slice(offset).startsWith(`${index + 1} 0 obj`)).toBe(true));
  });
});

describe("legend", () => {
  it("lists icons once and groups connectors by style", () => {
    const lambda = ALL_CLOUD_ICONS.find((icon) => icon.name === "AWS Lambda")!;
    const gke = ALL_CLOUD_ICONS.find((icon) => icon.name === "GKE")!;
    const arrow = (id: string, strokeStyle: string, color = "#1e1e1e") => ({ id, type: "arrow", strokeStyle, strokeColor: color, startArrowhead: null, endArrowhead: "arrow", isDeleted: false });
    const legend = legendEntries([
      { id: "1", type: "image", customData: { cloudIcon: gke.id }, isDeleted: false },
      { id: "2", type: "image", customData: { cloudIcon: lambda.id }, isDeleted: false },
      { id: "3", type: "image", customData: { cloudIcon: lambda.id }, isDeleted: false },
      arrow("a", "solid"), arrow("b", "solid"), arrow("c", "dashed"), arrow("d", "solid", "#e03131"),
    ] as never);
    expect(legend.icons.map((icon) => icon.name)).toEqual(["AWS Lambda", "GKE"]);
    expect(legend.connectors.map((entry) => [entry.label, entry.count])).toEqual([
      ["Solid arrow (#1e1e1e)", 2], ["Dashed arrow", 1], ["Solid arrow (#e03131)", 1],
    ]);
  });
});
