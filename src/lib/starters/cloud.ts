// Cloud architecture templates drawn once and filled per provider: three-tier web app,
// event-driven microservices, streaming analytics, static site and CDN, plus a lakehouse,
// multi-region active-active, and a hybrid VPN.

import { FILL } from "@/lib/shapes/kit";
import type { Provider } from "@/lib/preferences";
import type { DiagramStarter } from "@/lib/diagramStarters";
import { aws, azure, build, card, cloud, gen, tech } from "./dsl";

const PROVIDER_NAME = { aws: "AWS", gcp: "Google Cloud", azure: "Azure" } as const;
const NETWORK = { aws: "VPC", gcp: "VPC network", azure: "Virtual network" } as const;
type Names = Record<string, string>;
const icon = (provider: Provider, names: Names, key: string) => cloud(provider, names[key]);

const THREE_TIER: Record<Provider, Names> = {
  aws: { dns: "Amazon Route 53", cdn: "Amazon CloudFront", static: "Amazon Simple Storage Service", lb: "Elastic Load Balancing", app: "Amazon EC2", cache: "Amazon ElastiCache", db: "Amazon Aurora" },
  gcp: { dns: "Cloud DNS", cdn: "Cloud CDN", static: "Cloud Storage", lb: "Cloud Load Balancing", app: "Compute Engine", cache: "Memorystore", db: "Cloud SQL" },
  azure: { dns: "DNS Zones", cdn: "Front Door and CDN Profiles", static: "Storage Accounts", lb: "Application Gateways", app: "Virtual Machine", cache: "Cache Redis", db: "Azure Database PostgreSQL Server" },
};
const threeTier = (provider: Provider) => () => {
  const n = THREE_TIER[provider];
  return build({
    nodes: [
      ["user", 0, 1, "Users", gen("users")], ["dns", 1, 2, "DNS", icon(provider, n, "dns")], ["cdn", 1, 1, "CDN", icon(provider, n, "cdn")], ["static", 1, 0, "Static assets", icon(provider, n, "static")],
      ["lb", 2, 1, "Load balancer", icon(provider, n, "lb")], ["app1", 3, 0, "App (zone A)", icon(provider, n, "app")], ["app2", 3, 2, "App (zone B)", icon(provider, n, "app")],
      ["cache", 4, 1, "Cache", icon(provider, n, "cache")], ["db", 5, 0, "Primary database", icon(provider, n, "db")], ["replica", 5, 2, "Standby replica", icon(provider, n, "db")],
    ],
    links: [["user", "cdn"], ["user", "dns", "", "d"], ["cdn", "static", "", "v"], ["cdn", "lb"], ["lb", "app1"], ["lb", "app2"], ["app1", "cache"], ["app2", "cache"], ["app1", "db"], ["app2", "replica", "reads", "d"], ["db", "replica", "replication", "av"]],
    zones: [[2, 0, 4, 3, NETWORK[provider]]],
    hint: "size each tier, and name your zones, instance types, and database engine.",
  });
};

const EVENTS: Record<Provider, Names> = {
  aws: { gw: "Amazon API Gateway", fn: "AWS Lambda", bus: "Amazon EventBridge", dlq: "Amazon Simple Queue Service", db: "Amazon DynamoDB", email: "Amazon Simple Email Service" },
  gcp: { gw: "Cloud API Gateway", fn: "Cloud Run", bus: "Pub/Sub", dlq: "Pub/Sub", db: "Firestore", email: "Cloud Run" },
  azure: { gw: "API Management Services", fn: "Function Apps", bus: "Event Grid Topics", dlq: "Azure Service Bus", db: "Azure Cosmos DB", email: "Azure Communication Services" },
};
const eventDriven = (provider: Provider) => () => {
  const n = EVENTS[provider];
  return build({
    nodes: [
      ["client", 0, 1, "Clients", gen("monitor-smartphone")], ["gw", 1, 1, "API gateway", icon(provider, n, "gw")],
      ["orders", 2, 0, "Orders service", icon(provider, n, "fn")], ["payments", 2, 2, "Payments service", icon(provider, n, "fn")], ["bus", 3, 1, "Event bus", icon(provider, n, "bus")],
      ["dlq", 4, 1, "Dead-letter queue", icon(provider, n, "dlq")], ["inventory", 4, 0, "Inventory service", icon(provider, n, "fn")], ["notify", 4, 2, "Notifications", icon(provider, n, "fn")],
      ["stock", 5, 0, "Stock table", icon(provider, n, "db")], ["email", 5, 2, provider === "gcp" ? "Email (SendGrid)" : "Email", provider === "gcp" ? tech("sendgrid") : icon(provider, n, "email")],
    ],
    links: [["client", "gw"], ["gw", "orders"], ["gw", "payments"], ["orders", "bus", "OrderPlaced", "a"], ["payments", "bus", "PaymentTaken", "a"], ["bus", "inventory", "", "a"], ["bus", "notify", "", "a"], ["bus", "dlq", "failed", "d"], ["inventory", "stock"], ["notify", "email"]],
    hint: "name your events and the services that own them; each service keeps its own data.",
  });
};

