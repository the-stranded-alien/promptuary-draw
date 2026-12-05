// Imports the extra icon packs into public/icon-packs and writes src/lib/iconPacks/*.json.
//
//   Kubernetes: community icon set (Apache-2.0 or CC-BY-4.0), copied byte for byte.
//   Generic: Lucide outline icons (ISC), with the stroke color fixed so they render as images.
//   Tech: one logo per brand, merged from the CNCF artwork repository, devicon (MIT), tech-stack-icons
//         (MIT), developer-icons (MIT), and curated Simple Icons (CC0 data). All logos are trademarks of
//         their owners. Brands with no usable logo get a neutral, labeled placeholder.
//
// Usage (each source is an unpacked package or checkout):
//   node scripts/import-icon-packs.mjs --simple-icons <pkg> --lucide <lucide-static pkg> --kubernetes <kubernetes/community> \
//     --devicon <pkg> --tech-stack-icons <pkg> --developer-icons <xandemon/developer-icons> --cncf <cncf/artwork> \
//     --lucide-meta <lucide-icons/lucide checkout at the lucideStatic tag, for icon categories> \
//     --svgl <pheralb/svgl checkout> --lobe <@lobehub/icons-static-svg pkg> --lobe-meta <@lobehub/icons pkg> --logos <gilbarbara/logos checkout>
//
// Get them with npm pack (simple-icons, lucide-static, devicon, tech-stack-icons) and shallow clones of
// kubernetes/community (icons/svg), xandemon/developer-icons, and cncf/artwork (projects/*/icon/color). Versions: icon-packs.config.mjs.

import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CLEAN_NAMES, EXCLUDED_BRANDS, LOBE_NAMES, GILBARBARA, TECH_ALIASES, GENERIC_EXTENDED, GENERIC_NAMES, GENERIC_SYNONYMS, EXTRA_DOMAINS, KEY_ALIASES, NAME_OVERRIDES, GENERIC, KUBERNETES, PLACEHOLDERS, TECH_DOMAINS } from "./icon-packs.config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => (value.startsWith("--") ? [...pairs, [value.slice(2), all[index + 1]]] : pairs), []));
for (const key of ["simple-icons", "lucide", "kubernetes", "devicon", "tech-stack-icons", "developer-icons", "cncf"]) if (!args[key]) throw new Error(`Missing --${key}`);
// Optional sources: --lucide-meta, --svgl, --lobe with --lobe-meta, and --logos (see Usage above).

const publicDir = (pack) => path.join(root, "public/icon-packs", pack);
const catalogFile = (pack) => path.join(root, "src/lib/iconPacks", `${pack}.json`);
const fresh = async (dir) => { await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true }); };
const escapeXml = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function kubernetes() {
  const out = publicDir("kubernetes");
  await fresh(out);
  const icons = [];
  for (const [group, names] of Object.entries(KUBERNETES)) {
    const variant = group === "control_plane_components" ? "labeled" : "unlabeled";
    for (const [file, name] of Object.entries(names)) {
      const target = `${group === "resources" ? "" : `${group.split("_")[0]}-`}${file}.svg`;
      await copyFile(path.join(args.kubernetes, "icons/svg", group, variant, `${file}.svg`), path.join(out, target));
      icons.push({
        id: `k8s:${target.replace(/\.svg$/, "")}`, name, src: `/icon-packs/kubernetes/${target}`,
        category: group === "resources" ? "Resources" : group === "control_plane_components" ? "Control plane" : "Infrastructure",
        keywords: `kubernetes k8s ${file} ${name.toLowerCase()}`,
      });
    }
  }
  return icons;
}

