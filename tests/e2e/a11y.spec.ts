import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Promptuary Draw's own UI must have no serious or critical WCAG 2.1 AA issues.
// The drawing engine's canvas and toolbar are excluded: we theme them but don't own their markup.
async function expectAccessible(page: Page, scope?: string) {
  // Measure after opening animations finish, so colors aren't read mid-fade.
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
  let builder = new AxeBuilder({ page }).exclude(".excalidraw").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  if (scope) builder = builder.include(scope);
  const { violations } = await builder.analyze();
  const serious = violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  expect(serious.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`)).toEqual([]);
}

async function open(page: Page, theme: string) {
  await page.addInitScript((value) => { if (!localStorage.getItem("forgeboard-settings")) localStorage.setItem("forgeboard-settings", JSON.stringify({ theme: value })); }, theme);
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
}

for (const theme of ["light", "paper", "arctic", "dark", "midnight", "carbon"]) {
  test(`app shell is accessible on the ${theme} theme`, async ({ page }) => {
    await open(page, theme);
    await expectAccessible(page);
    await page.evaluate(() => document.documentElement.classList.add("high-contrast"));
    await expectAccessible(page);
  });
}

test("dialogs and the command palette are accessible", async ({ page }) => {
  await open(page, "light");

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
  for (const section of ["Appearance", "Canvas", "Library", "Features", "Storage", "App", "Versions", "About"]) {
    await page.getByRole("tab", { name: section, exact: true }).click();
    await expectAccessible(page, '[role="dialog"]');
  }
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Search or jump to…" }).click();
  await expect(page.getByRole("combobox", { name: "Search commands" })).toBeVisible();
  await expectAccessible(page, '[role="dialog"]');
  await page.getByRole("combobox", { name: "Search commands" }).fill("all boards");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Boards" })).toBeVisible();
  await expectAccessible(page, '[role="dialog"]');
  await page.keyboard.press("Escape");

  await page.keyboard.press("Meta+k");
  await page.getByRole("combobox", { name: "Search commands" }).fill("browse templates");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Templates" })).toBeVisible();
  await page.waitForTimeout(400);
  await expectAccessible(page, '[role="dialog"]');
  await page.keyboard.press("Escape");

  await page.keyboard.press("Meta+k");
  await page.getByRole("combobox", { name: "Search commands" }).fill("generate sequence");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Generate a diagram" })).toBeVisible();
  await page.waitForTimeout(600);
  await expectAccessible(page, '[role="dialog"]');
  await page.keyboard.press("Escape");

  await page.keyboard.press("Meta+f");
  await expect(page.getByRole("region", { name: "Find and replace" })).toBeVisible();
  await expectAccessible(page, '[aria-label="Find and replace"]');
  await page.getByRole("button", { name: "Close find and replace" }).click();
  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Frames" }).click();
  await expectAccessible(page, '[aria-label="Frames"]');
  await page.getByRole("button", { name: "Close frames" }).click();

  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("menuitem", { name: "PNG image…" }).click();
  await expect(page.getByRole("dialog", { name: "Export image" })).toBeVisible();
  await expectAccessible(page, '[role="dialog"]');
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("tab", { name: "Features" }).click();
  await page.getByRole("button", { name: "Replay tour" }).click();
  await expect(page.getByRole("dialog", { name: "Your library" })).toBeVisible();
  await expectAccessible(page, '[aria-labelledby="tour-title"]');
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("menuitem", { name: "Frames as PDF or ZIP…" }).click();
  await expect(page.getByRole("dialog", { name: "Export frames" })).toBeVisible();
  await expectAccessible(page, '[role="dialog"]');
});

test("the library is usable from the keyboard and announces inserts", async ({ page }) => {
  await open(page, "light");
  const search = page.getByLabel("Search the library");
  await expect(async () => {
    await page.keyboard.press("/");
    await expect(search).toBeFocused({ timeout: 500 });
  }).toPass();
  await page.keyboard.type("lambda");
  await expect(search).toHaveValue("lambda");
  await expect(page.locator('button[data-title^="AWS Lambda\\a "]')).toBeVisible();
  await expect(async () => {
    await search.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator(":focus")).toHaveAttribute("data-title", /^AWS Lambda\n/, { timeout: 1000 });
  }).toPass();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(":focus")).toHaveAttribute("data-title", /^AWS Lambda\n/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Added AWS Lambda to the board." })).toBeAttached();
});
