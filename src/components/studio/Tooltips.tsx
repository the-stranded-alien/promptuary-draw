"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Tooltips.module.css";

type Tip = { text: string; x: number; y: number; below: boolean };

const DELAY = 450;

/**
 * One tooltip layer for the whole app (brand rule: no native title tooltips).
 * Any element with data-tooltip shows it on hover after a short delay, and at
 * once on keyboard focus. Library tiles (data-tile) use their hover card instead.
 * The element keeps its own aria-label, so the tooltip is visual only.
 */
export function Tooltips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef<number>(0);
  const current = useRef<Element | null>(null);

  useEffect(() => {
    const hide = () => { window.clearTimeout(timer.current); current.current = null; setTip(null); };
    const show = (el: Element) => {
      const text = el.getAttribute("data-tooltip");
      if (!text) return;
      const rect = el.getBoundingClientRect();
      const below = rect.top < 56;
      setTip({ text, x: Math.min(Math.max(rect.left + rect.width / 2, 80), window.innerWidth - 80), y: below ? rect.bottom + 8 : rect.top - 8, below });
    };
    const target = (event: Event) => {
      const el = (event.target as Element | null)?.closest?.("[data-tooltip]");
      return el && (el.hasAttribute("data-plain-tooltip") || !el.closest("[data-tile]")) ? el : null;
    };
    const onOver = (event: PointerEvent) => {
      const el = target(event);
      if (el === current.current) return;
      hide();
      if (!el || event.pointerType === "touch") return;
      current.current = el;
      timer.current = window.setTimeout(() => show(el), DELAY);
    };
    const onFocus = (event: FocusEvent) => {
      const el = target(event);
      if (!el || !(el as HTMLElement).matches(":focus-visible")) return;
      current.current = el;
      show(el);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") hide(); };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", hide);
    document.addEventListener("pointerdown", hide, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, true);
    return () => {
      hide();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", hide, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, true);
    };
  }, []);

  if (!tip) return null;
  return (
    <div className={styles.tip} data-below={tip.below || undefined} style={{ left: tip.x, top: tip.y }} aria-hidden="true">
      {tip.text}
    </div>
  );
}
