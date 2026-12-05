// Importance ranking for the library. Every item gets a tier: Essentials (0), Popular (1), or
// everything else (2). Lists are sorted by tier and position, never A–Z, so the services and
// tools people reach for most lead every list. Local usage nudges items up; it stays on the device.

import type { Provider } from "@/lib/preferences";

/** The services most architecture diagrams use, per cloud, in order. */
export const CLOUD_ESSENTIALS: Record<Provider, string[]> = {
  aws: [
    "aws-compute-aws-lambda", "aws-compute-amazon-ec2", "aws-storage-amazon-simple-storage-service", "aws-databases-amazon-dynamodb",
    "aws-networking-content-delivery-amazon-api-gateway", "aws-databases-amazon-rds", "aws-databases-amazon-aurora", "aws-networking-content-delivery-amazon-cloudfront",
    "aws-networking-content-delivery-elastic-load-balancing", "aws-networking-content-delivery-amazon-route-53", "aws-networking-content-delivery-amazon-virtual-private-cloud",
    "aws-containers-amazon-elastic-kubernetes-service", "aws-containers-amazon-elastic-container-service", "aws-containers-aws-fargate",
    "aws-application-integration-amazon-simple-queue-service", "aws-application-integration-amazon-simple-notification-service", "aws-application-integration-amazon-eventbridge",
    "aws-application-integration-aws-step-functions", "aws-security-identity-amazon-cognito", "aws-security-identity-aws-identity-and-access-management",
    "aws-management-tools-amazon-cloudwatch", "aws-databases-amazon-elasticache", "aws-artificial-intelligence-amazon-bedrock", "aws-analytics-amazon-kinesis",
    "aws-analytics-amazon-sagemaker", "aws-security-identity-aws-secrets-manager", "aws-security-identity-aws-waf", "aws-analytics-amazon-redshift",
    "aws-security-identity-aws-key-management-service", "aws-analytics-amazon-opensearch-service", "aws-containers-amazon-elastic-container-registry",
  ],
  gcp: [
    "gcp-serverless-cloud-run", "gcp-compute-compute-engine", "gcp-containers-gke", "gcp-storage-cloud-storage", "gcp-databases-cloud-sql",
    "gcp-serverless-cloud-functions", "gcp-data-analytics-bigquery", "gcp-data-analytics-pub-sub", "gcp-databases-firestore",
    "gcp-networking-cloud-load-balancing", "gcp-networking-cloud-cdn", "gcp-networking-cloud-dns", "gcp-networking-virtual-private-cloud",
    "gcp-security-and-identity-identity-and-access-management", "gcp-ai-and-machine-learning-vertex-ai", "gcp-databases-cloud-spanner",
    "gcp-databases-memorystore", "gcp-data-analytics-dataflow", "gcp-integration-and-apis-apigee", "gcp-networking-cloud-armor",
    "gcp-security-and-identity-secret-manager", "gcp-devops-and-operations-cloud-monitoring", "gcp-containers-artifact-registry", "gcp-databases-bigtable",
    "gcp-devops-and-operations-cloud-logging", "gcp-serverless-eventarc", "gcp-serverless-workflows", "gcp-serverless-cloud-tasks",
  ],
  azure: [
    "azure-compute-function-apps", "azure-app-services-app-services", "azure-compute-virtual-machine", "azure-compute-kubernetes-services",
    "azure-other-container-apps-environments", "azure-storage-storage-accounts", "azure-databases-sql-database", "azure-databases-azure-cosmos-db",
    "azure-networking-virtual-networks", "azure-devops-api-management-services", "azure-networking-front-door-and-cdn-profiles", "azure-networking-application-gateways",
    "azure-networking-load-balancers", "azure-networking-dns-zones", "azure-integration-azure-service-bus", "azure-analytics-event-hubs",
    "azure-integration-event-grid-topics", "azure-security-key-vaults", "azure-ai-machine-learning-azure-openai", "azure-ai-machine-learning-ai-foundry",
    "azure-management-governance-monitor", "azure-devops-application-insights", "azure-databases-cache-redis", "azure-integration-logic-apps",
    "azure-containers-container-registries", "azure-networking-firewalls", "azure-databases-azure-database-postgresql-server", "azure-analytics-log-analytics-workspaces",
  ],
};

/**
 * Technology brands by how often they appear in architecture diagrams, as normalized names
 * (lowercase letters and digits). The first 40 are Essentials; the rest are Popular.
 */
