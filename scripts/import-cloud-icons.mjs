// Imports the official Azure and Google Cloud icon packs into public/cloud-icons
// and writes src/lib/cloudIcons/{azure,gcp}.json. SVG artwork is copied byte for byte.
//
// Usage:
//   node scripts/import-cloud-icons.mjs --azure <Azure_Public_Service_Icons dir> \
//     --gcp-core <Unique Icons dir> --gcp-category <Category Icons dir> --gcp-legacy <legacy dir>
//
// Sources: https://learn.microsoft.com/azure/architecture/icons/ and https://cloud.google.com/icons

import { copyFile, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = Object.fromEntries(process.argv.slice(2).reduce((pairs, value, index, all) => (value.startsWith("--") ? [...pairs, [value.slice(2), all[index + 1]]] : pairs), []));

const slugify = (value) => value.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const titleCase = (value) => value.replace(/\b([a-z])/g, (match) => match.toUpperCase());

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.isFile() && entry.name.toLowerCase().endsWith(".svg") ? [full] : [];
  }));
  return nested.flat();
}

async function emit(provider, icons) {
  const outDir = path.join(root, "public/cloud-icons", provider);
  await rm(outDir, { recursive: true, force: true });
  const catalog = [];
  const ids = new Set();
  for (const icon of icons.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))) {
    const categorySlug = slugify(icon.category);
    let slug = slugify(icon.name);
    let id = `${provider}-${categorySlug}-${slug}`;
    for (let n = 2; ids.has(id); n += 1) { slug = `${slugify(icon.name)}-${n}`; id = `${provider}-${categorySlug}-${slug}`; }
    ids.add(id);
    const relative = `${categorySlug}/${slug}.svg`;
    await mkdir(path.join(outDir, categorySlug), { recursive: true });
    await copyFile(icon.file, path.join(outDir, relative));
    catalog.push({ id, name: icon.name, category: icon.category, src: `/cloud-icons/${provider}/${relative}` });
  }
  await mkdir(path.join(root, "src/lib/cloudIcons"), { recursive: true });
  await writeFile(path.join(root, "src/lib/cloudIcons", `${provider}.json`), `${JSON.stringify(catalog, null, 2)}\n`);
  console.log(`${provider}: ${catalog.length} icons in ${new Set(catalog.map((icon) => icon.category)).size} categories`);
}

// ── Azure ────────────────────────────────────────────────────────────────────

const AZURE_CATEGORY = {
  "ai + machine learning": "AI + Machine Learning", "app services": "App Services", "azure ecosystem": "Azure Ecosystem",
  "hybrid + multicloud": "Hybrid + Multicloud", "management + governance": "Management + Governance", "iot": "IoT",
  "devops": "DevOps", "migrate": "Migration", "migration": "Migration", "menu": "General", "new icons": "New",
  "intune": "Intune", "other": "Other",
};
const AZURE_WORDS = { Ai: "AI", Api: "API", Apis: "APIs", Sql: "SQL", Vm: "VM", Vms: "VMs", Iot: "IoT", Dns: "DNS", Nat: "NAT", Vpn: "VPN", Ddos: "DDoS", Hdinsight: "HDInsight", Aks: "AKS", Aca: "ACA", Mysql: "MySQL", Postgresql: "PostgreSQL", Cdn: "CDN", Ip: "IP", Os: "OS", Sap: "SAP", Hpc: "HPC", Ssh: "SSH" };

async function importAzure(dir) {
  const files = await walk(path.join(dir, "Icons"));
  const byName = new Map();
  for (const file of files) {
    const folder = path.basename(path.dirname(file));
    const category = AZURE_CATEGORY[folder] ?? titleCase(folder);
    const name = path.basename(file, ".svg")
      .replace(/^\d+\s*-icon-service-/i, "")
      .replace(/-/g, " ").replace(/\s+/g, " ").trim()
      .split(" ").map((word) => AZURE_WORDS[word] ?? word).join(" ");
    const key = name.toLowerCase();
    const existing = byName.get(key);
    // The pack repeats icons across folders; keep the most specific category.
    const rank = (value) => (value === "Other" ? 2 : value === "General" || value === "New" ? 1 : 0);
    if (!existing || rank(category) < rank(existing.category)) byName.set(key, { name, category, file });
  }
  await emit("azure", [...byName.values()]);
}

// ── Google Cloud ─────────────────────────────────────────────────────────────

const GCP_WORDS = { api: "API", apis: "APIs", sql: "SQL", ai: "AI", gke: "GKE", gpu: "GPU", tpu: "TPU", hsm: "HSM", ekm: "EKM", cdn: "CDN", dns: "DNS", nat: "NAT", vpn: "VPN", ip: "IP", ids: "IDS", iot: "IoT", os: "OS", vmware: "VMware", gce: "GCE", qna: "QnA", nlp: "NLP", cx: "CX", automl: "AutoML", bigquery: "BigQuery", bigtable: "Bigtable", pubsub: "Pub/Sub", vertexai: "Vertex AI", tensorflow: "TensorFlow", beyondcorp: "BeyondCorp", dataproc: "Dataproc", dataplex: "Dataplex", powershell: "PowerShell", kuberun: "KubeRun", "on-prem": "on-prem" };

