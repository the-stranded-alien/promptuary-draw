"use client";

// Renders a small SVG preview of library content once it scrolls into view.
// Previews are cached per item, theme, and canvas style.

import { useEffect, useRef, useState } from "react";
import { exportToSvg } from "@excalidraw/excalidraw";
import { resolveIconSources, skeletonToElements } from "@/lib/canvas";
import type { Skeleton } from "@/lib/shapes/kit";
import type { InsertStyle } from "@/lib/canvas";
import type { ThemeBase } from "@/lib/preferences";
import styles from "./LibraryPanel.module.css";

const cache = new Map<string, Promise<string>>();

function render(key: string, build: () => readonly unknown[], style: InsertStyle, theme: ThemeBase): Promise<string> {
  let pending = cache.get(key);
  if (!pending) {
    pending = (async () => {
      // Icons named by iconSrc (platform templates) are embedded so the preview shows them.
      const { items, files } = await resolveIconSources(build() as Skeleton[]);
      const elements = skeletonToElements(items, style);
      const svg = await exportToSvg({
        elements,
        appState: { exportBackground: false, exportWithDarkMode: theme === "dark", viewBackgroundColor: "transparent" },
        files: files.length ? Object.fromEntries(files.map((file) => [file.id, file])) as never : null,
        exportPadding: 4,
        skipInliningFonts: true,
      });
      svg.removeAttribute("width");
      svg.removeAttribute("height");
      return new XMLSerializer().serializeToString(svg);
    })();
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}

export default function ItemPreview({ id, build, style, theme }: {
  id: string;
  build: () => readonly unknown[];
  style: InsertStyle;
  theme: ThemeBase;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [markup, setMarkup] = useState<string | null>(null);
  const buildRef = useRef(build);
  const styleRef = useRef(style);
  const styleKey = `${style.roughness}-${style.fontFamily}-${style.precise}`;
  useEffect(() => { buildRef.current = build; styleRef.current = style; }, [build, style]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let cancelled = false;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      render(`${id}|${styleKey}|${theme}`, buildRef.current, styleRef.current, theme)
        .then((svg) => { if (!cancelled) setMarkup(svg); })
        .catch(() => { if (!cancelled) setMarkup(""); });
    }, { rootMargin: "200px" });
    observer.observe(node);
    return () => { cancelled = true; observer.disconnect(); };
  }, [id, styleKey, theme]);

  return <div ref={ref} className={styles.preview} aria-hidden="true" dangerouslySetInnerHTML={markup ? { __html: markup } : undefined} />;
}
