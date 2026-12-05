import { describe, expect, it } from "vitest";
import { STARTER_TEMPLATES } from "@/lib/starterTemplates";
import { iconByRef } from "@/lib/cloudIcons/labelMatching";

describe("cloud starters", () => {
  it("name only icons that exist in the bundled catalogs", () => {
    const missing = STARTER_TEMPLATES.flatMap((template) => template.shapes.flatMap((shape) => (shape.icons ?? []).filter((ref) => !iconByRef(ref)).map((ref) => `${template.id}: ${ref}`)));
    expect(missing).toEqual([]);
  });
  it("have unique ids and cover each cloud", () => {
    expect(new Set(STARTER_TEMPLATES.map((template) => template.id)).size).toBe(STARTER_TEMPLATES.length);
    for (const provider of ["aws", "gcp", "azure"]) expect(STARTER_TEMPLATES.filter((template) => template.provider === provider).length, provider).toBeGreaterThanOrEqual(9);
  });
});