async function generic() {
  const out = publicDir("generic");
  await fresh(out);
  const icons = [];
  const tags = JSON.parse(await readFile(path.join(args.lucide, "tags.json"), "utf8"));
  const add = async (name, category, extended) => {
    const svg = (await readFile(path.join(args.lucide, "icons", `${name}.svg`), "utf8")).replace(/stroke="currentColor"/g, 'stroke="#343a40"');
    await writeFile(path.join(out, `${name}.svg`), svg);
    const plain = name.replace(/-\d$/, "").replace(/-/g, " ");
    const label = GENERIC_NAMES[name] ?? plain.replace(/^./, (letter) => letter.toUpperCase());
    const words = [label.toLowerCase(), plain, GENERIC_SYNONYMS[name] ?? "", (tags[name] ?? []).slice(0, 14).join(" "), category.toLowerCase()].join(" ");
    icons.push({ id: `generic:${name}`, name: label, category, src: `/icon-packs/generic/${name}.svg`, keywords: [...new Set(words.toLowerCase().split(/\s+/).filter(Boolean))].join(" "),
      // Curated synonyms are single words people use for the concept ("customer" for User), so they count as aliases.
      // A renamed icon ("Sparkles" shown as "AI") keeps its own name as an alias too.
      ...(GENERIC_SYNONYMS[name] || GENERIC_NAMES[name] ? { aliases: [...(GENERIC_NAMES[name] ? [plain] : []), ...(GENERIC_SYNONYMS[name] ?? "").split(/\s+/).filter(Boolean)] } : {}), ...(extended ? { extended: true } : {}) });
  };
  const seen = new Set();
  // The curated set first: these are the concepts people draw most, and their ids must stay stable.
  for (const [category, names] of Object.entries(GENERIC)) for (const name of names) { seen.add(name); await add(name, category, false); }
  // Then everyday symbols Lucide files under categories we otherwise skip.
  for (const [category, names] of Object.entries(GENERIC_EXTENDED.include)) for (const name of names) {
    if (seen.has(name) || !existsSync(path.join(args.lucide, "icons", `${name}.svg`))) continue;
    seen.add(name);
    await add(name, category, true);
  }
  // Then the rest of Lucide's diagram-friendly categories (needs the Lucide repository for category metadata).
  if (args["lucide-meta"]) {
    const metaDir = path.join(args["lucide-meta"], "icons");
    const meta = {};
    for (const file of (await readdir(metaDir)).filter((name) => name.endsWith(".json"))) meta[file.slice(0, -5)] = JSON.parse(await readFile(path.join(metaDir, file), "utf8"));
    const categoriesOf = (name, visited = new Set()) => (visited.has(name) || !meta[name] ? [] : (visited.add(name), (meta[name].categories ?? []).flatMap((entry) => entry.startsWith("$extends:") ? categoriesOf(entry.slice(9), visited) : [entry])));
    const order = Object.values(GENERIC_EXTENDED.map);
    const picked = [];
    for (const name of Object.keys(meta).sort()) {
      if (seen.has(name) || meta[name].deprecated || GENERIC_EXTENDED.skip.some((pattern) => pattern.test(name))) continue;
      const category = categoriesOf(name).map((entry) => GENERIC_EXTENDED.map[entry]).filter(Boolean).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];
      try { await stat(path.join(args.lucide, "icons", `${name}.svg`)); } catch { continue; }
      if (category) picked.push([name, category]);
    }
    for (const [name, category] of picked) await add(name, category, true);
  }
  return icons;
}

