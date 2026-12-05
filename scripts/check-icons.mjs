// Verifies that every bundled icon (cloud and extra packs) has exactly one catalog entry and that
// every catalog entry points at an existing SVG.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packs = [
  { provider: "aws", catalog: "src/lib/cloudIcons/aws.json", dir: "public/aws-icons", prefix: "/aws-icons/" },
  { provider: "azure", catalog: "src/lib/cloudIcons/azure.json", dir: "public/cloud-icons/azure", prefix: "/cloud-icons/azure/" },
  { provider: "gcp", catalog: "src/lib/cloudIcons/gcp.json", dir: "public/cloud-icons/gcp", prefix: "/cloud-icons/gcp/" },
  // Extra packs from scripts/import-icon-packs.mjs.
  { provider: "tech", catalog: "src/lib/iconPacks/tech.json", dir: "public/icon-packs/tech", prefix: "/icon-packs/tech/", min: 300 },
  { provider: "kubernetes", catalog: "src/lib/iconPacks/kubernetes.json", dir: "public/icon-packs/kubernetes", prefix: "/icon-packs/kubernetes/", min: 40 },
  { provider: "generic", catalog: "src/lib/iconPacks/generic.json", dir: "public/icon-packs/generic", prefix: "/icon-packs/generic/", min: 100 },
];

async function collectSvgFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectSvgFiles(full);
    return entry.isFile() && entry.name.endsWith(".svg") ? [full] : [];
  }));
  return nested.flat();
}

const failures = [];
const ids = new Set();
for (const pack of packs) {
  const catalog = JSON.parse(await readFile(path.join(root, pack.catalog), "utf8"));
  const files = new Set((await collectSvgFiles(path.join(root, pack.dir))).map((file) => `/${path.relative(path.join(root, "public"), file).split(path.sep).join("/")}`));
  const seen = new Set();
  for (const icon of catalog) {
    if (!icon.id || ids.has(icon.id)) failures.push(`${pack.provider}: missing or duplicate id ${icon.id || "(empty)"}`);
    ids.add(icon.id);
    if (!icon.name || !icon.category) failures.push(`${pack.provider}: missing name or category for ${icon.id}`);
    if (!icon.src?.startsWith(pack.prefix)) failures.push(`${pack.provider}: unexpected path ${icon.src}`);
    if (seen.has(icon.src)) failures.push(`${pack.provider}: duplicate path ${icon.src}`);
    seen.add(icon.src);
    if (!files.has(icon.src)) failures.push(`${pack.provider}: missing SVG ${icon.src}`);
  }
  for (const file of files) if (!seen.has(file)) failures.push(`${pack.provider}: SVG without a catalog entry ${file}`);
  if (pack.min && catalog.length < pack.min) failures.push(`${pack.provider}: only ${catalog.length} icons (expected at least ${pack.min})`);
  console.log(`${pack.provider}: ${catalog.length} icons`);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("All icon catalogs match their SVG files.");
