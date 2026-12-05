// Turns the latest CHANGELOG releases into public/whats-new.json for the Help panel.
// Runs before dev and build; keeps only headings and bullet text (no HTML).
import { readFileSync, writeFileSync } from "node:fs";

const text = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
const releases = [];
let release = null;
let section = null;
for (const line of text.split("\n")) {
  const heading = line.match(/^## (.+)$/);
  if (heading) {
    if (releases.length >= 6) break;
    const [version, date] = heading[1].split(/\s+—\s+/);
    release = { version: version.trim(), date: date?.trim() ?? "", sections: [] };
    releases.push(release);
    section = null;
    continue;
  }
  if (!release) continue;
  const sub = line.match(/^### (.+)$/);
  if (sub) { section = { title: sub[1].trim(), items: [] }; release.sections.push(section); continue; }
  const item = line.match(/^- (.+)$/);
  if (item && section) section.items.push(item[1].replace(/\*\*(.+?)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
}
writeFileSync(new URL("../public/whats-new.json", import.meta.url), JSON.stringify(releases.filter((entry) => entry.sections.length)));
