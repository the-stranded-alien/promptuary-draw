// Adds AWS resource icons (S3 bucket, Lambda function, DynamoDB table…) and the general icons
// (users, client, internet, on-premises…) from the official AWS Architecture Icons package to
// src/lib/cloudIcons/aws.json, next to the service icons. Artwork is copied byte for byte.
// Re-runnable: earlier resource entries are replaced; service entries and their ids are untouched.
//
// Usage: node scripts/import-aws-resources.mjs --resources <Resource-Icons_MMDDYYYY dir>
// Source: https://aws.amazon.com/architecture/icons/ (package URL in src/lib/cloudIcons/awsPack.ts)

import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => (value.startsWith("--") ? [...pairs, [value.slice(2), all[index + 1]]] : pairs), []));
if (!args.resources) throw new Error("Missing --resources <Resource-Icons dir>");

const CATEGORY = {
  "Analytics": "Analytics", "Application-Integration": "Application Integration", "Artificial-Intelligence": "Artificial Intelligence", "Blockchain": "Blockchain",
  "Business-Applications": "Business Applications", "Compute": "Compute", "Containers": "Containers", "Databases": "Databases", "Developer-Tools": "Developer Tools",
  "Front-End-Web-Mobile": "Front End Web Mobile", "General-Icons": "General Icons", "IoT": "Internet of Things", "Management-Governance": "Management Tools",
  "Media-Services": "Media Services", "Migration-Modernization": "Migration Modernization", "Networking-Content-Delivery": "Networking Content Delivery",
  "Quantum-Technologies": "Quantum Technologies", "Security-Identity": "Security Identity", "Storage": "Storage",
};
/** Plain names for general icons. */
const GENERAL_NAMES = { "Internet-alt1": "Internet", "Internet-alt2": "Internet (alternate)", "Authenticated-User": "Authenticated user", "Generic-Application": "Application", "SAML-token": "SAML token", "JSON-Script": "JSON script", "Office-building": "Office building", "AWS-Management-Console": "AWS Management Console" };
/** Resource files that spell their service differently from the service icon. */
const SERVICE_NAMES = { "AWS Identity Access Management": "AWS Identity and Access Management" };
const WORDS = { Ec2: "EC2", Rds: "RDS", Ami: "AMI", Api: "API", Iot: "IoT", Vpc: "VPC", Nat: "NAT", Vpn: "VPN", Dns: "DNS", Sql: "SQL", Ssl: "SSL", Mq: "MQ" };

const slugify = (value) => value.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const words = (part) => part.replace(/-/g, " ").replace(/\s+/g, " ").trim().split(" ").map((word) => WORDS[word] ?? word).join(" ");
/** "Res_AWS-Lambda_Lambda-Function_48.svg" → { service: "AWS Lambda", name: "AWS Lambda Function" } */
function parse(file, general) {
  const base = file.replace(/^Res_/, "").replace(/_48(_Light)?\.svg$/, "");
  if (general) return { service: null, name: GENERAL_NAMES[base] ?? words(base).replace(/^./, (letter) => letter.toUpperCase()).replace(/ ([A-Z])([a-z])/g, (match, a, b) => ` ${a.toLowerCase()}${b}`) };
  const [servicePart, ...rest] = base.split("_");
  const service = SERVICE_NAMES[words(servicePart)] ?? words(servicePart);
  let resource = rest.map(words).join(" ");
  // "Amazon DynamoDB" + "Amazon DynamoDB Accelerator" → "Amazon DynamoDB Accelerator".
  if (resource.toLowerCase().startsWith(service.toLowerCase())) resource = resource.slice(service.length).trim();
  // "AWS Lambda" + "Lambda Function" → "AWS Lambda Function" (no repeated word at the seam).
  const serviceWords = service.split(" ");
  const resourceWords = resource.split(" ").filter(Boolean);
  while (resourceWords.length && serviceWords.at(-1)?.toLowerCase() === resourceWords[0].toLowerCase()) resourceWords.shift();
  return { service, name: [service, ...resourceWords].join(" ") };
}

const catalogFile = path.join(root, "src/lib/cloudIcons/aws.json");
const catalog = JSON.parse(await readFile(catalogFile, "utf8")).filter((icon) => !icon.resource);
const outDir = path.join(root, "public/aws-icons/resources");
await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const added = [];
const ids = new Set(catalog.map((icon) => icon.id));
const names = new Set(catalog.map((icon) => icon.name.toLowerCase()));
for (const folder of (await readdir(args.resources)).filter((name) => name.startsWith("Res_") && !/^Res_48/.test(name)).sort()) {
  const key = folder.replace(/^Res_/, "");
  const category = CATEGORY[key];
  if (!category) { console.warn(`Unknown resource folder ${folder}`); continue; }
  const general = key === "General-Icons";
  const dir = general ? path.join(args.resources, folder, "Res_48_Light") : path.join(args.resources, folder);
  for (const file of (await readdir(dir)).filter((name) => name.endsWith(".svg") && !/_Dark/.test(name) && !/Alternate|Aternate|alternate/.test(name)).sort()) {
    const { service, name } = parse(file, general);
    if (names.has(name.toLowerCase())) continue;
    names.add(name.toLowerCase());
    let slug = slugify(name);
    for (let n = 2; ids.has(`aws-res-${slug}`); n += 1) slug = `${slugify(name)}-${n}`;
    ids.add(`aws-res-${slug}`);
    await copyFile(path.join(dir, file), path.join(outDir, `${slug}.svg`));
    added.push({ id: `aws-res-${slug}`, name, category, src: `/aws-icons/resources/${slug}.svg`, resource: true, ...(service ? { service } : {}) });
  }
}
await writeFile(catalogFile, `${JSON.stringify([...catalog, ...added], null, 2)}\n`);
console.log(`aws: ${catalog.length} service and group icons, ${added.length} resource and general icons`);
