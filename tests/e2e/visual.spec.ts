import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import path from "node:path";

// Screenshots of key surfaces in a light and a dark theme. Update baselines on purpose with
// `npm run test:visual:update` (macOS) and `npm run test:visual:update-linux` (CI, via Docker).

async function open(page: Page, theme: "light" | "dark", extra: Record<string, unknown> = {}) {
  await page.addInitScript((settings) => localStorage.setItem("forgeboard-settings", JSON.stringify(settings)), { theme, ...extra });
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

// Things that change from run to run.
const masks = (page: Page) => [page.getByText(/^Saved/), page.locator("canvas.minimap")];

for (const theme of ["light", "dark"] as const) {
  test(`shell (${theme})`, async ({ page }) => {
    await open(page, theme);
    await expect(page).toHaveScreenshot(`shell-${theme}.png`, { mask: masks(page) });
  });

  test(`board with content (${theme})`, async ({ page }) => {
    await open(page, theme, { canvasPattern: "dots", showMinimap: true });
    await page.locator('input[type="file"][accept*=".bicep"]').setInputFiles(path.join(__dirname, "fixtures/frames.forgeboard"));
    await expect(page.getByText("Board opened").first()).toBeVisible();
    await page.getByRole("button", { name: "Dismiss notification" }).click();
    await page.keyboard.press("Shift+1");
    await page.waitForTimeout(600);
    await expect(page).toHaveScreenshot(`board-${theme}.png`, { mask: masks(page) });
  });

  test(`settings dialog (${theme})`, async ({ page }) => {
    await open(page, theme);
    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveScreenshot(`settings-${theme}.png`);
  });
}

test("export menu and command palette (light)", async ({ page }) => {
  await open(page, "light");
  await page.getByRole("button", { name: "Export" }).click();
  await expect(page.getByRole("menu")).toHaveScreenshot("export-menu.png");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search or jump to…" }).click();
  await expect(page.getByRole("dialog")).toHaveScreenshot("palette.png");
});
