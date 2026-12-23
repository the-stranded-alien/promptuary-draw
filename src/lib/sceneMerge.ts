// Combines two versions of one board that were edited in different tabs, starting from the
// version both of them last had in common. Works on saved scene JSON, so it is pure and tested.

type Element = { id: string; version?: number; versionNonce?: number; updated?: number; index?: string | null; isDeleted?: boolean; [key: string]: unknown };
type Scene = { elements?: Element[]; files?: Record<string, unknown>; [key: string]: unknown };

const parse = (source: string): Scene => { try { return source ? (JSON.parse(source) as Scene) : {}; } catch { return {}; } };
const live = (scene: Scene) => new Map((scene.elements ?? []).filter((element) => !element.isDeleted).map((element) => [element.id, element]));
const same = (a: Element, b: Element) => a.version === b.version && a.versionNonce === b.versionNonce;
const newer = (a: Element, b: Element) => ((a.updated ?? 0) !== (b.updated ?? 0) ? (a.updated ?? 0) > (b.updated ?? 0) : (a.version ?? 0) >= (b.version ?? 0));

/**
 * `base` is the shared starting point, `mine` this tab, `theirs` the other one. An element changed
 * on one side takes that change; changed on both, the later one wins. An element deleted on one
 * side goes, unless the other side has edited it since: work is never lost.
 */
export function mergeScenes(base: string, mine: string, theirs: string): string {
  const baseScene = parse(base), myScene = parse(mine), theirScene = parse(theirs);
  const before = live(baseScene), my = live(myScene), their = live(theirScene);
  const merged: Element[] = [];
  for (const id of new Set([...their.keys(), ...my.keys()])) {
    const b = before.get(id), m = my.get(id), t = their.get(id);
    if (m && t) merged.push(b && same(m, b) ? t : b && same(t, b) ? m : newer(m, t) ? m : t);
    else {
      const only = (m ?? t)!;
      if (!b || !same(only, b)) merged.push(only);
    }
  }
  // Fractional indices keep the drawing order across tabs; without them, keep the order above.
  if (merged.every((element) => typeof element.index === "string")) {
    merged.sort((a, b) => (a.index! < b.index! ? -1 : a.index! > b.index! ? 1 : a.id < b.id ? -1 : 1));
  }
  return JSON.stringify({ ...theirScene, ...myScene, elements: merged, files: { ...theirScene.files, ...myScene.files } });
}
