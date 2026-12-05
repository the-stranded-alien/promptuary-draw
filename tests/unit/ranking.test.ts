import { describe, expect, it } from "vitest";
import { CLOUD_ICONS, CLOUD_ICONS_BY_ID } from "@/lib/cloudIcons";
import { CLOUD_ESSENTIALS, GENERIC_ESSENTIALS, TECH_POPULAR, byImportance, importance, matchScore, techPosition } from "@/lib/ranking";
import tech from "@/lib/iconPacks/tech.json";
import generic from "@/lib/iconPacks/generic.json";

describe("importance ranking", () => {
  it("lists only Essentials that exist", () => {
    for (const ids of Object.values(CLOUD_ESSENTIALS)) expect(ids.filter((id) => !CLOUD_ICONS_BY_ID.has(id))).toEqual([]);
    const genericIds = new Set(generic.map((icon) => icon.id));
    expect(GENERIC_ESSENTIALS.filter((id) => !genericIds.has(id))).toEqual([]);
  });

  it("resolves most popular tech brands to a bundled logo", () => {
    const resolved = new Set(tech.map((icon) => techPosition(icon.id, icon.name)).filter((position) => position !== undefined));
    // The 40 Essentials must all resolve; a few Popular names wait for the coverage batches.
    expect([...Array(40).keys()].filter((position) => !resolved.has(position)).map((position) => TECH_POPULAR[position])).toEqual([]);
    expect(resolved.size).toBeGreaterThan(TECH_POPULAR.length * 0.75);
  });

  it("puts essential services before the rest, never A–Z", () => {
    const sorted = byImportance(CLOUD_ICONS.aws);
    expect(sorted[0].name).toBe("AWS Lambda");
    expect(sorted.slice(0, 5).map((icon) => icon.name)).toContain("Amazon Simple Storage Service");
    const techSorted = byImportance(tech);
    expect(techSorted[0].name).toBe("PostgreSQL");
    expect(importance({ id: "tech:dotnet", name: ".NET" })).toBeGreaterThan(importance({ id: "tech:docker", name: "Docker" }));
  });

  it("lets usage lift an item within its tier", () => {
    const icons = CLOUD_ICONS.aws.filter((icon) => icon.category === "Analytics");
    const last = byImportance(icons).at(-1)!;
    expect(byImportance(icons, { [last.id]: 20 }).indexOf(last)).toBeLessThan(icons.length - 1);
  });

  it("scores exact names, aliases, and prefixes above loose matches", () => {
    expect(matchScore("postgres", { name: "PostgreSQL" })).toBe(1);
    expect(matchScore("lambda", { name: "AWS Lambda" })).toBe(0);
    expect(matchScore("s3", { name: "Amazon Simple Storage Service", aliases: ["s3"] })).toBe(1);
    expect(matchScore("vue", { name: "Storybook", keywords: "storybook react vue" })).toBe(3);
    expect(matchScore("kafka", { name: "PostgreSQL" })).toBeUndefined();
  });
});