const STREAMING: Record<Provider, Names> = {
  aws: { ingest: "Amazon Kinesis Data Streams", process: "Amazon Managed Service for Apache Flink", hot: "Amazon DynamoDB", archive: "Amazon Simple Storage Service", warehouse: "Amazon Redshift", alerts: "Amazon Simple Notification Service", dash: "Amazon Quick" },
  gcp: { ingest: "Pub/Sub", process: "Dataflow", hot: "Bigtable", archive: "Cloud Storage", warehouse: "BigQuery", alerts: "Cloud Monitoring", dash: "Looker" },
  azure: { ingest: "Event Hubs", process: "Stream Analytics Jobs", hot: "Azure Cosmos DB", archive: "Data Lake Storage Gen1", warehouse: "Azure Synapse Analytics", alerts: "Event Grid Topics", dash: "Power BI Embedded" },
};
const streaming = (provider: Provider) => () => {
  const n = STREAMING[provider];
  return build({
    nodes: [
      ["devices", 0, 1, "Devices and apps", gen("smartphone")], ["ingest", 1, 1, "Event stream", icon(provider, n, "ingest")], ["archive", 1, 2, "Raw archive", icon(provider, n, "archive")],
      ["process", 2, 1, "Stream processing", icon(provider, n, "process")], ["hot", 3, 0, "Hot store", icon(provider, n, "hot")], ["warehouse", 3, 2, "Warehouse", icon(provider, n, "warehouse")],
      ["alerts", 4, 0, "Alerts", icon(provider, n, "alerts")], ["dash", 4, 2, "Dashboards", icon(provider, n, "dash")],
    ],
    links: [["devices", "ingest", "events", "a"], ["ingest", "archive", "", "v"], ["ingest", "process", "", "a"], ["process", "hot", "aggregates"], ["process", "warehouse"], ["hot", "alerts", "thresholds"], ["warehouse", "dash"]],
    hint: "set the window sizes, the metrics you aggregate, and how long raw events are kept.",
  });
};

const STATIC: Record<Provider, Names> = {
  aws: { dns: "Amazon Route 53", cdn: "Amazon CloudFront", bucket: "Amazon Simple Storage Service", cert: "AWS Certificate Manager", waf: "AWS WAF", fn: "AWS Lambda" },
  gcp: { dns: "Cloud DNS", cdn: "Cloud CDN", bucket: "Cloud Storage", cert: "Certificate Manager", waf: "Cloud Armor", fn: "Cloud Functions" },
  azure: { dns: "DNS Zones", cdn: "Front Door and CDN Profiles", bucket: "Storage Accounts", cert: "Key Vaults", waf: "Web Application Firewall Policies(WAF)", fn: "Function Apps" },
};
const staticSite = (provider: Provider) => () => {
  const n = STATIC[provider];
  return build({
    nodes: [
      ["user", 0, 1, "Visitors", gen("users")], ["dns", 1, 1, "DNS", icon(provider, n, "dns")], ["cdn", 2, 1, "CDN", icon(provider, n, "cdn")],
      ["cert", 2, 0, "TLS certificate", icon(provider, n, "cert")], ["waf", 2, 2, "WAF", icon(provider, n, "waf")],
      ["bucket", 3, 0, "Site files", icon(provider, n, "bucket")], ["fn", 3, 2, "API functions", icon(provider, n, "fn")], ["ci", 4, 0, "CI deploy", tech("githubactions")],
    ],
    links: [["user", "dns"], ["dns", "cdn"], ["cdn", "cert", "", "dv"], ["cdn", "waf", "", "dv"], ["cdn", "bucket", "/*"], ["cdn", "fn", "/api/*"], ["ci", "bucket", "upload"]],
    hint: "add your domain, cache rules, and the paths that go to functions.",
  });
};

