"use client";

// Drag (or arrow keys) to resize the library; double-click resets it.

import { useRef } from "react";
import { LIBRARY_MAX, LIBRARY_MIN } from "./useLayout";
import styles from "./Studio.module.css";

export function ResizeHandle({ width, onResize }: { width: number | null; onResize: (width: number | null) => void }) {
  const start = useRef<{ x: number; width: number } | null>(null);
  const current = () => width ?? (document.querySelector("[data-tour=library]") as HTMLElement | null)?.offsetWidth ?? 328;
  return (
    <div
      className={styles.resize}
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize library"
      aria-valuemin={LIBRARY_MIN}
      aria-valuemax={LIBRARY_MAX}
      aria-valuenow={Math.round(current())}
      tabIndex={0}
      data-tooltip="Drag to resize. Double-click to reset."
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); start.current = { x: event.clientX, width: current() }; }}
      onPointerMove={(event) => { if (start.current) onResize(start.current.width + event.clientX - start.current.x); }}
      onPointerUp={() => { start.current = null; }}
      onDoubleClick={() => onResize(null)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); onResize(current() + (event.key === "ArrowRight" ? 16 : -16)); }
        if (event.key === "Home") onResize(LIBRARY_MIN);
        if (event.key === "End") onResize(LIBRARY_MAX);
      }}
    />
  );
}
