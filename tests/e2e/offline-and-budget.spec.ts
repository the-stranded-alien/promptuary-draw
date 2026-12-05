import { expect, test } from "@playwright/test";

test("works offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 15000 });
  // The first visit's files are cached in the background; wait until the engine chunks are in.
  await expect.poll(() => page.evaluate(async () => {
    const cache = await caches.open("forgeboard-assets-v1");
    const cached = new Set((await cache.keys()).map((request) => request.url));
    const loaded = performance.getEntriesByType("resource").map((entry) => entry.name).filter((url) => url.startsWith(location.origin) && /\.(js|css|svg|woff2)$/.test(url));
    return loaded.filter((url) => !cached.has(url)).length;
  }), { timeout: 20000 }).toBe(0);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".excalidraw")).toBeVisible();
  await expect(page.getByRole("button", { name: "Export" })).toBeVisible();
  // An icon shown on the first visit inserts while offline.
  await page.locator('button[data-title^="Amazon EC2\\a "]').click();
  await expect(page.getByRole("status").filter({ hasText: "Added Amazon EC2 to the board." })).toBeAttached();
  await context.setOffline(false);
});

test("stays within the first-load budget", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.waitForLoadState("networkidle");
  const load = await page.evaluate(() => {
    const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const sum = (match: (url: string) => boolean) => entries.filter((entry) => match(entry.name)).reduce((total, entry) => total + entry.decodedBodySize, 0);
    return {
      scriptBytes: sum((url) => url.endsWith(".js")),
      iconRequests: entries.filter((entry) => /\/(aws-icons|cloud-icons)\//.test(entry.name)).length,
    };
  });
  // Budgets from v0.9.0 measurements (2.93 MB of scripts, 24 icons), with headroom.
  expect(load.scriptBytes, "uncompressed JavaScript on first load").toBeLessThan(3.3 * 1024 * 1024);
  expect(load.iconRequests, "icon images fetched on first load").toBeLessThanOrEqual(40);
});
