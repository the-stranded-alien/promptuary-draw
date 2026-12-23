"use client";

import { useEffect, useMemo, useState } from "react";
import type { DragPayload } from "@/lib/canvas";
import { ICON_PACKS, filterPackIcons, loadPack, reloadPack } from "@/lib/iconPacks";
import { MY_ICONS_EVENT } from "@/lib/myIcons";
import { MyIcons } from "./MyIcons";
import type { PackIcon, PackId } from "@/lib/iconPacks";
import { isEssential } from "@/lib/ranking";
import type { Usage } from "@/lib/ranking";
import { Chips, Empty, IconGrid, PackTile, Section } from "./parts";
import styles from "../LibraryPanel.module.css";

const PACK_KEY = "forgeboard-icon-pack";
type View = PackId | "essentials";

/** Loads packs on demand: the selected one when the tab opens, all of them once a search starts. */
export function useIconPackMatches(needle: string, active: boolean, usage?: Usage) {
  const [loaded, setLoaded] = useState<Partial<Record<PackId, PackIcon[]>>>({});
  // The studio renders only in the browser, so storage can seed the initial state.
  const [pack, setPackState] = useState<View>(() => {
    const saved = localStorage.getItem(PACK_KEY);
    return saved === "kubernetes" || saved === "generic" || saved === "tech" || saved === "mine" ? saved : "essentials";
  });
  const setPack = (next: View) => { setPackState(next); try { localStorage.setItem(PACK_KEY, next); } catch { /* blocked */ } };

  // Adding or removing your own icons reloads that pack.
  useEffect(() => {
    const changed = () => { reloadPack("mine"); setLoaded((previous) => ({ ...previous, mine: undefined })); };
    window.addEventListener(MY_ICONS_EVENT, changed);
    return () => window.removeEventListener(MY_ICONS_EVENT, changed);
  }, []);

  useEffect(() => {
    const wanted: PackId[] = needle ? ICON_PACKS.map((entry) => entry.id) : !active ? [] : pack === "essentials" ? ["tech", "generic"] : [pack];
    let cancelled = false;
    for (const id of wanted) {
      if (loaded[id]) continue;
      loadPack(id).then((icons) => { if (!cancelled) setLoaded((previous) => ({ ...previous, [id]: icons })); }).catch(() => {});
    }
    return () => { cancelled = true; };
  }, [active, loaded, needle, pack]);

  const results = useMemo(() => (needle
    ? ICON_PACKS.map((entry) => ({ pack: entry, icons: filterPackIcons(loaded[entry.id] ?? [], "all", needle, usage) })).filter((group) => group.icons.length)
    : []), [loaded, needle, usage]);
  return { pack, setPack, loaded, results, count: results.reduce((sum, group) => sum + group.icons.length, 0) };
}

export function IconsTab({ needle, query, matches, usage, onInsert }: {
  needle: string;
  query: string;
  matches: ReturnType<typeof useIconPackMatches>;
  usage: Usage;
  onInsert: (payload: DragPayload) => void;
}) {
  const { pack, setPack, loaded, results } = matches;
  const [category, setCategory] = useState("all");
  const info = pack === "essentials" ? null : ICON_PACKS.find((entry) => entry.id === pack)!;
  const icons = pack === "essentials" ? undefined : loaded[pack];
  const shown = useMemo(() => (icons ? filterPackIcons(icons, category, "", usage) : []), [category, icons, usage]);
  const essentials = useMemo(() => ({
    tech: filterPackIcons(loaded.tech ?? [], "all", "", usage).filter((icon) => isEssential(icon) && !icon.placeholder),
    generic: filterPackIcons(loaded.generic ?? [], "all", "", usage).filter(isEssential),
  }), [loaded.generic, loaded.tech, usage]);
  const tile = (icon: PackIcon) => <PackTile key={icon.id} icon={icon} onInsert={() => onInsert({ kind: "pack-icon", id: icon.id })} />;

  if (needle) {
    return (
      <>
        {results.map((group) => (
          <Section key={group.pack.id} title={group.pack.label} count={group.icons.length}>
            <IconGrid icons={group.icons} render={tile} />
          </Section>
        ))}
        {!results.length && <Empty>No icons match “{query}”.</Empty>}
        <Notice />
      </>
    );
  }

  return (
    <>
      <Chips<View> label="Icon pack" value={pack} onChange={(next) => { setPack(next); setCategory("all"); }}
        options={[{ value: "essentials", label: "Essentials" }, ...ICON_PACKS.map((entry) => ({ value: entry.id, label: entry.label }))]} />
      {info && info.categories.length > 0 && <Chips label={`${info.label} categories`} value={category} onChange={setCategory} options={[{ value: "all", label: "All" }, ...info.categories]} />}
      {pack === "essentials" ? (
        !loaded.tech || !loaded.generic ? <Empty>Loading icons…</Empty> : (
          <>
            <Section title="Common concepts" count={essentials.generic.length} action={<span className={styles.hint}>Recolorable</span>}>
              <IconGrid icons={essentials.generic} render={tile} />
            </Section>
            <Section title="Popular tech" count={essentials.tech.length}>
              <IconGrid icons={essentials.tech} render={tile} />
            </Section>
          </>
        )
      ) : pack === "mine" ? (
        <MyIcons icons={icons} tile={tile} />
      ) : (
        <>
          {!icons && <Empty>Loading {info!.label.toLowerCase()}…</Empty>}
          {icons && (
            <Section title={category === "all" ? info!.label : info!.categories.find((entry) => entry.value === category)?.label ?? category} count={shown.length}>
              <IconGrid icons={shown} render={tile} />
            </Section>
          )}
        </>
      )}
      <Notice />
    </>
  );
}

function Notice() {
  return (
    <p className={styles.attribution}>
      Tech logos are trademarks of their owners and imply no endorsement; dashed tiles are labelled placeholders for logos that aren’t bundled.
      Kubernetes icons are Apache-2.0 or CC-BY-4.0, and generic icons are Lucide (ISC). See Settings → About.
    </p>
  );
}
