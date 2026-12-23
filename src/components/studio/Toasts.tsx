"use client";

// Promptuary Draw's notifications: stacked toasts with a tone, an optional action (such as Undo),
// and a busy state for long work. A separate live region announces them to screen readers.

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "@/icons";
import styles from "./Toasts.module.css";

export type ToastTone = "info" | "success" | "error" | "busy";
export type ToastAction = { label: string; run: () => void };
export type ToastOptions = {
  tone?: ToastTone;
  action?: ToastAction;
  /** Reusing an id replaces that toast, e.g. a busy toast with its result. */
  id?: string;
  /** Milliseconds; 0 stays until closed. Busy toasts stay until replaced. */
  duration?: number;
};
export type Notify = (message: string, options?: ToastOptions) => string;

export type Toast = { id: string; message: string; tone: ToastTone; action?: ToastAction; duration: number };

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
    const duration = options.duration ?? (tone === "busy" ? 0 : tone === "error" ? 6000 : options.action ? 8000 : 3500);
    setToasts((list) => [...list.filter((toast) => toast.id !== id), { id, message, tone, action: options.action, duration }].slice(-MAX_VISIBLE));
    announce(message);
    return id;
  }, [announce]);
  return { toasts, notify, dismiss };
}

/** For components far from Studio, and for dialogs, which show the toasts themselves. */
export const ToastContext = createContext<{ toasts: Toast[]; notify: Notify; dismiss: (id: string) => void }>({ toasts: [], notify: () => "", dismiss: () => undefined });
export const useNotify = () => useContext(ToastContext).notify;

// Open dialogs. While there is one, it shows the toasts instead of the page behind it.
let openDialogs = 0;
const dialogListeners = new Set<() => void>();
const changeDialogs = (by: number) => { openDialogs += by; dialogListeners.forEach((listener) => listener()); };
const subscribeDialogs = (listener: () => void) => { dialogListeners.add(listener); return () => { dialogListeners.delete(listener); }; };

/** `inDialog`: nothing behind an open dialog can be reached, so each dialog has its own copy. */
export function Toasts({ inDialog }: { inDialog?: boolean }) {
  const { toasts, dismiss } = useContext(ToastContext);
  const dialogOpen = useSyncExternalStore(subscribeDialogs, () => openDialogs > 0, () => false);
  useEffect(() => {
    if (!inDialog) return;
    changeDialogs(1);
    return () => changeDialogs(-1);
  }, [inDialog]);
  if (!toasts.length || (!inDialog && dialogOpen)) return null;
  return (
    <section className={styles.stack} data-in-dialog={inDialog || undefined} aria-label="Notifications">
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
