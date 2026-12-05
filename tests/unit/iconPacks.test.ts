import { describe, expect, it } from "vitest";
import { ICON_PACKS, filterPackIcons, loadPack, packOf } from "@/lib/iconPacks";

describe("icon packs", () => {
  it("loads every pack with unique ids and known categories", async () => {
    const seen = new Set<string>();
    for (const pack of ICON_PACKS.filter((entry) => entry.id !== "mine")) {
      const icons = await loadPack(pack.id);
      expect(icons.length, pack.id).toBeGreaterThan(30);
      const categories = new Set(pack.categories.map((entry) => entry.value));
      for (const icon of icons) {
        expect(seen.has(icon.id), icon.id).toBe(false);
        seen.add(icon.id);
        expect(packOf(icon.id)).toBe(pack.id);
        expect(categories.has(icon.category), `${icon.id} ${icon.category}`).toBe(true);
        expect(icon.src.startsWith(`/icon-packs/${pack.id}/`), icon.src).toBe(true);
      }
    }
  });

  it("covers AI labs and their APIs, with placeholders where no logo is bundled", async () => {
    const tech = await loadPack("tech");
    const names = (category: string) => filterPackIcons(tech, category, "").map((icon) => icon.name);
    expect(names("ai")).toEqual(expect.arrayContaining(["Anthropic", "Claude", "Google Gemini", "Hugging Face", "OpenAI", "Cohere", "xAI", "Pinecone", "Mistral AI"]));
    expect(tech.find((icon) => icon.name === "Arize")?.placeholder).toBe(true);
    expect(tech.find((icon) => icon.name === "xAI")?.placeholder).toBeUndefined();
    expect(tech.find((icon) => icon.name === "OpenAI")?.placeholder).toBeUndefined();
    expect(tech.length).toBeGreaterThan(1700);
    expect(tech.filter((icon) => icon.placeholder).length).toBeLessThanOrEqual(8);
    for (const name of ["Apache Kafka", "Apache Spark", "Apache Airflow", "PostgreSQL", "Prometheus", "Datadog", "Kubernetes", "Argo"]) expect(tech.map((icon) => icon.name), name).toContain(name);
    expect(tech.find((icon) => icon.name === "Anthropic")?.placeholder).toBeUndefined();
  });

  it("never bundles non-commercial or no-derivatives logo artwork", async () => {
    for (const icon of await loadPack("tech")) expect(icon.license ?? "", icon.id).not.toMatch(/-(NC|ND)\b/);
  });

  it("ranks exact and prefix name matches first", async () => {
    const tech = await loadPack("tech");
    expect(filterPackIcons(tech, "all", "redis")[0].name).toBe("Redis");
    const kubernetes = await loadPack("kubernetes");
    expect(filterPackIcons(kubernetes, "all", "pod")[0].name).toBe("Pod");
    expect(filterPackIcons(tech, "databases", "kafka")).toEqual([]);
  });
});

describe("my icons", () => {
  it("names icons from their file names and loads as an empty pack without storage", async () => {
    const { nameFromFile } = await import("@/lib/myIcons");
    expect(nameFromFile("acme-billing_v2.svg")).toBe("Acme billing v2");
    expect(nameFromFile(".svg")).toBe("Icon");
    expect(packOf("mine:abc")).toBe("mine");
    expect(await loadPack("mine")).toEqual([]);
  });
});