const lakehouse = () => build({
  nodes: [
    ["app", 0, 0, "App database", tech("postgresql")], ["events", 0, 1, "Event stream", tech("apachekafka")], ["files", 0, 2, "Files and SaaS", gen("file-text")],
    ["ingest", 1, 1, "Ingest (CDC, batch)", card(FILL.grey)], ["orchestrate", 1, 3, "Orchestration", tech("apacheairflow")],
    ["bronze", 2, 1, "Bronze: raw", card("#ffe8cc")], ["silver", 3, 1, "Silver: clean", card(FILL.grey)], ["gold", 4, 1, "Gold: business", card(FILL.yellow)],
    ["spark", 3, 0, "Spark jobs", tech("apachespark")], ["dbt", 4, 0, "dbt models", tech("dbt")], ["storage", 3, 2, "Object storage", tech("minio")],
    ["bi", 5, 0, "BI dashboards", tech("tableau")], ["ml", 5, 1, "ML features", gen("brain")], ["sql", 5, 2, "Ad hoc SQL", tech("trino")],
  ],
  links: [["app", "ingest"], ["events", "ingest"], ["files", "ingest"], ["ingest", "bronze"], ["bronze", "silver"], ["silver", "gold"], ["spark", "silver", "", "dv"], ["dbt", "gold", "", "dv"],
    ["silver", "storage", "tables", "dv"], ["gold", "bi"], ["gold", "ml"], ["gold", "sql"], ["orchestrate", "ingest", "schedules", "dv"]],
  zones: [[2, 0, 3, 3, "Lakehouse (open table format)"]],
  hint: "name your sources and tables per layer, and who owns each gold dataset.",
});

const activeActive = () => build({
  nodes: [
    ["users", 0, 1, "Users", gen("users")], ["dns", 1, 1, "Route 53 (latency)", aws("Amazon Route 53")],
    ["albA", 2, 0, "Load balancer", aws("Elastic Load Balancing")], ["appA", 3, 0, "ECS service", aws("Amazon Elastic Container Service")], ["dbA", 4, 0, "DynamoDB", aws("Amazon DynamoDB")],
    ["albB", 2, 2, "Load balancer", aws("Elastic Load Balancing")], ["appB", 3, 2, "ECS service", aws("Amazon Elastic Container Service")], ["dbB", 4, 2, "DynamoDB", aws("Amazon DynamoDB")],
  ],
  links: [["users", "dns"], ["dns", "albA"], ["dns", "albB"], ["albA", "appA"], ["appA", "dbA"], ["albB", "appB"], ["appB", "dbB"], ["dbA", "dbB", "global table", "2av"]],
  zones: [[2, 0, 3, 1, "Region us-east-1", "#e8590c"], [2, 2, 3, 1, "Region eu-west-1", "#e8590c"]],
  hint: "decide how writes conflict, what fails over, and your recovery time and point objectives.",
});

