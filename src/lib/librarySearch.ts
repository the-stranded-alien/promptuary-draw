// One ranked search across every icon catalog: the three clouds and the extra packs.
// Pure, so the search corpus test can check it; the library uses it for "Top results".

import { CLOUD_ICONS, PROVIDERS } from "@/lib/cloudIcons";
import type { CloudIcon } from "@/lib/cloudIcons";
import type { PackIcon } from "@/lib/iconPacks";
import { matchScore, searchRank } from "@/lib/ranking";
import type { Usage } from "@/lib/ranking";

export type IconHit = { kind: "icon"; icon: CloudIcon; rank: number } | { kind: "pack-icon"; icon: PackIcon; rank: number };

export function searchAllIcons(needle: string, packs: readonly PackIcon[], usage?: Usage): IconHit[] {
  if (!needle.trim()) return [];
  const hits: IconHit[] = [];
  for (const provider of PROVIDERS) {
    for (const icon of CLOUD_ICONS[provider.id]) {
      const score = matchScore(needle, icon);
      if (score !== undefined) hits.push({ kind: "icon", icon, rank: searchRank(score, icon, usage) });
    }
  }
  for (const icon of packs) {
    const score = matchScore(needle, icon);
    if (score !== undefined) hits.push({ kind: "pack-icon", icon, rank: searchRank(score, icon, usage) + (icon.placeholder ? 5_000 : 0) });
  }
  return hits.sort((a, b) => a.rank - b.rank);
}
