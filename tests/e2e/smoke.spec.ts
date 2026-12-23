import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import path from "node:path";

/** Live elements on the active board, read from the board's local copy written on every save. */
async function elementCount(page: Page) {
  return page.evaluate(() => {
    const id = localStorage.getItem("forgeboard-active-board") ?? "board-default";
    const raw = localStorage.getItem(`forgeboard-backup-${id}`);
    if (!raw) return 0;
    return (JSON.parse(raw).elements as { isDeleted?: boolean }[]).filter((element) => !element.isDeleted).length;
  });
}

async function openApp(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Search or jump to…" })).toBeVisible();
  await expect(page.locator(".excalidraw")).toBeVisible();
  return errors;
}

test.describe("Promptuary Draw smoke", () => {
  test("loads without errors or engine branding", async ({ page }) => {
    const errors = await openApp(page);
    await expect(page.getByText("Start your diagram")).toBeVisible();
    const visibleText = await page.locator("body").innerText();
    expect(visibleText.toLowerCase()).not.toContain("excalidraw");
    expect(errors).toEqual([]);
  });

  test("inserts an icon from every provider", async ({ page }) => {
    await openApp(page);
    for (const [provider, query] of [["AWS", "lambda"], ["Google Cloud", "bigquery"], ["Azure", "cosmos"]] as const) {
      await page.getByRole("radio", { name: provider, exact: true }).click();
      const before = await elementCount(page);
      await page.getByLabel("Search the library").fill(query);
      await page.locator(`button[data-title*="${provider === "AWS" ? "AWS ·" : provider + " ·"}"]`).first().click();
      await expect.poll(() => elementCount(page)).toBeGreaterThan(before);
      await page.getByLabel("Search the library").fill("");
    }
    await expect(page.getByText("Start your diagram")).toBeHidden();
  });

  test("inserts tech logos and Kubernetes icons from the Icons tab", async ({ page }) => {
    await openApp(page);
    await page.getByRole("tab", { name: "Icons" }).click();
    await expect(page.getByRole("heading", { name: /^Common concepts/ })).toBeVisible();
    await page.getByRole("radio", { name: "Tech logos" }).click();
    await page.getByRole("radio", { name: "AI & ML" }).click();
    await page.locator('button[data-title^="Anthropic"]').click();
    await expect.poll(() => elementCount(page)).toBeGreaterThan(0);
    const before = await elementCount(page);
    await page.getByRole("radio", { name: "Kubernetes" }).click();
    await page.locator('button[data-title^="Deployment"]').click();
    await expect.poll(() => elementCount(page)).toBeGreaterThan(before);
    await page.getByLabel("Search the library").fill("arize");
    await expect(page.locator('button[data-title^="Arize"][data-placeholder]').first()).toBeVisible();
    await page.getByLabel("Search the library").fill("xai");
    await expect(page.locator('button[data-title^="xAI"]:not([data-placeholder])').first()).toBeVisible();
  });

  test("finds core shapes by keyword and toggles classic shapes", async ({ page }) => {
    await openApp(page);
    await page.getByRole("tab", { name: "Shapes" }).click();
    await page.getByLabel("Search the library").fill("redis");
    await expect(page.locator('button[data-tooltip^="Cache:"]')).toBeVisible();
    await page.locator('button[data-tooltip^="Cache:"]').click();
    await expect.poll(() => elementCount(page)).toBeGreaterThan(2);
    await page.getByLabel("Search the library").fill("");
    await expect(page.getByRole("heading", { name: /^C4 model/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^Classic ·/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Show classic shapes" }).click();
    await expect(page.getByRole("heading", { name: /^Classic ·/ }).first()).toBeVisible();
    await page.getByRole("button", { name: "Hide them" }).click();
    await expect(page.getByRole("heading", { name: /^Classic ·/ })).toHaveCount(0);
  });

  test("uses templates from the gallery on this board and a new one", async ({ page }) => {
    await openApp(page);
    await page.keyboard.press("Meta+k");
    await page.keyboard.type("browse templates");
    await page.keyboard.press("Enter");
    const gallery = page.getByRole("dialog", { name: "Templates" });
    await gallery.getByLabel("Search templates").fill("c4");
    await gallery.getByRole("button", { name: "Use C4 model on this board" }).click();
    await expect(gallery).toBeHidden();
    await expect.poll(() => elementCount(page)).toBeGreaterThan(30);
    await page.keyboard.press("Meta+k");
    await page.getByRole("combobox", { name: "Search commands" }).fill("browse templates");
    await page.keyboard.press("Enter");
    await gallery.getByRole("button", { name: /^Software design/ }).click();
    await gallery.getByRole("button", { name: "Use Sequence diagram in a new board" }).click();
    await expect(page.getByRole("button", { name: /Sequence diagram/ }).first()).toBeVisible();
    await expect.poll(() => elementCount(page)).toBeGreaterThan(10);
  });

  test("searches every tab at once, and suggests another tab when one has nothing", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("swimlane");
    await expect(page.getByRole("tab", { name: /^All/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: /^Templates/ })).toBeVisible();
    await page.getByRole("tab", { name: /^Cloud/ }).click();
    const suggestion = page.getByRole("button", { name: /^Show \d+ in (Templates|Shapes)$/ });
    const target = (await suggestion.textContent())!.endsWith("Templates") ? /^Templates/ : /^Shapes/;
    await suggestion.click();
    await expect(page.getByRole("tab", { name: target })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText(/Swimlane process|Pool with lanes/).first()).toBeVisible();
  });

  test("applies a style preset to the selection", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("lambda");
    await page.locator('button[data-title^="AWS Lambda"]').first().click();
    await expect.poll(() => elementCount(page)).toBeGreaterThan(0);
    await page.getByRole("tab", { name: "Styles" }).click();
    await page.getByLabel("Search the library").fill("");
    await expect(page.getByText("Click a style to apply it to the selection.")).toBeVisible();
    await page.locator('button[data-tooltip^="Blueprint: apply"]').click();
    await expect(page.getByRole("status").getByText(/Applied “Blueprint”/)).toBeVisible();
  });

  test("runs commands from the palette and switches theme", async ({ page }) => {
    await openApp(page);
    await page.keyboard.press("ControlOrMeta+k");
    const input = page.getByRole("combobox", { name: "Search commands" });
    await input.fill("theme midnight");
    await input.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "midnight");
    await expect(page.locator("html")).toHaveAttribute("data-base", "dark");

    await page.keyboard.press("ControlOrMeta+k");
    await input.fill("template serverless api");
    await input.press("Enter");
    await expect.poll(() => elementCount(page)).toBeGreaterThan(10);
  });

  test("keeps the board after a reload", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("s3");
    await page.locator(`button[data-title^="Amazon Simple Storage Service"]`).filter({ hasNotText: "Glacier" }).first().click();
    await expect.poll(() => elementCount(page)).toBe(2);
    await page.waitForTimeout(600);
    await page.reload();
    await expect(page.locator(".excalidraw")).toBeVisible();
    await expect(page.getByText("Start your diagram")).toBeHidden();
    await expect.poll(() => elementCount(page)).toBe(2);
  });

  test("exports SVG", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("lambda");
    await page.locator('button[data-title^="AWS Lambda"]').first().click();
    await expect.poll(() => elementCount(page)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Export" }).click();
    await page.getByRole("menuitem", { name: "SVG image…" }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("dialog", { name: "Export image" }).getByRole("button", { name: "Download SVG" }).click();
    expect((await download).suggestedFilename()).toMatch(/\.svg$/);
  });

  test("imports Azure Terraform with icons", async ({ page }) => {
    await openApp(page);
    const terraform = [
      'resource "azurerm_resource_group" "main" {', '  name = "rg"', "}", "",
      'resource "azurerm_linux_web_app" "web" {', "  resource_group_name = azurerm_resource_group.main.name", "}", "",
    ].join("\n");
    await page.locator('input[type="file"][accept*=".bicep"]').setInputFiles({ name: "main.tf", mimeType: "text/plain", buffer: Buffer.from(terraform) });
    await expect(page.getByRole("status").getByText(/Imported 2 Terraform resources/)).toBeVisible();
    const images = () => page.evaluate(() => {
      const id = localStorage.getItem("forgeboard-active-board") ?? "board-default";
      return (JSON.parse(localStorage.getItem(`forgeboard-backup-${id}`) ?? "{\"elements\":[]}").elements as { type: string }[]).filter((element) => element.type === "image").length;
    });
    await expect.poll(images).toBe(2);
  });

  test("swaps icons to another provider and reviews by provider", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("ec2");
    await page.locator('button[data-title^="Amazon EC2"]').filter({ hasNotText: "Auto Scaling" }).first().click();
    await expect.poll(() => elementCount(page)).toBe(2);
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+k");
    const input = page.getByRole("combobox", { name: "Search commands" });
    await input.fill("swap icons to azure");
    await input.press("Enter");
    await expect(page.getByRole("status").getByText("Swapped 1 icon to Azure.")).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
      const id = localStorage.getItem("forgeboard-active-board") ?? "board-default";
      const elements = JSON.parse(localStorage.getItem(`forgeboard-backup-${id}`) ?? "{\"elements\":[]}").elements as { type: string; text?: string }[];
      return elements.find((element) => element.type === "text")?.text;
    })).toBe("Virtual Machine");

    await page.keyboard.press("ControlOrMeta+k");
    await input.fill("architecture review");
    await input.press("Enter");
    await expect(page.getByRole("region", { name: "Azure findings" })).toBeVisible();
    await expect(page.getByRole("region", { name: "General findings" })).toBeVisible();
  });

  test("resizes and relabels an icon from its toolbar", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("lambda");
    await page.locator('button[data-title^="AWS Lambda"]').first().click();
    const bar = page.getByRole("toolbar", { name: "Actions for AWS Lambda" });
    await expect(bar).toBeVisible();
    await bar.getByRole("radio", { name: "L" }).click();
    await bar.getByRole("button", { name: "Label" }).click();
    const saved = () => page.evaluate(() => {
      const id = localStorage.getItem("forgeboard-active-board") ?? "board-default";
      const elements = JSON.parse(localStorage.getItem(`forgeboard-backup-${id}`) ?? "{\"elements\":[]}").elements as { type: string; width: number; isDeleted?: boolean }[];
      return { image: elements.find((element) => element.type === "image")?.width, labels: elements.filter((element) => element.type === "text" && !element.isDeleted).length };
    });
    await expect.poll(saved).toEqual({ image: 96, labels: 0 });
  });

  test("applies the canvas style to an existing board", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("lambda");
    await page.locator('button[data-title^="AWS Lambda"]').first().click();
    await expect.poll(() => elementCount(page)).toBe(2);
    await page.getByRole("radio", { name: "Sketch" }).click();
    await page.getByRole("button", { name: "View" }).click();
    await page.getByRole("menuitem", { name: "Apply Sketch style to this board" }).click();
    await expect(page.getByRole("status").getByText("Applied Sketch style to 1 element.")).toBeVisible();
    await page.getByRole("region", { name: "Notifications" }).getByRole("button", { name: "Undo" }).click();
    // Undo reverted the change, so applying again restyles the same element.
    await page.getByRole("button", { name: "View" }).click();
    await page.getByRole("menuitem", { name: "Apply Sketch style to this board" }).click();
    await expect(page.getByRole("region", { name: "Notifications" }).getByText("Applied Sketch style to 1 element.")).toBeVisible();
  });

  test("saves a named version and restores it", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("lambda");
    await page.locator('button[data-title^="AWS Lambda"]').first().click();
    await expect.poll(() => elementCount(page)).toBe(2);
    await page.keyboard.press("ControlOrMeta+k");
    await page.getByRole("combobox", { name: "Search commands" }).fill("version history");
    await page.keyboard.press("Enter");
    await page.getByLabel("Version name").fill("One icon");
    await page.getByRole("button", { name: "Save version" }).click();
    await expect(page.getByRole("button", { name: /One icon/ })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByLabel("Search the library").fill("dynamodb");
    await page.locator('button[data-title^="Amazon DynamoDB"]').first().click();
    await expect.poll(() => elementCount(page)).toBe(4);

    await page.getByRole("button", { name: /My first board/ }).click();
    await page.getByRole("menuitem", { name: "Version history…" }).click();
    await page.getByRole("button", { name: /One icon/ }).click();
    await page.getByRole("button", { name: "Restore this version" }).click();
    await expect(page.getByRole("status").getByText("Restored “One icon”")).toBeVisible();
    await expect.poll(() => elementCount(page)).toBe(2);
  });

  test("creates a board from a template in the gallery", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: /My first board/ }).click();
    await page.getByRole("menuitem", { name: "All boards…" }).click();
    await page.getByRole("button", { name: "New from template" }).click();
    const gallery = page.getByRole("dialog", { name: "Templates" });
    await gallery.getByLabel("Search templates").fill("hub");
    await gallery.getByRole("button", { name: "Use Hub-and-spoke network in a new board" }).click();
    await expect(page.getByRole("button", { name: /Azure: Hub-and-spoke network/ })).toBeVisible();
    await expect.poll(() => elementCount(page)).toBeGreaterThan(5);
  });

  test("renames and exports saved library items", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Search the library").fill("lambda");
    await page.locator('button[data-title^="AWS Lambda"]').first().click();
    await page.getByRole("tab", { name: "Shapes" }).click();
    await page.getByLabel("Search the library").fill("");
    await page.getByRole("button", { name: "Save selection" }).click();
    await page.getByRole("button", { name: "Manage", exact: true }).click();
    const name = page.getByLabel("Name for item 1");
    await name.fill("Function");
    await name.press("Enter");
    const folder = page.getByLabel(/Folder for/);
    await folder.fill("Compute");
    await folder.press("Enter");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export library" }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdraw-library$/);
    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("heading", { name: /Compute/ })).toBeVisible();
    await expect(page.locator('button[data-tooltip^="Function:"]')).toBeVisible();
  });

  test("presents frames, exports them, and inserts a legend", async ({ page }) => {
    await openApp(page);
    await page.locator('input[type="file"][accept*=".bicep"]').setInputFiles(path.join(__dirname, "fixtures/frames.forgeboard"));
    await expect.poll(() => elementCount(page)).toBeGreaterThan(10);

    await page.getByRole("button", { name: "More actions" }).click();
    await page.getByRole("menuitem", { name: "Present" }).click();
    const hud = page.getByRole("toolbar", { name: "Presentation controls" });
    await expect(hud).toContainText("1 / 3");
    await expect(hud).toContainText("Context");
    await page.keyboard.press("ArrowRight");
    await expect(hud).toContainText("2 / 3");
    await page.keyboard.press("End");
    await expect(hud).toContainText("Deployment");
    await page.keyboard.press("Escape");
    await expect(hud).toBeHidden();
    await expect(page.getByRole("button", { name: "Search or jump to…" })).toBeVisible();

    await page.getByRole("button", { name: "Export" }).click();
    await page.getByRole("menuitem", { name: "Frames as PDF or ZIP…" }).click();
    await expect(page.getByText("3 frames on this board")).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export PDF" }).click();
    expect((await download).suggestedFilename()).toBe("my-first-board.pdf");

    await page.keyboard.press("ControlOrMeta+k");
    await page.getByRole("combobox", { name: "Search commands" }).fill("insert legend");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status").getByText("Inserted a legend with 2 entries.")).toBeVisible();
  });
});

