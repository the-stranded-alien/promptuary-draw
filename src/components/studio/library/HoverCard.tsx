"use client";

// A larger preview of a library icon on hover: the artwork at size, its full name, where it
// comes from, and its license note. One card serves every tile; tiles describe themselves with
// data-title (first line the name) and data-src, and the card follows the hovered tile.

import { useEffect, useRef, useState } from "react";
import styles from "../LibraryPanel.module.css";

type Card = { src: string; lines: string[]; top: number; left: number };
const DELAY = 450;

export function HoverCard({ container }: { container: React.RefObject<HTMLElement | null> }) {
  const [card, setCard] = useState<Card | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const root = container.current;
    // Touch screens have no hover; the sheet layout covers the canvas anyway.
    if (!root || !window.matchMedia("(hover: hover)").matches) return;
    const hide = () => { window.clearTimeout(timer.current); setCard(null); };
    const over = (event: MouseEvent) => {
      const tile = (event.target as HTMLElement).closest<HTMLElement>("[data-title][data-src]");
      window.clearTimeout(timer.current);
      if (!tile) { setCard(null); return; }
      timer.current = window.setTimeout(() => {
        const box = tile.getBoundingClientRect();
        const panel = root.getBoundingClientRect();
        const top = Math.min(Math.max(8, box.top - 20), window.innerHeight - 236);
        setCard({ src: tile.dataset.src!, lines: tile.dataset.title!.split("\n"), top, left: panel.right + 8 });
      }, DELAY);
    };
    root.addEventListener("mouseover", over);
    root.addEventListener("mouseleave", hide);
    root.addEventListener("mousedown", hide);
    root.addEventListener("dragstart", hide);
    root.addEventListener("scroll", hide, true);
    return () => {
      window.clearTimeout(timer.current);
      root.removeEventListener("mouseover", over);
      root.removeEventListener("mouseleave", hide);
      root.removeEventListener("mousedown", hide);
      root.removeEventListener("dragstart", hide);
      root.removeEventListener("scroll", hide, true);
    };
  }, [container]);

  if (!card) return null;
  const [name, ...details] = card.lines;
  return (
    <div className={styles.hoverCard} style={{ top: card.top, left: card.left }} role="tooltip">
      <div className={styles.hoverArt}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.src} alt="" width={96} height={96} />
      </div>
      <strong>{name}</strong>
      {details.map((line) => line.split(" · ").filter((part) => part !== "click or drag to add").map((part) => <span key={part}>{part}</span>))}
      <em>Click or drag to add</em>
    </div>
  );
}
