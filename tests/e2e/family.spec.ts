import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// What every Promptuary app promises: nothing lost between tabs, undo for deletes, one backup
// file, Help on "?", no requests to other sites, and a page that fits small screens.

/** The title carries the board's name once the boards have loaded. */
const ready = (page: Page) => expect(page).toHaveTitle(/ · Draw$/);
const count = (page: Page) => page.evaluate(async () => {
  const id = localStorage.getItem("forgeboard-active-board")!;
  const db = await new Promise<IDBDatabase>((resolve) => { const r = indexedDB.open("forgeboard-workspace"); r.onsuccess = () => resolve(r.result); });
  const board = await new Promise<{ scene: string }>((resolve) => { const r = db.transaction("boards").objectStore("boards").get(id); r.onsuccess = () => resolve(r.result); });
  db.close();
  return board?.scene ? (JSON.parse(board.scene).elements as { type: string }[]).filter((element) => element.type === "rectangle").length : 0;
});
async function rectangle(page: Page, x: number, y: number) {
  await page.keyboard.press("Escape");
  await page.keyboard.press("r");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y + 60, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.press("Escape");
}
/** The canvas takes the focus back when a board has loaded, which closes a menu opened in that moment. */
const boardMenu = (page: Page, board: string, item: string) => expect(async () => {
  await page.getByRole("button", { name: board }).click({ timeout: 1000 });
  await page.getByRole("menuitem", { name: item, exact: true }).click({ timeout: 1000 });
}).toPass();
const undo = (page: Page) => page.getByRole("region", { name: "Notifications" }).getByRole("button", { name: "Undo" }).first().click();

test("a board open in two tabs keeps the changes from both", async ({ page, context }) => {
  await page.goto("/"); await ready(page);
  const other = await context.newPage();
  await other.goto("/"); await ready(other);
  await rectangle(page, 600, 300);
  await expect.poll(() => count(page)).toBe(1);
  await rectangle(other, 800, 300);
  await expect.poll(() => count(other)).toBe(2);
  // Both at the same moment.
  await Promise.all([rectangle(page, 600, 450), rectangle(other, 800, 450)]);
  await expect.poll(() => count(page)).toBe(4);
  await page.waitForTimeout(1200);
  expect(await count(page)).toBe(4);
  // Undo in one tab takes back its own shape only.
  await page.bringToFront();
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => count(page)).toBe(3);
  await page.reload(); await ready(page);
  await page.waitForTimeout(800);
  expect(await count(page)).toBe(3);
});