test("quick connect adds a connected shape and tidy lays out the selection", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.getByRole("tab", { name: "Shapes" }).click();
  await page.locator('button[data-tooltip^="Process:"]').first().click();
  await page.getByRole("button", { name: "Add a connected shape to the right" }).click();
  await page.getByRole("button", { name: "Convert to diamond" }).click();
  await page.getByRole("button", { name: "Add a connected shape below" }).click();
  await page.mouse.click(1000, 700);
  await page.keyboard.press("ControlOrMeta+a");
  await page.getByRole("toolbar", { name: "Selection actions" }).getByRole("button", { name: "Tidy" }).click();
  await page.getByRole("menuitem", { name: "Top to bottom" }).click();
  await expect(page.getByText(/Tidied 3 items/).first()).toBeVisible();
});

test("generate inserts an editable diagram from text", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill("generate table");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Generate a diagram" });
  await dialog.getByRole("textbox", { name: "Table source" }).fill("Name,Role\nAda,Engineer\nGrace,Admiral");
  await expect(dialog.getByRole("status")).toHaveText("2 rows × 2 columns.");
  await dialog.getByRole("button", { name: "Insert" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/Inserted table/).first()).toBeVisible();
});

test("platform templates insert with their pack icons", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox", { name: "Search commands" }).fill("browse templates");
  await page.keyboard.press("Enter");
  const gallery = page.getByRole("dialog", { name: "Templates" });
  await gallery.getByLabel("Search templates").fill("observability");
  await gallery.getByRole("button", { name: "Use Observability stack on this board" }).click();
  await expect(gallery).toBeHidden();
  await expect.poll(() => page.evaluate(() => {
    const id = localStorage.getItem("forgeboard-active-board") ?? "board-default";
    const raw = localStorage.getItem(`forgeboard-backup-${id}`);
    return raw ? (JSON.parse(raw).elements as { type: string; isDeleted?: boolean }[]).filter((element) => element.type === "image" && !element.isDeleted).length : 0;
  })).toBe(8);
});