const GCP_LEGACY_CATEGORIES = [
  ["AI & Machine Learning", /automl|ai_|_ai|vertex|dialogflow|vision|speech|text-to|translation|natural_language|tensorflow|document_ai|recommendations|contact_center|agent_assist|datalab|data_labeling|inference|tpu|gpu|visual_inspection|media_translation|healthcare_nlp|video_intelligence|optimization_ai|advanced_agent|quantum/],
  ["Data Analytics", /bigquery|dataflow|dataproc|dataprep|data_fusion|composer|pubsub|data_catalog|analytics_hub|datastream|dataplex|looker|data_studio|data_qna|genomics|datashare|data_transfer|catalog|data_layers/],
  ["Databases", /sql|spanner|bigtable|firestore|datastore|memorystore|database_migration|dataproc_metastore/],
  ["Storage", /storage|filestore|persistent_disk|local_ssd|transfer/],
  ["Networking", /network|cdn|dns|nat|vpn|interconnect|load_balancing|router|routes|armor|firewall|external_ip|virtual_private_cloud|traffic_director|private_service|private_connectivity|connectivity_test|service_discovery|domains|media_edge|tier/],
  ["Security & Identity", /security|iam|identity|key_|kms|secret|certificate|beyondcorp|binary_authorization|access_context|assured|data_loss|phishing|web_risk|risk_manager|hsm|ekm|permissions|policy|workload_identity|access_justification|datapol|ids$|cloud_ids/],
  ["Containers", /kubernetes|gke|anthos|container|kuberun|migrate_for_anthos|artifact_registry|cloud_run_for/],
  ["Serverless", /cloud_run|functions|app_engine|eventarc|workflows|cloud_tasks|cloud_scheduler|api_gateway|endpoints/],
  ["Compute", /compute|bare_metal|vmware|batch|gce|os_|migrate_for_compute/],
  ["DevOps & Operations", /build|deploy|code|shell|debugger|profiler|trace|logging|monitoring|error_reporting|ops|stackdriver|audit|test_lab|source|tools_for|performance|deployment_manager|configuration|runtime_config/],
  ["Integration & APIs", /api|apigee|integration|connectors|developer_portal/],
];

const gcpLegacyName = (slug) => slug.replace(/_-_/g, " – ").split(/_/).map((word) => GCP_WORDS[word] ?? word.split("-").map((part) => GCP_WORDS[part] ?? titleCase(part)).join("-")).join(" ").replace(/\bAnd\b/g, "and").replace(/\bFor\b/g, "for");

async function importGcp(coreDir, categoryDir, legacyDir) {
  const icons = new Map();
  const add = (name, category, file) => { if (!icons.has(name.toLowerCase())) icons.set(name.toLowerCase(), { name, category, file }); };

  // 2025 product icons: one folder per product, an SVG subfolder with the color variant.
  for (const file of await walk(coreDir)) {
    if (!/color/i.test(path.basename(file))) continue;
    const name = path.basename(path.dirname(path.dirname(file)));
    const key = name.toLowerCase().replace(/\s+/g, "_");
    const special = { gke: "Containers", apigee: "Integration & APIs", mandiant: "Security & Identity", "threat_intelligence": "Security & Identity", "security_operations": "Security & Identity", hyperdisk: "Storage", alloydb: "Databases", "ai_hypercomputer": "AI & Machine Learning", "distributed_cloud": "Compute" };
    add(name, special[key] ?? GCP_LEGACY_CATEGORIES.find(([, pattern]) => pattern.test(key))?.[0] ?? "Management & Other", file);
  }
  for (const file of await walk(categoryDir)) {
    if (!/color/i.test(path.basename(file))) continue;
    add(`${path.basename(path.dirname(path.dirname(file))).replace(/ _ /g, " & ")} (category)`, "Categories", file);
  }
  const legacyAliases = { google_kubernetes_engine: "GKE", vertexai: "Vertex AI", cloud_spanner: "Cloud Spanner", cloud_sql: "Cloud SQL", cloud_storage: "Cloud Storage", cloud_run: "Cloud Run", compute_engine: "Compute Engine", bigquery: "BigQuery", looker: "Looker", anthos: "Anthos", apigee_api_platform: "Apigee", security_command_center: "Security Command Center" };
  for (const file of await walk(legacyDir)) {
    const slug = path.basename(file, ".svg");
    const name = legacyAliases[slug] ?? gcpLegacyName(slug);
    if (icons.has(name.toLowerCase())) continue; // the 2025 icon replaces the legacy one
    const category = GCP_LEGACY_CATEGORIES.find(([, pattern]) => pattern.test(slug))?.[0] ?? "Management & Other";
    add(name, category, file);
  }
  await emit("gcp", [...icons.values()]);
}

if (args.azure) await importAzure(args.azure);
if (args["gcp-core"] && args["gcp-category"] && args["gcp-legacy"]) await importGcp(args["gcp-core"], args["gcp-category"], args["gcp-legacy"]);
