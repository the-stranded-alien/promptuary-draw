// Runs after `next build`, on out/:
//  1. The engine lists a public CDN as a second place for every font. Draw serves all of them
//     itself and blocks other sites, so point that second place at this site too.
//  2. The engine listens for "unload", which browsers are removing. "pagehide" does the same job.
//  3. Gives sw.js an id for this build, so browsers notice each deploy.
//  4. Lists the build's files, so the next deploy can keep them for tabs that are still open.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const files = readdirSync("out/_next/static", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile()).map((entry) => `${entry.parentPath}/${entry.name}`.replace(/^out\//, "")).sort();

const patches = [
  { name: "font CDN", find: /`https:\/\/esm\.sh\/\$\{[^`]*(?:`[^`]*`)?[^`]*\}\/dist\/prod\/`/g, put: "`${globalThis.location?.origin??\"\"}/`" },
  { name: "unload", find: /\(window,"unload",/g, put: '(window,"pagehide",' },
];
const done = new Map(patches.map((patch) => [patch.name, 0]));
for (const file of files.filter((name) => name.endsWith(".js"))) {
  const code = readFileSync(`out/${file}`, "utf8");
  let next = code;
  for (const { name, find, put } of patches) next = next.replace(find, () => { done.set(name, done.get(name) + 1); return put; });
  if (next !== code) writeFileSync(`out/${file}`, next);
  if (next.includes("https://esm.sh")) throw new Error(`${file} still names the font CDN.`);
}
for (const [name, count] of done) if (!count) throw new Error(`Nothing to change for "${name}": the canvas engine has changed. Check scripts/after-build.mjs.`);

const hash = createHash("sha256").update(readFileSync("out/index.html"));
for (const file of files) hash.update(file);
const id = hash.digest("hex").slice(0, 12);
const worker = readFileSync("out/sw.js", "utf8");
if (!worker.includes("__BUILD_ID__")) throw new Error("public/sw.js has lost its __BUILD_ID__.");
writeFileSync("out/sw.js", worker.replace("__BUILD_ID__", id));
writeFileSync("out/asset-manifest.json", JSON.stringify({ build: id, assets: files }));
console.log(`Build ${id}: ${files.length} files, engine changes: ${[...done].map(([name, count]) => `${name} ×${count}`).join(", ")}`);