test("find and replace renames labels everywhere, and frames reorder", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox", { name: "Search commands" }).fill("browse templates");
  await page.keyboard.press("Enter");
  const gallery = page.getByRole("dialog", { name: "Templates" });
  await gallery.getByLabel("Search templates").fill("c4");
  await gallery.getByRole("button", { name: "Use C4 model on this board" }).click();
  await expect(gallery).toBeHidden();

  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Frames" }).click();
  const frames = page.getByRole("region", { name: "Frames" });
  await expect(frames.getByRole("listitem")).toHaveCount(3);
  await frames.getByRole("button", { name: "Move 1 · System context down" }).click();
  await expect(frames.getByRole("listitem").first()).toContainText("2 · Containers");
  await frames.getByRole("button", { name: "Close frames" }).click();

  await page.mouse.click(900, 600);
  await page.keyboard.press("ControlOrMeta+f");
  const find = page.getByRole("region", { name: "Find and replace" });
  await find.getByLabel("Find", { exact: true }).fill("API");
  await expect(find.getByText("1 of 2")).toBeVisible();
  await find.getByLabel("Replace with").fill("Gateway");
  await find.getByRole("button", { name: "Replace all" }).click();
  await expect(find.getByText("No matches")).toBeVisible();
  await expect(page.getByText(/Replaced 2 occurrences/).first()).toBeVisible();
});

