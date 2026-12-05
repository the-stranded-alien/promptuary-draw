import { defineConfig, devices } from "@playwright/test";

// Smoke tests run against the static export, the same files GitHub Pages serves.
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Visual baselines are kept per platform: darwin for local runs, linux for CI (npm run test:visual:update-linux).
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFileName}/{arg}-{platform}{ext}",
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: "disabled", caret: "hide" } },
  use: { baseURL: "http://localhost:4319", trace: "retain-on-failure", viewport: { width: 1440, height: 900 } },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
  webServer: { command: "node scripts/serve-static.mjs 4319", url: "http://localhost:4319", reuseExistingServer: !process.env.CI },
});