function placeholderSvg(name) {
  const initials = name.split(/\s+/).filter((word) => /^[A-Za-z0-9]/.test(word)).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="12" fill="#f1f3f5" stroke="#868e96" stroke-width="2" stroke-dasharray="5 4"/><text x="32" y="40" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="#495057">${escapeXml(initials)}</text></svg>\n`;
}

// ── Tech logos: several sources merged into one logo per brand ─────────────────

/** One key per brand across sources: "nodedotjs", "node-js", and "nodejs" all become "node". */
const brandKey = (value) => value.toLowerCase()
  .replace(/[-_ ](basic|wordmark|text|logo|icon|light|color|colored|original|plain|mark)$/g, "")
  .replace(/\.js\b/g, "js").replace(/dotjs/g, "js").replace(/[^a-z0-9]/g, "").replace(/(?<=.{3})js$/, "");
const MAX_SVG_BYTES = 120_000;

const ACRONYMS = { aws: "AWS", gcp: "GCP", ai: "AI", api: "API", db: "DB", sql: "SQL", css: "CSS", html: "HTML", ui: "UI", ci: "CI", ml: "ML", io: "IO", js: "JS", ios: "iOS", xd: "XD", ide: "IDE", cli: "CLI", sdk: "SDK", llm: "LLM", cdn: "CDN", vpn: "VPN", os: "OS", ibm: "IBM", aws2: "AWS" };
const prettify = (value) => /^[a-z0-9]{3,}ai$/i.test(value) && !/^(open|mist|chat)/i.test(value) ? `${prettifyWords(value.slice(0, -2))} AI` : prettifyWords(value);
const prettifyWords = (value) => value.replace(/[-_]+/g, " ").replace(/\b([a-z0-9]+)\b/g, (word) => ACRONYMS[word] ?? word.charAt(0).toUpperCase() + word.slice(1));

/** Fallback domains from source tags and keywords, in priority order. */
const RULES = [
  ["ai", /\b(llm|llms|machine[ -]?learning|deep[ -]?learning|neural|gpt|inference|chatbot|ai (agents?|models?|assistant|platform|api|lab)|artificial intelligence|embeddings?|vector (database|store|search)|genai|generative|nlp|computer vision|large language)\b/],
  ["databases", /\b(database|databases|db|sql|nosql|cache|key[ -]value|orm)\b/],
  ["observability", /\b(monitor|monitoring|observability|logging|logs|tracing|metrics|apm|alerting|incident|uptime)\b/],
  ["security", /\b(security|auth|authentication|authorization|identity|iam|sso|vpn|firewall|secrets?|encryption|password)\b/],
  ["languages", /\b(language|framework|library|programming|runtime|compiler|frontend|backend|css|javascript|typescript|python)\b/],
  ["cicd", /\b(ci|cd|continuous|build|bundler|testing|test|version control|git|package manager|editor|ide|code)\b/],
  ["data", /\b(stream|streaming|etl|elt|analytics|warehouse|messaging|message|queue|pipeline|bi|big data|data)\b/],
  ["devops", /\b(cloud|hosting|deploy|deployment|containers?|kubernetes|infrastructure|devops|server|os|linux|virtualization|network|cdn|proxy|serverless|platform)\b/],
];
const classify = (text) => RULES.find(([, pattern]) => pattern.test(text))?.[0];

const SOURCE_ORDER = ["cncf", "devicon", "tech-stack-icons", "developer-icons", "svgl", "lobe-icons", "gilbarbara", "simple-icons"];
const SOURCE_LICENSE = {
  cncf: "Linux Foundation trademark usage guidelines", devicon: "MIT (devicon)", "tech-stack-icons": "MIT (tech-stack-icons)", "developer-icons": "MIT (developer-icons)",
  svgl: "Official logo from the owner's brand kit, collected by svgl (MIT)", "lobe-icons": "MIT (lobe-icons)", gilbarbara: "CC0-1.0 (gilbarbara/logos)",
};
/** svgl categories that aren't software. */
const SVGL_SKIP = new Set(["Entertainment", "Music", "Themes", "Crypto", "Education", "Marketplace"]);
const SVGL_DOMAIN = {
  AI: "ai", Database: "databases", Analytics: "data", Authentication: "security", Cybersecurity: "security", Secrets: "security", Privacy: "security",
  Hosting: "devops", Platform: "devops", IaC: "devops", Config: "devops", Monorepo: "cicd", Devtool: "cicd", Compiler: "languages", Framework: "languages",
  Library: "languages", Language: "languages", CMS: "saas", Payment: "saas", Software: "saas", Communications: "saas", Social: "saas", Automation: "saas",
};

async function readMaybe(file) { try { return await readFile(file, "utf8"); } catch { return null; } }

async function collectTechCandidates() {
  const candidates = [];
  const add = (key, entry) => candidates.push({ key: brandKey(key), ...entry });

  // Simple Icons: the curated slugs only (the full set includes many non-software brands).
  const simple = JSON.parse(await readFile(path.join(args["simple-icons"], "data/simple-icons.json"), "utf8"));
  const simpleByKey = new Map(simple.map((entry) => [brandKey(entry.slug), entry]));
  for (const { slugs } of Object.values(TECH_DOMAINS)) {
    for (const slug of slugs) {
      const entry = simple.find((item) => item.slug === slug);
      if (!entry) continue;
      const svg = (await readFile(path.join(args["simple-icons"], "icons", `${slug}.svg`), "utf8")).replace("<svg ", `<svg fill="#${entry.hex}" `);
      add(slug, { source: "simple-icons", svg, name: entry.title, words: [entry.slug, ...(entry.aliases?.aka ?? [])].join(" "),
        license: entry.license ? (entry.license.type === "custom" ? entry.license.url : entry.license.type) : "CC0-1.0 (Simple Icons)", origin: entry.source, guidelines: entry.guidelines });
    }
  }

  // devicon: every technology, preferring the full-color variant.
  const devicon = JSON.parse(await readFile(path.join(args.devicon, "devicon.json"), "utf8"));
  for (const entry of devicon) {
    const variant = ["original", "plain", "line"].find((name) => entry.versions?.svg?.includes(name));
    const svg = variant && await readMaybe(path.join(args.devicon, "icons", entry.name, `${entry.name}-${variant}.svg`));
    if (svg) add(entry.name, { source: "devicon", svg, tags: (entry.tags ?? []).join(" "), words: [entry.name, ...(entry.altnames ?? []), ...(entry.tags ?? [])].join(" ") });
  }

  // tech-stack-icons: the light variant of every icon.
  const stack = JSON.parse(await readFile(path.join(args["tech-stack-icons"], "catalog.json"), "utf8"));
  for (const [name, entry] of Object.entries(stack)) {
    if (/\d$/.test(name) && stack[name.replace(/\d+$/, "")]) continue;
    if (entry.svg?.light) add(name.replace(/(?<=[a-z])\d$/, ""), { source: "tech-stack-icons", svg: entry.svg.light, words: [name, ...(entry.keywords ?? [])].join(" ") });
  }

  // developer-icons: raw SVGs from the repository, skipping dark and numbered alternates.
  for (const file of await readdir(path.join(args["developer-icons"], "icons"))) {
    if (!file.endsWith(".svg") || /(-dark|dark|\d)\.svg$/i.test(file) && !/^\w+\d\w*\.svg$/.test(file.replace(/\d\.svg$/, ""))) continue;
    if (/dark\.svg$/i.test(file) || /\d\.svg$/.test(file)) continue;
    const name = file.replace(/\.svg$/, "").replace(/-light$/i, "");
    add(name, { source: "developer-icons", svg: await readFile(path.join(args["developer-icons"], "icons", file), "utf8"), words: name });
  }

  // svgl: official logos from brand kits, with a link to each brand's guidelines when svgl records one.
  if (args.svgl) {
    const source = await readFile(path.join(args.svgl, "src/data/svgs.ts"), "utf8");
    // The data file is a TypeScript array literal; read the few fields we need without running it.
    for (const block of source.split(/\n  \{/).slice(1)) {
      const field = (name) => block.match(new RegExp(`\\n    ${name}: "([^"]*)"`))?.[1];
      const title = field("title");
      const categories = [...(block.match(/\n    category: (\[[^\]]*\]|"[^"]*")/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((match) => match[1]);
      const route = field("route") ?? block.match(/\n    route: \{\s*light: "([^"]*)"/)?.[1];
      // "(New)" entries are redrawn duplicates of logos the other sources already carry.
      if (!title || !route || / \(New\)$/.test(title) || categories.some((category) => SVGL_SKIP.has(category))) continue;
      const svg = await readMaybe(path.join(args.svgl, "static", route));
      if (!svg) continue;
      const domain = categories.map((category) => SVGL_DOMAIN[category]).find(Boolean);
      add(title, { source: "svgl", svg, name: title, words: [title, ...categories].join(" ").toLowerCase(), domain,
        origin: field("url"), guidelines: field("brandUrl") });
    }
  }

  // lobe-icons: AI labs, models, and apps. The color mark when there is one, else the brand mark.
  if (args.lobe && args["lobe-meta"]) {
    const toc = await readFile(path.join(args["lobe-meta"], "es/toc2.mjs"), "utf8");
    const entries = JSON.parse(toc.slice(toc.indexOf("["), toc.lastIndexOf("]") + 1));
    for (const entry of entries) {
      const base = entry.docsUrl;
      const file = [`${base}-color.svg`, `${base}-brand-color.svg`, `${base}.svg`, `${base}-brand.svg`].find((name) => existsSync(path.join(args.lobe, "icons", name)));
      if (!file) continue;
      const svg = (await readFile(path.join(args.lobe, "icons", file), "utf8")).replace(/currentColor/g, entry.color && entry.color !== "#fff" && entry.color !== "#FFF" ? entry.color : "#111");
      // "Gemini (Google)" → "Gemini"; Chinese subtitles go too. LOBE_NAMES restores the company where the product alone is ambiguous.
      const bare = (entry.fullTitle ?? entry.title).replace(/\s*\([^)]*\)/g, "").replace(/[^\x00-\x7F]+/g, "").trim();
      const name = LOBE_NAMES[bare] ?? bare;
      add(name, { source: "lobe-icons", svg, name, words: `${entry.title} ${entry.id} ${(entry.fullTitle ?? "").replace(/[^\x00-\x7F()]+/g, " ").replace(/[()]/g, " ")} ai ${entry.group === "application" ? "" : "llm model"}`.toLowerCase(), origin: entry.desc, ai: entry.group !== "application" });
    }
  }

  // gilbarbara/logos: the square "-icon" mark when there is one, for the brands in the demand list.
  if (args.logos) {
    const catalog = JSON.parse(await readFile(path.join(args.logos, "logos.json"), "utf8"));
    for (const [domain, shortnames] of Object.entries(GILBARBARA)) for (const shortname of shortnames) {
      const entry = catalog.find((item) => item.shortname === shortname);
      if (!entry) { console.warn(`gilbarbara: no ${shortname}`); continue; }
      const file = entry.files.find((name) => name === `${shortname}-icon.svg`) ?? entry.files.find((name) => name === `${shortname}.svg`) ?? entry.files[0];
      add(shortname, { source: "gilbarbara", svg: await readFile(path.join(args.logos, "logos", file), "utf8"), name: entry.name, words: `${entry.name} ${shortname.replace(/-/g, " ")}`.toLowerCase(), domain, origin: entry.url });
    }
  }

  // CNCF: each project's official color icon.
  for (const project of await readdir(path.join(args.cncf, "projects"))) {
    const dir = path.join(args.cncf, "projects", project, "icon/color");
    const files = (await readdir(dir).catch(() => [])).filter((file) => file.endsWith(".svg"));
    const file = files.find((entry) => entry === `${project}-icon-color.svg`) ?? files[0];
    if (file) add(file.replace(/-icon-color\.svg$/, "").replace(/\.svg$/, ""), { source: "cncf", svg: await readFile(path.join(dir, file), "utf8"), words: `${project} cncf cloud native kubernetes` });
  }
  return { candidates, simpleByKey };
}

