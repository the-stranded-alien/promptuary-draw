import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import packageJson from "../../package.json";
import { APP_VERSION, RELEASES } from "@/lib/releases";

it("the newest release is this version, with at most four notes, and is in the changelog", () => {
  expect(APP_VERSION).toBe(packageJson.version);
  expect(RELEASES[0].notes.length).toBeLessThanOrEqual(4);
  expect(readFileSync("CHANGELOG.md", "utf8")).toContain(`## ${APP_VERSION} — ${RELEASES[0].date}`);
});