test("the welcome tour can be replayed from Settings", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("tab", { name: "Features" }).click();
  await page.getByRole("button", { name: "Replay tour" }).click();
  const tour = page.getByRole("dialog", { name: "Your library" });
  await expect(tour).toBeVisible();
  await tour.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("dialog", { name: "Search everything" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("dialog", { name: "Share your work" })).toBeHidden();
});

async function drawRectangle(page: import("@playwright/test").Page, x: number, y: number) {
  await page.keyboard.press("Escape");
  await page.keyboard.press("r");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 160, y + 100, { steps: 4 });
  await page.mouse.up();
}

test("diagram lint finds overlapping shapes and fixes them", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await drawRectangle(page, 600, 300);
  await drawRectangle(page, 640, 330);
  await page.keyboard.press("Escape");
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox", { name: "Search commands" }).fill("architecture review");
  await page.keyboard.press("Enter");
  const hygiene = page.getByRole("region", { name: "Diagram hygiene findings" });
  await expect(hygiene.getByText(/overlap\./)).toBeVisible();
  await hygiene.getByRole("button", { name: "Nudge apart" }).click();
  await expect(hygiene.getByText(/No overlaps/)).toBeVisible();
});

test("image export offers scope, scale, and SVG with fonts", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await drawRectangle(page, 600, 300);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("menuitem", { name: "PNG image…" }).click();
  const dialog = page.getByRole("dialog", { name: "Export image" });
  await expect(dialog.getByRole("radio", { name: "4×" })).toBeVisible();
  await expect(dialog.locator("svg").first()).toBeVisible();
  await dialog.getByRole("radio", { name: "SVG" }).click();
  await expect(dialog.getByRole("radio", { name: "4×" })).toBeHidden();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download SVG" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.svg$/);
  await expect(page.getByText("SVG downloaded, with fonts embedded").first()).toBeVisible();
});