const activeActiveAzure = () => build({
  nodes: [
    ["users", 0, 1, "Users", gen("users")], ["fd", 1, 1, "Front Door", azure("Front Door and CDN Profiles")],
    ["appA", 2, 0, "App Service", azure("App Services")], ["cacheA", 3, 0, "Redis", azure("Cache Redis")], ["dbA", 4, 0, "Cosmos DB", azure("Azure Cosmos DB")],
    ["appB", 2, 2, "App Service", azure("App Services")], ["cacheB", 3, 2, "Redis", azure("Cache Redis")], ["dbB", 4, 2, "Cosmos DB", azure("Azure Cosmos DB")],
  ],
  links: [["users", "fd"], ["fd", "appA"], ["fd", "appB"], ["appA", "cacheA"], ["cacheA", "dbA"], ["appB", "cacheB"], ["cacheB", "dbB"], ["dbA", "dbB", "multi-region writes", "2av"]],
  zones: [[2, 0, 3, 1, "West Europe", "#0078d4"], [2, 2, 3, 1, "North Europe", "#0078d4"]],
  hint: "set the Front Door health probes and Cosmos DB consistency level.",
});

const hybridVpn = () => build({
  nodes: [
    ["users", 0, 0, "Office users", gen("users")], ["ad", 0, 2, "Directory", gen("server")], ["router", 1, 1, "VPN device", gen("router")],
    ["vgw", 2, 1, "VPN gateway", azure("Virtual Network Gateways")], ["fw", 3, 1, "Azure Firewall", azure("Firewalls")], ["bastion", 3, 2, "Bastion", azure("Bastions")],
    ["vm", 4, 0, "App VMs", azure("Virtual Machine")], ["sql", 4, 2, "SQL Database", azure("SQL Database")],
  ],
  links: [["users", "router"], ["ad", "router"], ["router", "vgw", "IPsec tunnel", "2d"], ["vgw", "fw"], ["fw", "vm"], ["fw", "sql"]],
  zones: [[0, 0, 2, 3, "On premises", "#495057"], [2, 0, 3, 3, "Azure hub network", "#0078d4"]],
  hint: "list the address ranges on each side and which traffic the firewall allows.",
});

const perCloud = (id: string, name: string, keywords: string, description: string, make: (provider: Provider) => () => ReturnType<typeof build>): DiagramStarter[] =>
  (["aws", "gcp", "azure"] as const).map((provider) => ({
    id: `${id}-${provider}`, name, kind: "Architecture", provider, keywords: `${keywords} ${PROVIDER_NAME[provider].toLowerCase()}`, description: `${description} (${PROVIDER_NAME[provider]})`, build: make(provider),
  }));

export const CLOUD_STARTERS: DiagramStarter[] = [
  ...perCloud("ar-three-tier", "Three-tier web app", "three tier web app load balancer database cache multi az", "CDN, load balancer, app servers in two zones, cache, and a replicated database", threeTier),
  ...perCloud("ar-events", "Event-driven microservices", "event driven microservices event bus pub sub async dead letter", "Services publish events to a bus; consumers react, with a dead-letter queue", eventDriven),
  ...perCloud("ar-streaming", "Streaming analytics", "streaming real time analytics kinesis pub sub event hubs flink dataflow", "Events flow through stream processing into a hot store and a warehouse", streaming),
  ...perCloud("ar-static", "Static site and CDN", "static site cdn jamstack hosting bucket waf", "A static site served from a CDN, with a WAF, certificate, and API functions", staticSite),
  { id: "ar-lakehouse", name: "Data lakehouse", kind: "Architecture", keywords: "lakehouse medallion bronze silver gold delta iceberg spark dbt", description: "Sources flow through bronze, silver, and gold layers to BI, ML, and SQL.", build: lakehouse },
  { id: "ar-active-aws", name: "Multi-region active-active", kind: "Architecture", provider: "aws", keywords: "multi region active active disaster recovery global table latency routing", description: "Two live regions behind latency routing, with DynamoDB global tables (AWS).", build: activeActive },
  { id: "ar-active-azure", name: "Multi-region active-active", kind: "Architecture", provider: "azure", keywords: "multi region active active disaster recovery cosmos front door", description: "Two live regions behind Front Door, with multi-region Cosmos DB (Azure).", build: activeActiveAzure },
  { id: "ar-hybrid-vpn", name: "Hybrid VPN", kind: "Architecture", provider: "azure", keywords: "hybrid vpn site to site on premises ipsec hub firewall", description: "An office network connected to an Azure hub over a site-to-site VPN.", build: hybridVpn },
];