export const TECH_POPULAR = [
  // Essentials
  "postgresql", "mysql", "mongodb", "redis", "kafka", "docker", "kubernetes", "github", "python", "nodejs", "react", "typescript",
  "javascript", "go", "java", "openai", "anthropic", "claude", "nginx", "terraform", "elasticsearch", "rabbitmq", "grafana", "prometheus",
  "gitlab", "nextjs", "snowflake", "databricks", "stripe", "slack", "cloudflare", "vercel", "githubactions", "rust", "langchain",
  "huggingface", "gemini", "ollama", "graphql", "linux",
  // Popular
  "sqlite", "mariadb", "cassandra", "dynamodb", "neo4j", "clickhouse", "duckdb", "supabase", "firebase", "cockroachdb", "couchbase", "influxdb",
  "timescale", "opensearch", "memcached", "valkey", "etcd", "pinecone", "weaviate", "qdrant", "milvus", "chroma", "pgvector", "bigquery",
  "redshift", "apachespark", "spark", "flink", "airflow", "dbt", "fivetran", "airbyte", "trino", "presto", "iceberg", "deltalake", "hive",
  "hadoop", "beam", "nifi", "pulsar", "nats", "redpanda", "confluent", "activemq", "zeromq", "debezium", "kafkaconnect", "superset", "metabase",
  "looker", "tableau", "powerbi", "mixpanel", "amplitude", "segment", "posthog", "pytorch", "tensorflow", "keras", "scikitlearn", "jax",
  "llamaindex", "vllm", "ray", "mlflow", "kubeflow", "weightsandbiases", "wandb", "jupyter", "pandas", "numpy", "mistral", "mistralai", "meta",
  "llama", "cohere", "deepseek", "perplexity", "groq", "replicate", "togetherai", "openrouter", "nvidia", "langsmith", "langfuse", "cursor",
  "githubcopilot", "copilot", "datadog", "newrelic", "dynatrace", "splunk", "sentry", "pagerduty", "opsgenie", "honeycomb", "opentelemetry",
  "jaeger", "zipkin", "loki", "grafanaloki", "tempo", "mimir", "fluentd", "fluentbit", "vector", "kibana", "logstash", "elastic", "helm",
  "argo", "argocd", "flux", "istio", "linkerd", "envoy", "consul", "vault", "nomad", "packer", "vagrant", "pulumi", "ansible", "chef", "puppet",
  "opentofu", "crossplane", "cilium", "calico", "traefik", "haproxy", "kong", "caddy", "apache", "tomcat", "jenkins", "circleci", "travisci",
  "buildkite", "tekton", "spinnaker", "sonarqube", "artifactory", "jfrog", "nexus", "bitbucket", "git", "npm", "yarn", "pnpm", "bun", "deno",
  "webpack", "vite", "storybook", "jest", "playwright", "cypress", "selenium", "postman", "swagger", "openapi", "grpc", "websocket", "mqtt",
  "kotlin", "swift", "csharp", "dotnet", "php", "ruby", "scala", "elixir", "erlang", "haskell", "c", "cplusplus", "dart", "flutter", "r",
  "vuejs", "vue", "angular", "svelte", "sveltekit", "nuxt", "remix", "astro", "solid", "tailwindcss", "django", "fastapi", "flask", "spring",
  "springboot", "rails", "rubyonrails", "laravel", "express", "nestjs", "fastify", "hono", "android", "apple", "ios", "windows", "ubuntu",
  "debian", "redhat", "centos", "alpinelinux", "auth0", "okta", "keycloak", "microsoftentraid", "clerk", "onelogin", "letsencrypt",
  "snyk", "wiz", "crowdstrike", "paloaltonetworks", "zscaler", "akamai", "fastly", "netlify", "heroku", "flyio", "render", "railway",
  "digitalocean", "linode", "hetzner", "oracle", "ibm", "alibabacloud", "twilio", "sendgrid", "mailchimp", "intercom", "zendesk", "hubspot",
  "salesforce", "sap", "shopify", "paypal", "adyen", "plaid", "square", "jira", "confluence", "notion", "linear", "asana", "trello",
  "figma", "miro", "discord", "microsoftteams", "zoom", "whatsapp", "telegram", "gmail", "googledrive", "dropbox", "box", "algolia",
  "meilisearch", "typesense", "contentful", "sanity", "strapi", "wordpress", "temporal", "celery", "sidekiq", "minio", "ceph",
];

/** The generic concepts people draw most, in order. */
export const GENERIC_ESSENTIALS = [
  "generic:user", "generic:users", "generic:laptop", "generic:smartphone", "generic:server", "generic:database", "generic:cloud", "generic:globe",
  "generic:monitor", "generic:building", "generic:file-text", "generic:folder", "generic:mail", "generic:message-square", "generic:bell",
  "generic:lock", "generic:key", "generic:shield-check", "generic:settings", "generic:bot", "generic:workflow", "generic:zap", "generic:clock",
  "generic:calendar", "generic:chart-bar", "generic:credit-card", "generic:shopping-cart", "generic:truck", "generic:package", "generic:triangle-alert",
];

const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const TECH_ORDER = new Map(TECH_POPULAR.map((key, index) => [key, index] as const));
const TECH_ESSENTIAL_COUNT = 40;
const CLOUD_ORDER = new Map(Object.values(CLOUD_ESSENTIALS).flatMap((list) => list.map((id, index) => [id, index] as const)));
const GENERIC_ORDER = new Map(GENERIC_ESSENTIALS.map((id, index) => [id, index] as const));

