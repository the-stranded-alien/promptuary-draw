"use client";

// A lazily rendered thumbnail of a whole saved scene (boards and versions). Rendering
// happens in idle time and is cached; prewarmThumbs fills the cache after the app loads.

import { useEffect, useRef, useState } from "react";
import { exportToSvg, restoreElements } from "@excalidraw/excalidraw";
import type { BinaryFiles } from "@excalidraw/excalidraw/types";
import type { ThemeBase } from "@/lib/preferences";
import { whenIdle } from "@/lib/idle";
import styles from "./SceneThumb.module.css";

const cache = new Map<string, Promise<string>>();
const MAX_CACHE = 80;

function render(key: string, scene: string, theme: ThemeBase): Promise<string> {
  let pending = cache.get(key);
  if (!pending) {
    pending = whenIdle(async () => {
      const data = JSON.parse(scene) as { elements?: unknown[]; files?: BinaryFiles };
      const elements = restoreElements((data.elements ?? []) as never, null).filter((element) => !element.isDeleted);
      if (!elements.length) return "";
      const svg = await exportToSvg({
        elements,
        appState: { exportBackground: false, exportWithDarkMode: theme === "dark", viewBackgroundColor: "transparent" },
        files: data.files ?? null,
        exportPadding: 12,
        skipInliningFonts: true,
      });
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      return new XMLSerializer().serializeToString(svg);
    });
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value!);
  }
  return pending;
}

/** Renders thumbnails for these boards in idle time, so the gallery opens ready. */
export function prewarmThumbs(boards: { id: string; scene: string; updatedAt: number }[], theme: ThemeBase, limit = 12) {
  for (const board of boards.slice(0, limit)) if (board.scene) void render(`${board.id}-${board.updatedAt}|${theme}`, board.scene, theme).catch(() => undefined);
}

/** `cacheKey` must change whenever `scene` does (for example id + updatedAt). */
export function SceneThumb({ scene, cacheKey, theme, label }: { scene: string; cacheKey: string; theme: ThemeBase; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [markup, setMarkup] = useState<string | null>(null);
  const sceneRef = useRef(scene);
  useEffect(() => { sceneRef.current = scene; }, [scene]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let cancelled = false;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!sceneRef.current) { setMarkup(""); return; }
      render(`${cacheKey}|${theme}`, sceneRef.current, theme)
        .then((svg) => { if (!cancelled) setMarkup(svg); })
        .catch(() => { if (!cancelled) setMarkup(""); });
    }, { rootMargin: "120px" });
    observer.observe(node);
    return () => { cancelled = true; observer.disconnect(); };
  }, [cacheKey, theme]);

  return (
    <div ref={ref} className={styles.thumb} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-empty={markup === "" || undefined}>
      {markup === null ? <span className={styles.loading} /> : markup === "" ? <span className={styles.blank} data-label="Empty board" /> : <span className={styles.svg} dangerouslySetInnerHTML={{ __html: markup }} />}
    </div>
  );
}
