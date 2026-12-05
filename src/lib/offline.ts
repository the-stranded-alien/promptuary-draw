// Registers the offline service worker in production builds served over HTTPS (or localhost).

/** Sends the files this page has loaded so far to the worker, which caches any it lacks. */
function shareLoadedFiles(worker: ServiceWorker | null | undefined) {
  const urls = performance.getEntriesByType("resource").map((entry) => entry.name).filter((url) => url.startsWith(location.origin));
  worker?.postMessage({ type: "cache-urls", urls });
}

export function registerOfflineCache(): void {
  if (process.env.NODE_ENV !== "production" || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const secure = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (!secure) return;
  const start = () => {
    navigator.serviceWorker.register("/sw.js").then(async () => {
      const registration = await navigator.serviceWorker.ready;
      shareLoadedFiles(registration.active);
      // Files fetched before the worker took control bypassed it; share again once it has,
      // and once more after late requests settle.
      navigator.serviceWorker.addEventListener("controllerchange", () => shareLoadedFiles(navigator.serviceWorker.controller), { once: true });
      window.setTimeout(() => shareLoadedFiles(navigator.serviceWorker.controller ?? registration.active), 4000);
    }).catch(() => { /* Offline support is optional; the app works without it. */ });
  };
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
