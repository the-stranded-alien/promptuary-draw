"use client";

// A first-run tour of three short steps: library, palette, and export. It can be skipped,
// and replayed from Settings → Behavior. It never blocks the canvas.

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { X } from "@/icons";
import { Button, IconButton } from "./ui";
import styles from "./OnboardingTour.module.css";

const DONE_KEY = "forgeboard-tour-done";
export const TOUR_EVENT = "forgeboard:tour";
const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

const STEPS = [
  { target: "library", title: "Your library", body: "Cloud icons, shapes, logos, and templates. Click to add at the center, or drag onto the canvas. Press / to search." },
  { target: "palette", title: "Search everything", body: `${mod}K runs any action, finds icons and boards, and turns text into a diagram.` },
  { target: "export", title: "Share your work", body: "Export a PNG or SVG, frames as a PDF, or Mermaid and diagrams.net files. Boards save automatically in this browser." },
] as const;

/** Automated browsers (tests) don't get the tour or tips, so runs stay deterministic. */
export const isAutomated = () => typeof navigator !== "undefined" && navigator.webdriver;

type Rect = { top: number; left: number; width: number; height: number };

export function startTour() { window.dispatchEvent(new Event(TOUR_EVENT)); }

export function OnboardingTour() {
  const [step, setStep] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);

  useEffect(() => {
    const start = () => setStep(0);
    window.addEventListener(TOUR_EVENT, start);
    let timer = 0;
    try {
      if (!localStorage.getItem(DONE_KEY) && !isAutomated()) timer = window.setTimeout(start, 900);
    } catch { /* storage blocked: no tour */ }
    return () => { window.removeEventListener(TOUR_EVENT, start); window.clearTimeout(timer); };
  }, []);

  const finish = useCallback(() => {
    setStep(null);
    try { localStorage.setItem(DONE_KEY, "1"); } catch { /* ignore */ }
  }, []);

  // Find the step's target; steps whose target isn't on screen are skipped.
  useLayoutEffect(() => {
    if (step === null) return;
    const measure = () => {
      const node = document.querySelector<HTMLElement>(`[data-tour="${STEPS[step].target}"]`);
      const box = node?.getBoundingClientRect();
      if (!box || !box.width) {
        if (step < STEPS.length - 1) setStep(step + 1); else finish();
        return;
      }
      setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [finish, step]);

  useEffect(() => {
    if (step === null) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") finish(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish, step]);

  if (step === null || !rect) return null;
  const current = STEPS[step];
  const cardWidth = 300;
  // Beside a tall target (the library), below a short one (header buttons).
  const tall = rect.height > 200;
  const left = tall ? rect.left + rect.width + 14 : Math.min(Math.max(12, rect.left + rect.width / 2 - cardWidth / 2), window.innerWidth - cardWidth - 12);
  const top = tall ? Math.min(rect.top + 80, window.innerHeight - 220) : rect.top + rect.height + 12;

  return (
    <>
      <div className={styles.ring} style={{ top: rect.top - 4, left: rect.left - 4, width: rect.width + 8, height: rect.height + 8 }} aria-hidden />
      <section className={styles.card} style={{ top, left, width: cardWidth }} role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-body">
        <header>
          <span className={styles.step}>{step + 1} of {STEPS.length}</span>
          <IconButton label="Skip the tour" onClick={finish}><X size={14} /></IconButton>
        </header>
        <h2 id="tour-title">{current.title}</h2>
        <p id="tour-body">{current.body}</p>
        <footer>
          <Button size="sm" variant="ghost" onClick={finish}>Skip</Button>
          {step > 0 && <Button size="sm" variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
          <Button size="sm" variant="primary" autoFocus onClick={() => (step < STEPS.length - 1 ? setStep(step + 1) : finish())}>{step < STEPS.length - 1 ? "Next" : "Done"}</Button>
        </footer>
      </section>
    </>
  );
}
