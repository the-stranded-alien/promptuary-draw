"use client";

// Workspace layout: library width and open state are remembered between visits.
// Focus mode hides the header and library until it's turned off (Esc or the exit button).

import { useCallback, useEffect, useState } from "react";

const KEY = "forgeboard-layout";
export const LIBRARY_MIN = 260;
export const LIBRARY_MAX = 520;
type Saved = { libraryOpen?: boolean; libraryWidth?: number };

function read(): Saved {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Saved; } catch { return {}; }
}
/** Phones and touch tablets show the library as a bottom sheet that starts closed. */
export const SHEET_QUERY = "(max-width: 720px), (max-width: 1100px) and (pointer: coarse)";
export const isSheet = () => typeof window !== "undefined" && window.matchMedia(SHEET_QUERY).matches;
const clamp = (width: number) => Math.round(Math.min(LIBRARY_MAX, Math.max(LIBRARY_MIN, width)));

export function useLayout(openOnStart: boolean) {
  const [libraryOpen, setLibraryOpen] = useState(() => !isSheet() && (read().libraryOpen ?? openOnStart));
  const [libraryWidth, setWidth] = useState<number | null>(() => { const saved = read().libraryWidth; return saved ? clamp(saved) : null; });
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    // Only desktop layouts record the open state; closing the sheet on a phone shouldn't hide it on desktop.
    if (isSheet()) return;
    try { localStorage.setItem(KEY, JSON.stringify({ libraryOpen, libraryWidth: libraryWidth ?? undefined })); } catch { /* storage full or blocked */ }
  }, [libraryOpen, libraryWidth]);

  const setLibraryWidth = useCallback((width: number | null) => setWidth(width === null ? null : clamp(width)), []);
  return { libraryOpen, setLibraryOpen, libraryWidth, setLibraryWidth, focus, setFocus };
}