test("settings follow in the other tab", async ({ page, context }) => {
  await page.goto("/"); await ready(page);
  const other = await context.newPage();
  await other.goto("/"); await ready(other);
  await other.getByRole("button", { name: "Settings", exact: true }).click();
  await other.getByRole("radio", { name: "Midnight" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "midnight");
});

test("deleting a board, a version, and every board can be undone", async ({ page }) => {
  await page.goto("/"); await ready(page);
  await rectangle(page, 600, 300);
  await expect.poll(() => count(page)).toBe(1);
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox", { name: "Search commands" }).fill("version history");
  await page.keyboard.press("Enter");
  await page.getByLabel("Version name").fill("Before");
  await page.getByRole("button", { name: "Save version" }).click();
  await page.getByRole("button", { name: /^Before/ }).click();
  await page.getByRole("button", { name: "Delete this version" }).click();
  await expect(page.getByRole("button", { name: /^Before/ })).toHaveCount(0);
  await undo(page);
  await expect(page.getByRole("button", { name: /^Before/ })).toBeVisible();
  await page.keyboard.press("Escape");

  await boardMenu(page, "My first board", "New board");
  await expect(page).toHaveTitle("Untitled board 2 · Draw");
  await boardMenu(page, "Untitled board 2", "My first board");
  await expect(page).toHaveTitle("My first board · Draw");
  await boardMenu(page, "My first board", "Delete board");
  await expect(page).toHaveTitle("Untitled board 2 · Draw");
  await undo(page);
  await expect(page).toHaveTitle("My first board · Draw");
  await expect.poll(() => count(page)).toBe(1);

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("tab", { name: "Storage" }).click();
  await page.getByRole("button", { name: "Delete all…" }).click();
  await page.getByRole("button", { name: "Delete 2 boards" }).click();
  await expect(page.getByText("1 board on this device")).toBeVisible();
  await expect.poll(() => count(page)).toBe(0);
  await undo(page);
  await expect(page.getByText(/^[23] boards on this device/)).toBeVisible();
  await expect.poll(() => count(page)).toBe(1);
});

test("backs up to one file and restores it as copies", async ({ page }) => {
  await page.goto("/"); await ready(page);
  await rectangle(page, 600, 300);
  await expect.poll(() => count(page)).toBe(1);
  await page.keyboard.press("ControlOrMeta+,");
  await page.getByRole("tab", { name: "Storage" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Back up" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^promptuary-draw-backup-\d{4}-\d\d-\d\d\.json$/);
  await expect(page.getByText(/^Last backup: /)).toBeVisible();
  await page.locator('input[type="file"][accept=".json,application/json"]').last().setInputFiles(await file.path());
  await expect(page).toHaveTitle("Imported · My first board · Draw");
  await expect(page.getByText("2 boards on this device")).toBeVisible();
});

test("Help opens with ?, and AI features can be hidden", async ({ page }) => {
  await page.goto("/"); await ready(page);
  await page.keyboard.press("?");
  await expect(page.getByRole("region", { name: "Help" })).toBeVisible();
  await page.getByRole("button", { name: "Close help" }).click();
  await page.getByRole("button", { name: "More actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Draft with on-device AI" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("tab", { name: "Features" }).click();
  await page.getByRole("switch", { name: "Hide AI features" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "More actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Find and replace" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /AI/ })).toHaveCount(0);
});

test("someone from an earlier version keeps their boards and theme, and sees what's new once", async ({ page }) => {
  await page.goto("/favicon.svg");
  await page.evaluate(async () => {
    const scene = JSON.stringify({ type: "excalidraw", version: 2, elements: [{ id: "a", type: "rectangle", x: 0, y: 0, width: 80, height: 60, angle: 0, strokeColor: "#000000", backgroundColor: "transparent", fillStyle: "solid", strokeWidth: 2, strokeStyle: "solid", roughness: 0, opacity: 100, groupIds: [], frameId: null, roundness: null, seed: 1, version: 3, versionNonce: 5, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false }], appState: {}, files: {} });
    const db = await new Promise<IDBDatabase>((resolve) => { const r = indexedDB.open("forgeboard-workspace", 1); r.onupgradeneeded = () => r.result.createObjectStore("boards", { keyPath: "id" }); r.onsuccess = () => resolve(r.result); });
    await new Promise<void>((resolve) => { const t = db.transaction("boards", "readwrite"); t.objectStore("boards").put({ id: "board-old", name: "Payments", scene, updatedAt: 1 }); t.oncomplete = () => resolve(); });
    db.close();
    localStorage.setItem("forgeboard-active-board", "board-old");
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/"); await ready(page);
  await expect(page).toHaveTitle("Payments · Draw");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await count(page)).toBe(1);
  await expect(page.getByRole("heading", { name: /What’s new in/ })).toBeVisible();
  await page.reload(); await ready(page);
  await expect(page).toHaveTitle("Payments · Draw");
  await expect(page.getByRole("heading", { name: /What’s new in/ })).toHaveCount(0);
});

test("asks no other site for anything, and logs no errors", async ({ page }) => {
  const outside: string[] = [], errors: string[] = [];
  page.on("request", (request) => { if (!request.url().startsWith("http://localhost") && /^https?:/.test(request.url())) outside.push(request.url()); });
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/"); await ready(page);
  await rectangle(page, 600, 300);
  await page.keyboard.press("t");
  await page.mouse.click(700, 500);
  await page.keyboard.type("你好");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 900, 1100, 1280, 1440]) {
  test(`the header fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/"); await ready(page);
    const problems = await page.evaluate(() => {
      const found: string[] = [];
      if (document.documentElement.scrollWidth > innerWidth) found.push("the page scrolls sideways");
      const items = [...document.querySelectorAll("header button, header a")].map((item) => ({ name: item.getAttribute("aria-label") ?? item.textContent, box: item.getBoundingClientRect() })).filter(({ box }) => box.width > 0);
      items.forEach((a, i) => {
        if (a.box.right > innerWidth + 0.5 || a.box.left < 0) found.push(`${a.name} is off screen`);
        for (const next of items.slice(i + 1)) if (a.box.right > next.box.left + 1 && a.box.top < next.box.bottom && next.box.top < a.box.bottom) found.push(`${a.name} is over ${next.name}`);
      });
      return found;
    });
    expect(problems).toEqual([]);
  });
}
