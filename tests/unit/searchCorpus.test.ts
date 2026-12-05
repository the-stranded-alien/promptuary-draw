import { describe, expect, it } from "vitest";
import { searchAllIcons } from "@/lib/librarySearch";
import tech from "@/lib/iconPacks/tech.json";
import generic from "@/lib/iconPacks/generic.json";
import kubernetes from "@/lib/iconPacks/kubernetes.json";
import type { PackIcon } from "@/lib/iconPacks";
import { SEARCH_CORPUS as FIRST } from "./fixtures/searchCorpus";
import { SEARCH_CORPUS_2 } from "./fixtures/searchCorpus2";

const SEARCH_CORPUS = [...FIRST, ...SEARCH_CORPUS_2];

const packs = [
  ...tech.map((icon) => ({ ...icon, pack: "tech" })),
  ...generic.map((icon) => ({ ...icon, pack: "generic" })),
  ...kubernetes.map((icon) => ({ ...icon, pack: "kubernetes" })),
] as PackIcon[];

describe("library search corpus", () => {
  const results = SEARCH_CORPUS.map(([query, expected]) => {
    const top = searchAllIcons(query, packs).slice(0, 3).map((hit) => hit.icon.name);
    const ok = top.some((name) => expected.some((want) => want.toLowerCase() === name.toLowerCase()));
    return { query, expected, top, ok };
  });

  it("has at least 600 queries", () => expect(SEARCH_CORPUS.length).toBeGreaterThanOrEqual(600));

  it("puts the expected item in the top 3 for at least 95% of queries", () => {
    const failures = results.filter((result) => !result.ok);
    const rate = 1 - failures.length / results.length;
    if (failures.length) console.log(failures.map((f) => `${f.query}: got ${f.top.join(" | ")}; want ${f.expected.join(" / ")}`).join("\n"));
    expect(rate).toBeGreaterThanOrEqual(0.95);
  });

  it("returns something for every query", () => {
    expect(results.filter((result) => !result.top.length).map((result) => result.query)).toEqual([]);
  });
});
