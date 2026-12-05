import { describe, expect, it, vi } from "vitest";

vi.mock("@excalidraw/excalidraw", () => ({
  newElementWith: (element: object, patch: object) => ({ ...element, ...patch }),
  convertToExcalidrawElements: (skeleton: { text: string }[]) => skeleton.map((entry) => ({ ...entry, width: entry.text.length * 7, height: 17 })),
  viewportCoordsToSceneCoords: vi.fn(),
  MIME_TYPES: { svg: "image/svg+xml" },
}));
vi.stubGlobal("fetch", async () => ({ ok: true, text: async () => "<svg/>" }));

const { EQUIVALENTS, describeSwap, equivalentIcon, swapProvider } = await import("@/lib/providerSwap");
const { ALL_CLOUD_ICONS, CLOUD_ICONS_BY_ID } = await import("@/lib/cloudIcons");

const find = (provider: string, name: string) => ALL_CLOUD_ICONS.find((icon) => icon.provider === provider && icon.name === name)!;

describe("equivalence table", () => {
  it("names only bundled icons", () => {
    const providers = ["aws", "gcp", "azure"] as const;
    const missing = EQUIVALENTS.flatMap((row) => row.flatMap((name, column) => name && !find(providers[column], name) ? [`${providers[column]}:${name}`] : []));
    expect(missing).toEqual([]);
  });

  it("maps between all three providers", () => {
    expect(equivalentIcon(find("aws", "Amazon EC2"), "azure")?.name).toBe("Virtual Machine");
    expect(equivalentIcon(find("azure", "Virtual Machine"), "gcp")?.name).toBe("Compute Engine");
    expect(equivalentIcon(find("gcp", "BigQuery"), "aws")?.name).toBe("Amazon Redshift");
    expect(equivalentIcon(find("aws", "Amazon OpenSearch Service"), "gcp")).toBeUndefined();
  });
});

function fakeBoard(selected: string[] = []) {
  const ec2 = find("aws", "Amazon EC2");
  const search = find("aws", "Amazon OpenSearch Service");
  const state = {
    elements: [
      { id: "img1", type: "image", fileId: "f1", groupIds: ["g1"], customData: { cloudIcon: ec2.id }, isDeleted: false },
      { id: "lbl1", type: "text", text: "Amazon EC2", x: 0, width: 70, fontSize: 14, groupIds: ["g1"], containerId: null, isDeleted: false },
      { id: "img2", type: "image", fileId: "f2", groupIds: [], customData: { cloudIcon: search.id }, isDeleted: false },
      { id: "img3", type: "image", fileId: "f3", groupIds: [], isDeleted: false },
    ] as Record<string, unknown>[],
    files: [] as unknown[],
  };
  const api = {
    getSceneElements: () => state.elements,
    getAppState: () => ({ selectedElementIds: Object.fromEntries(selected.map((id) => [id, true])) }),
    addFiles: (files: unknown[]) => state.files.push(...files),
    updateScene: ({ elements }: { elements: Record<string, unknown>[] }) => { state.elements = elements; },
  };
  return { api, state };
}

describe("swapProvider", () => {
  it("swaps tagged icons and their labels, reporting the rest", async () => {
    const { api, state } = fakeBoard();
    const result = await swapProvider(api as never, "gcp");
    expect(result).toMatchObject({ swapped: 1, unmatched: ["Amazon OpenSearch Service"], untagged: 1, scope: "board" });
    const [image, label] = state.elements;
    expect(CLOUD_ICONS_BY_ID.get((image.customData as { cloudIcon: string }).cloudIcon)?.name).toBe("Compute Engine");
    expect(image.fileId).not.toBe("f1");
    expect(label).toMatchObject({ text: "Compute Engine", width: 98, x: 35 - 49 });
    expect(state.files).toHaveLength(1);
  });

  it("only touches the selection when there is one, and names icons with no match", async () => {
    const { api, state } = fakeBoard(["img2"]);
    const result = await swapProvider(api as never, "gcp");
    expect(result).toMatchObject({ swapped: 0, unmatched: ["Amazon OpenSearch Service"], scope: "selection" });
    expect(describeSwap(result, "gcp")).toMatch(/No icons in the selection.*No Google Cloud match for Amazon OpenSearch Service/);
    expect(state.elements[1].text).toBe("Amazon EC2");
  });
});
