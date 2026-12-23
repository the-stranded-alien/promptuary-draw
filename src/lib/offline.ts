"use client";
// The offline copy, the notice after an update, and installing.
import { useSyncExternalStore } from "react";
import { PREF_KEYS, readPref, writePref } from "@/lib/preferences";
import { APP_VERSION } from "@/lib/releases";

/** Sends the files this page has loaded so far to the worker, which caches any it lacks. */
function shareLoadedFiles(worker: ServiceWorker | null | undefined) {
  const urls = performance.getEntriesByType("resource").map((entry) => entry.name).filter((url) => url.startsWith(location.origin));
  worker?.postMessage({ type: "cache-urls", urls });
}

/** Registers the service worker in production builds. `onUpdate` runs when a newer version has taken over this tab. */
export function registerOfflineCache(onUpdate: () => void): void {
  if (process.env.NODE_ENV !== "production" || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  if (!window.isSecureContext) return;
  const start = () => {
    const first = !navigator.serviceWorker.controller;
    let told = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      shareLoadedFiles(navigator.serviceWorker.controller);
      if (first || told) return;
      told = true;
      onUpdate();
    });
    navigator.serviceWorker.register("/sw.js").then(async (registration) => {
      document.addEventListener("visibilitychange", () => { if (!document.hidden) registration.update().catch(() => undefined); });
      const ready = await navigator.serviceWorker.ready;
      shareLoadedFiles(ready.active);
      // Once more after late requests settle: files fetched before the worker took control bypassed it.
      window.setTimeout(() => shareLoadedFiles(navigator.serviceWorker.controller ?? ready.active), 4000);
    }).catch(() => { /* Offline support is optional; the app works without it. */ });
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}

/**
 * Whether this visit is the first one after an update. Worked out once, when the page loads,
 * because React may run a first render twice. People from before 1.0.0-rc.2 have boards but no version.
 */
export const isUpdate = (() => {
  if (typeof window === "undefined") return false;
  const last = readPref(PREF_KEYS.lastVersion);
  const known = last !== null || readPref(PREF_KEYS.activeBoard) !== null;
  if (last !== APP_VERSION) writePref(PREF_KEYS.lastVersion, APP_VERSION);
  return known && last !== APP_VERSION;
})();

type InstallState = "installed" | "available" | "unavailable";
interface InstallPrompt extends Event { prompt(): Promise<unknown> }
let prompt: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
if (typeof window !== "undefined") {
  installed = window.matchMedia("(display-mode: standalone)").matches;
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); prompt = event as InstallPrompt; tell(); });
  window.addEventListener("appinstalled", () => { installed = true; prompt = null; tell(); });
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const state = (): InstallState => (installed ? "installed" : prompt ? "available" : "unavailable");
export const useInstall = () => useSyncExternalStore(subscribe, state, () => "unavailable" as const);
export async function install() {
  const ask = prompt;
  if (!ask) return;
  prompt = null;
  await ask.prompt();
  tell();
}