test("focus mode hides the chrome until it's turned off", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.mouse.click(900, 500);
  await page.keyboard.press("ControlOrMeta+.");
  await expect(page.getByRole("button", { name: "Export" })).toBeHidden();
  await page.getByRole("button", { name: "Exit focus mode" }).click();
  await expect(page.getByRole("button", { name: "Export" })).toBeVisible();
});

test("phones show the library as a bottom sheet", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Library" })).toBeHidden();
  await page.getByRole("button", { name: "Show library" }).click();
  const sheet = page.getByRole("complementary", { name: "Library" });
  await expect.poll(async () => { const box = await sheet.boundingBox(); return box && [box.width, Math.round(box.y + box.height)]; }).toEqual([390, 844]);
  await page.close();
});

test("the library pins favorites and recents, and leads with Essentials", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Essentials/ })).toBeVisible();
  const search = page.getByLabel("Search the library");
  await search.fill("kafka");
  await expect(page.getByRole("heading", { name: "Top results" })).toBeVisible();
  await page.getByRole("button", { name: "Add Apache Kafka to favourites" }).first().click();
  await search.fill("");
  await page.getByRole("tab", { name: "Icons" }).click();
  const pinned = page.getByRole("region", { name: "Favourites and recent" });
  await expect(pinned.locator('[data-tooltip="Apache Kafka (favorite)"]')).toBeVisible();
  await pinned.locator('[data-tooltip="Apache Kafka (favorite)"]').click();
  await expect(page.getByText("Start your diagram")).toBeHidden();
  await page.getByRole("tab", { name: "Templates" }).click();
  await expect(page.getByRole("heading", { name: /^Start here/ })).toBeVisible();
});