async function tech() {
  const out = publicDir("tech");
  await fresh(out);
  const { candidates, simpleByKey } = await collectTechCandidates();

  const curated = new Map();
  for (const [domain, { slugs }] of Object.entries(TECH_DOMAINS)) for (const slug of slugs) {
    const key = brandKey(slug);
    curated.set(key, [...(curated.get(key) ?? []), domain]);
  }
  for (const [domain, keys] of Object.entries(EXTRA_DOMAINS)) for (const name of keys) {
    const key = brandKey(name);
    curated.set(key, [...(curated.get(key) ?? []), domain]);
  }
  const excluded = new Set(EXCLUDED_BRANDS.map(brandKey));
  // A logo's own license travels with the brand, whichever package redistributes it.
  const restrictedKeys = new Map([...simpleByKey].filter(([, entry]) => /-(NC|ND)\b|NC-|ND-/.test(entry.license?.type ?? "")).map(([key, entry]) => [key, `${entry.title} (${entry.license.type})`]));

  const byKey = new Map();
  for (const candidate of candidates) byKey.set(candidate.key, [...(byKey.get(candidate.key) ?? []), candidate]);
  // Fold variants into the brand they name: "kafka" into "apachekafka", "elevenlabsai" into "elevenlabs",
  // "jaegertracing" into "jaeger", plus the explicit aliases in the config.
  const fold = (from, to) => { if (from === to || !byKey.has(from) || !byKey.has(to)) return; byKey.set(to, [...byKey.get(to), ...byKey.get(from).map((entry) => ({ ...entry, key: to }))]); byKey.delete(from); };
  for (const key of [...byKey.keys()]) {
    if (byKey.has(`apache${key}`)) fold(key, `apache${key}`);
    for (const suffix of ["ai", "tracing", "io", "hq", "dev", "app", "cloud"]) if (key.length > suffix.length + 2 && key.endsWith(suffix)) fold(key, key.slice(0, -suffix.length));
  }
  for (const [from, to] of Object.entries(KEY_ALIASES)) fold(from, to);

  const icons = [];
  const restricted = [];
  const oversized = [];
  const seenNames = new Set();
  const bestRank = (group) => Math.min(...group.map((entry) => SOURCE_ORDER.indexOf(entry.source)));
  for (const [key, group] of [...byKey].sort((a, b) => bestRank(a[1]) - bestRank(b[1]))) {
    if (excluded.has(key)) continue;
    const simpleEntry = simpleByKey.get(key);
    const name = NAME_OVERRIDES[key] ?? CLEAN_NAMES[key] ?? group.find((entry) => entry.name)?.name ?? simpleEntry?.title ?? prettify(group[0].words.split(" ")[0]);
    if (seenNames.has(name.toLowerCase())) continue;
    seenNames.add(name.toLowerCase());
    const words = [...new Set(group.flatMap((entry) => entry.words.toLowerCase().split(/\s+/)))].slice(0, 24).join(" ");
    // devicon's tags are the most reliable signal; then everything we know.
    const categories = curated.get(key) ?? (group.find((entry) => entry.domain) ? [group.find((entry) => entry.domain).domain] : null) ?? (group.some((entry) => entry.ai || (/ai$/.test(brandKey(entry.words.split(" ")[0])) && entry.source === "tech-stack-icons")) ? ["ai"] : null) ?? [classify(group.find((entry) => entry.tags)?.tags ?? "") ?? classify(words) ?? "saas"];
    const id = key.replace(/[^a-z0-9]/g, "");
    if (restrictedKeys.has(key)) {
      restricted.push(restrictedKeys.get(key));
      await writeFile(path.join(out, `placeholder-${id}.svg`), placeholderSvg(name));
      icons.push({ id: `tech:placeholder-${id}`, name, category: categories[0], categories, src: `/icon-packs/tech/placeholder-${id}.svg`, keywords: `${name.toLowerCase()} ${words}`, placeholder: true });
      continue;
    }
    const chosen = [...group].filter((entry) => entry.svg.length <= MAX_SVG_BYTES)
      .sort((a, b) => SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source))[0];
    if (!chosen) { oversized.push(name); continue; }
    await writeFile(path.join(out, `${id}.svg`), chosen.svg);
    icons.push({
      id: `tech:${id}`, name, category: categories[0], categories, src: `/icon-packs/tech/${id}.svg`, keywords: `${name.toLowerCase()} ${words}`,
      ...(simpleEntry ? { color: `#${simpleEntry.hex}` } : {}), source: chosen.source,
      license: chosen.license ?? SOURCE_LICENSE[chosen.source], ...(chosen.origin ? { origin: chosen.origin } : {}), ...(chosen.guidelines ? { guidelines: chosen.guidelines } : {}),
    });
  }
  const have = new Set(icons.map((icon) => brandKey(icon.name)).concat([...byKey.keys()]));
  for (const item of PLACEHOLDERS) {
    if (have.has(brandKey(item.id)) || have.has(brandKey(item.name))) continue;
    await writeFile(path.join(out, `placeholder-${item.id}.svg`), placeholderSvg(item.name));
    icons.push({ id: `tech:placeholder-${item.id}`, name: item.name, category: item.domain, categories: [item.domain], src: `/icon-packs/tech/placeholder-${item.id}.svg`,
      keywords: `${item.name} ${item.keywords}`.toLowerCase(), placeholder: true });
  }
  if (restricted.length) console.log(`Placeholders for restrictive licenses: ${restricted.join(", ")}`);
  if (oversized.length) console.log(`Skipped (every source over ${MAX_SVG_BYTES / 1000} KB): ${oversized.join(", ")}`);
  const bySource = icons.reduce((counts, icon) => ({ ...counts, [icon.source ?? "placeholder"]: (counts[icon.source ?? "placeholder"] ?? 0) + 1 }), {});
  console.log("tech sources:", JSON.stringify(bySource));
  await writeNotices(icons);
  return icons.sort((a, b) => a.name.localeCompare(b.name));
}

