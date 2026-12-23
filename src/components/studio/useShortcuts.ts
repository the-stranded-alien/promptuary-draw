"use client";

import { useEffect, useRef } from "react";

export type ShortcutHandlers = {
  onPalette: () => void;
  onLibrarySearch: () => void;
  onToggleLibrary: () => void;
  onSettings: () => void;
  onImport: () => void;
  onSaveFile: () => void;
  onCopyPng: () => void;
  onFind: () => void;
  onToggleFocus: () => void;
  onHelp: () => void;
};

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** Workspace shortcuts, handled in the capture phase so they run ahead of the editor's own. */
export function useShortcuts(handlers: ShortcutHandlers) {
  const ref = useRef(handlers);
  useEffect(() => { ref.current = handlers; });

  useEffect(() => {
    const run = (event: KeyboardEvent, action: () => void) => {
      event.preventDefault();
      event.stopPropagation();
      action();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const h = ref.current;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (mod && !event.shiftKey && !event.altKey && key === "k") return run(event, h.onPalette);
      if (isTyping(event.target)) return;
      if (mod && !event.shiftKey && !event.altKey && key === "f") return run(event, h.onFind);
      if (!mod && !event.altKey && event.key === "/") run(event, h.onLibrarySearch);
      else if (!mod && !event.altKey && event.key === "?") run(event, h.onHelp);
      else if (mod && key === "\\") run(event, h.onToggleLibrary);
      else if (mod && key === ",") run(event, h.onSettings);
      else if (mod && !event.shiftKey && !event.altKey && key === ".") run(event, h.onToggleFocus);
      else if (mod && !event.shiftKey && key === "o") run(event, h.onImport);
      else if (mod && !event.shiftKey && key === "s") run(event, h.onSaveFile);
      else if (event.shiftKey && event.altKey && event.code === "KeyC") run(event, h.onCopyPng);
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, []);
}