test("hovering an icon shows a larger preview with its source", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.locator('button[data-title^="AWS Lambda\\a "]').first().hover();
  const card = page.getByRole("tooltip");
  await expect(card).toContainText("AWS Lambda");
  await expect(card).toContainText("AWS");
  await page.mouse.move(800, 400);
  await expect(card).toBeHidden();
  await page.getByLabel("Search the library").fill("s3 bucket");
  await expect(page.locator('button[data-title^="Amazon Simple Storage Service Bucket\\a "]').first()).toBeVisible();
});

test("adds your own icons, finds them by search, and removes them", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.getByRole("tab", { name: "Icons" }).click();
  await page.getByRole("radio", { name: "My icons" }).click();
  await page.getByLabel("Add your own icons").setInputFiles([
    { name: "acme-billing.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20"><rect width="40" height="20" fill="#c2255c"/></svg>') },
    { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("not an icon") },
  ]);
  await expect(page.getByRole("status").filter({ hasText: "Added 1 icon. Skipped 1" })).toBeVisible();
  await page.locator('button[data-title^="Acme billing"]').click();
  // A 2:1 icon keeps its proportions.
  await expect.poll(() => page.evaluate(() => {
    const id = localStorage.getItem("forgeboard-active-board") ?? "board-default";
    const elements = JSON.parse(localStorage.getItem(`forgeboard-backup-${id}`) ?? "{\"elements\":[]}").elements as { type: string; width: number; height: number }[];
    const image = elements.find((element) => element.type === "image");
    return image ? Math.round(image.width / image.height) : 0;
  })).toBe(2);
  await page.getByLabel("Search the library").fill("acme");
  await expect(page.locator('button[data-title^="Acme billing"]').first()).toBeVisible();
  await page.getByLabel("Search the library").fill("");
  await page.locator('button[data-title^="Acme billing"]').hover();
  await page.getByRole("button", { name: "Remove Acme billing" }).click();
  await expect(page.locator('button[data-title^="Acme billing"]')).toHaveCount(0);
});