/** Rewrites the generated tech logo section of THIRD_PARTY_NOTICES.md. */
async function writeNotices(icons) {
  const file = path.join(root, "THIRD_PARTY_NOTICES.md");
  const start = "<!-- tech-logos:start -->";
  const end = "<!-- tech-logos:end -->";
  const licensed = icons.filter((icon) => icon.license).sort((a, b) => a.name.localeCompare(b.name));
  const section = [
    start,
    "Each logo's source and license (logos remain trademarks of their owners):",
    "",
    ...licensed.map((icon) => `- ${icon.name}: ${icon.license}${icon.origin ? `, ${icon.origin}` : ""}`),
    end,
  ].join("\n");
  const text = await readFile(file, "utf8");
  await writeFile(file, text.includes(start) ? text.replace(new RegExp(`${start}[\\s\\S]*?${end}`), section) : `${text.trimEnd()}\n\n${section}\n`);
}

await mkdir(path.join(root, "src/lib/iconPacks"), { recursive: true });
for (const [pack, run] of [["kubernetes", kubernetes], ["generic", generic], ["tech", tech]]) {
  const icons = await run();
  // Short names engineers type ("tf", "es", "gpt") count as aliases of the brand.
  if (pack === "tech") for (const icon of icons) {
    const aliases = TECH_ALIASES[icon.id.replace(/^tech:(placeholder-)?/, "")];
    if (aliases) icon.aliases = aliases.split(" ");
  }
  await writeFile(catalogFile(pack), `${JSON.stringify(icons, null, 1)}\n`);
  console.log(`${pack}: ${icons.length} icons`);
}
