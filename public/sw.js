// Promptuary Draw's offline cache. Same-origin GET requests only; nothing leaves the browser.
//  - Pages: network first, falling back to the cached app shell when offline.
//  - Hashed build files (/_next/static): cache first; they never change.
//  - Icons, fonts, and other assets: served from cache, refreshed in the background.
// Icons are cached as they are used, so the icon packs never download in bulk.

const SHELL = "forgeboard-shell-v1";
const ASSETS = "forgeboard-assets-v1";
const MAX_ASSETS = 1500;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.add("/")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL, ASSETS]);
    for (const key of await caches.keys()) if (key.startsWith("forgeboard-") && !keep.has(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});

// The page sends the files it loaded before this worker took control, so the first visit works offline too.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-urls" || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(ASSETS);
    for (const url of event.data.urls) {
      if (typeof url !== "string" || new URL(url).origin !== self.location.origin) continue;
      if (!(await cache.match(url))) await cache.add(url).catch(() => undefined);
    }
    await trim(cache);
  })());
});

async function trim(cache) {
  const keys = await cache.keys();
  for (const request of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) await cache.delete(request);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && url.pathname === "/") (await caches.open(SHELL)).put("/", response.clone());
        return response;
      } catch {
        return (await caches.match(request)) ?? (await caches.match("/")) ?? Response.error();
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) (await caches.open(ASSETS)).put(request, response.clone());
      return response;
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(ASSETS);
    const cached = await cache.match(request);
    const refresh = fetch(request).then((response) => {
      if (response.ok) void cache.put(request, response.clone());
      return response;
    });
    if (cached) { event.waitUntil(refresh.catch(() => undefined)); return cached; }
    return refresh;
  })());
});