/** Position in the tech popularity list for a logo, matching its id or name (with or without "Apache"). */
export function techPosition(id: string, name: string): number | undefined {
  const keys = [id.replace(/^tech:/, ""), normalize(name)];
  for (const key of keys) {
    const position = TECH_ORDER.get(key) ?? TECH_ORDER.get(key.replace(/^apache/, ""));
    if (position !== undefined) return position;
  }
  return undefined;
}

/** A sort key: tier × 1000 + position. Lower comes first. */
export function importance(item: { id: string; name: string; extended?: boolean }): number {
  const cloud = CLOUD_ORDER.get(item.id);
  if (cloud !== undefined) return cloud;
  const generic = GENERIC_ORDER.get(item.id);
  if (generic !== undefined) return generic;
  // So do AWS resource icons (S3 bucket, Lambda function) and the long tail of generic icons.
  if (item.id.startsWith("aws-res-") || item.extended) return 2500;
  if (item.id.startsWith("tech:")) {
    const position = techPosition(item.id, item.name);
    if (position !== undefined) return position < TECH_ESSENTIAL_COUNT ? position : 1000 + position;
  }
  return 2000;
}

export const isEssential = (item: { id: string; name: string }) => importance(item) < 1000;

/** Sorts by importance, keeping the original order within a tier. */
export function byImportance<T extends { id: string; name: string }>(items: readonly T[], usage?: Usage): T[] {
  return items
    .map((item, index) => ({ item, index, rank: importance(item) - usageBoost(usage, item.id) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.item);
}

// ── Search scoring ───────────────────────────────────────────────────────────

/**
 * How well an item matches a search; lower is better, undefined is no match. Every word must
 * appear in the name, aliases, or keywords. Exact names and aliases beat prefixes, which beat
 * word starts, which beat anything else. Importance breaks ties.
 */
type Indexed = { name: string; aliases: string[]; haystack: string; bare: string; normName: string; normBare: string; tokens: string[]; nameWords: string[] };
/**
 * The search index (plan 6, Q1): each catalog item's lowercased fields are prepared once
 * and reused for every keystroke, instead of being rebuilt for thousands of items per query.
 */
const INDEX = new WeakMap<object, Indexed>();
function indexed(item: { name: string; aliases?: readonly string[]; keywords?: string }): Indexed {
  let entry = INDEX.get(item);
  if (entry) return entry;
  const name = item.name.toLowerCase();
  const aliases = (item.aliases ?? []).map((alias) => alias.toLowerCase());
  const bare = name.replace(/^(amazon|aws|azure|google cloud|google|apache|microsoft) /, "");
  entry = {
    name, aliases, bare,
    haystack: `${name} ${aliases.join(" ")} ${item.keywords ?? ""}`.toLowerCase(),
    normName: normalize(name), normBare: normalize(bare),
    tokens: (item.keywords ?? "").toLowerCase().split(/\s+/),
    nameWords: name.split(/[\s/().,-]+/),
  };
  INDEX.set(item, entry);
  return entry;
}

export function matchScore(needle: string, item: { name: string; aliases?: readonly string[]; keywords?: string }): number | undefined {
  const phrase = needle.trim().toLowerCase();
  if (!phrase) return undefined;
  const words = phrase.split(/\s+/);
  const { name, aliases, haystack, bare, normName, normBare, tokens, nameWords } = indexed(item);
  if (!words.every((word) => haystack.includes(word))) return undefined;
  const compact = normalize(phrase);
  if (name === phrase || bare === phrase || normName === compact || normBare === compact) return 0;
  // An alias, or a prefix that is most of the name ("postgres" for PostgreSQL), is nearly exact.
  if (aliases.includes(phrase) || (normBare.startsWith(compact) && compact.length >= 0.7 * normBare.length)) return 1;
  // A name prefix, or the whole query as a whole word of the name ("chart" in "Bar chart"): importance decides between them.
  if (name.startsWith(phrase) || bare.startsWith(phrase) || (words.length === 1 && nameWords.includes(phrase))) return 2;
  if (aliases.some((alias) => alias.startsWith(phrase)) || tokens.includes(phrase)) return 3;
  if (nameWords.some((part) => part.startsWith(words[0]))) return 4;
  return 6;
}

/** Combines match quality and importance into one sort key (lower first). */
export const searchRank = (score: number, item: { id: string; name: string }, usage?: Usage) =>
  score * 10_000 + importance(item) - usageBoost(usage, item.id) + Math.min(item.name.length, 60) / 100;

// ── Local usage ──────────────────────────────────────────────────────────────

export type Usage = Record<string, number>;

/** Items used often rise within their tier, by at most half a tier. */
export const usageBoost = (usage: Usage | undefined, id: string) => Math.min(500, (usage?.[id] ?? 0) * 60);