test("board kits preview on hover and apply, the legend names connectors, and a kit saves from the board", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.getByRole("tab", { name: "Shapes" }).click();
  await page.locator('button[data-tooltip^="Process:"]').first().click();
  await page.getByRole("button", { name: "Add a connected shape to the right" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Styles" }).click();
  await expect(page.getByRole("heading", { name: /^Board kits/ })).toBeVisible();
  const midnight = page.locator('button[data-tooltip^="Midnight:"]');
  await midnight.hover();
  await page.mouse.move(900, 600);
  await midnight.click();
  // With a selection the kit restyles it; with none, the whole board.
  await expect(page.getByRole("status").getByText(/Applied (the )?“Midnight”/)).toBeVisible();
  await page.getByRole("button", { name: "Add legend" }).click();
  await expect(page.getByRole("status").getByText(/Inserted a legend/)).toBeVisible();
  await page.getByRole("button", { name: "Save board as kit" }).click();
  await expect(page.getByText("Saved “My kit 1” from this board.")).toBeVisible();
  await expect(page.locator('button[data-tooltip^="My kit 1:"]')).toBeVisible();
});

test("animates connector flow, builds step by step, and exports the animation", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".excalidraw")).toBeVisible();
  await page.locator('input[type="file"][accept*=".bicep"]').setInputFiles(path.join(__dirname, "fixtures/flow.pdraw"));
  await expect.poll(() => elementCount(page)).toBe(4);

  // Select the arrow (it crosses the middle of the fitted board) and give it a flow.
  const canvas = (await page.locator(".excalidraw canvas.interactive").boundingBox())!;
  await page.mouse.click(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
  const bar = page.getByRole("toolbar", { name: "Selection actions" });
  await bar.getByRole("button", { name: "Flow" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Dots" }).click();
  await page.keyboard.press("Escape");
  await expect(bar.getByRole("button", { name: "Flow on" })).toBeVisible();
  await expect(page.locator("canvas[data-active]")).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => {
    const id = localStorage.getItem("forgeboard-active-board") ?? "board-default";
    const scene = JSON.parse(localStorage.getItem(`forgeboard-backup-${id}`)!);
    return { format: scene.pdrawFormat, flow: scene.elements.find((element: { id: string }) => element.id === "link").customData?.flow };
  })).toEqual({ format: 1, flow: { pattern: "dots", speed: "normal", direction: "forward", color: "own" } });

  // Animated export: SVG and GIF.
  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("menuitem", { name: "Animated (GIF, SVG, video)…" }).click();
  await expect(page.getByText("1 animated connector")).toBeVisible();
  await page.getByRole("radiogroup", { name: "Animation format" }).getByRole("radio", { name: "SVG" }).click();
  let download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download animated SVG" }).click();
  expect((await download).suggestedFilename()).toMatch(/-animated\.svg$/);
  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("menuitem", { name: "Animated (GIF, SVG, video)…" }).click();
  await page.getByRole("radiogroup", { name: "Animation format" }).getByRole("radio", { name: "GIF" }).click();
  await page.getByRole("radiogroup", { name: "Duration" }).getByRole("radio", { name: "2 s" }).click();
  await page.getByRole("radiogroup", { name: "Frame rate" }).getByRole("radio", { name: "12" }).click();
  download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download GIF" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.gif$/);

  // Step-by-step build from the custom order, then everything is restored.
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox", { name: "Search commands" }).fill("step-by-step build");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("region", { name: "Step-by-step build" });
  await expect(panel.getByRole("listitem")).toHaveCount(2);
  await panel.getByRole("button", { name: "Present step by step" }).click();
  const hud = page.getByRole("toolbar", { name: "Presentation controls" });
  await expect(hud).toContainText("1 / 3");
  await page.keyboard.press("ArrowRight");
  await expect(hud).toContainText("Step 1 of 2");
  await page.keyboard.press("End");
  await expect(hud).toContainText("3 / 3");
  await page.keyboard.press("Escape");
  await expect(hud).toBeHidden();
  await expect.poll(() => page.evaluate(() => {
    const id = localStorage.getItem("forgeboard-active-board") ?? "board-default";
    return (JSON.parse(localStorage.getItem(`forgeboard-backup-${id}`)!).elements as { opacity: number }[]).every((element) => element.opacity === 100);
  })).toBe(true);
});
