"use client";

// Promptuary Draw's notifications: stacked toasts with a tone, an optional action (such as Undo),
// and a busy state for long work. A separate live region announces them to screen readers.

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "@/icons";
import styles from "./Toasts.module.css";

export type ToastTone = "info" | "success" | "error" | "busy";
export type ToastAction = { label: string; run: () => void };
export type ToastOptions = {
  tone?: ToastTone;
  action?: ToastAction;
  /** Reusing an id replaces that toast, e.g. a busy toast with its result. */
  id?: string;
  /** Milliseconds; busy toasts stay until replaced. */
  duration?: number;
};
export type Notify = (message: string, options?: ToastOptions) => string;

type Toast = { id: string; message: string; tone: ToastTone; action?: ToastAction; duration: number };

const MAX_VISIBLE = 3;
let counter = 0;

/** Clicks the engine's own undo button, so the action shares its history. */
export function undoLastChange() {
  document.querySelector<HTMLButtonElement>('.excalidraw [data-testid="button-undo"]')?.click();
}

export function useToasts(announce: (message: string) => void) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: string) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);
  const notify = useCallback<Notify>((message, options = {}) => {
    const id = options.id ?? `toast-${++counter}`;
    const tone = options.tone ?? "info";
    const duration = options.duration ?? (tone === "busy" ? 0 : tone === "error" ? 6000 : options.action ? 6000 : 3500);
    setToasts((list) => [...list.filter((toast) => toast.id !== id), { id, message, tone, action: options.action, duration }].slice(-MAX_VISIBLE));
    announce(message);
    return id;
  }, [announce]);
  return { toasts, notify, dismiss };
}

export function Toasts({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: string) => void }) {
  if (!toasts.length) return null;
  return (
    <section className={styles.stack} aria-label="Notifications">
      {toasts.map((toast) => <ToastCard key={toast.id} toast={toast} dismiss={dismiss} />)}
    </section>
  );
}

const ICONS: Record<ToastTone, React.ReactNode> = {
  info: <Info size={16} />,
  success: <CheckCircle2 size={16} />,
  error: <AlertCircle size={16} />,
  busy: <Loader2 size={16} className={styles.spin} />,
};

function ToastCard({ toast, dismiss }: { toast: Toast; dismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!toast.duration || paused) return;
    timer.current = window.setTimeout(() => dismiss(toast.id), toast.duration);
    return () => window.clearTimeout(timer.current);
  }, [dismiss, paused, toast.duration, toast.id, toast.message]);
  return (
    <div
      className={styles.toast}
      data-tone={toast.tone}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className={styles.icon} aria-hidden>{ICONS[toast.tone]}</span>
      <p className={styles.message}>{toast.message}</p>
      {toast.action && (
        <button type="button" className={styles.action} onClick={() => { toast.action!.run(); dismiss(toast.id); }}>{toast.action.label}</button>
      )}
      {toast.tone !== "busy" && <button type="button" className={styles.close} onClick={() => dismiss(toast.id)} aria-label="Dismiss notification"><X size={14} /></button>}
    </div>
  );
}
