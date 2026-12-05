import { describe, expect, it } from "vitest";
import { searchAllIcons } from "@/lib/librarySearch";
import tech from "@/lib/iconPacks/tech.json";
import generic from "@/lib/iconPacks/generic.json";
import kubernetes from "@/lib/iconPacks/kubernetes.json";
import type { PackIcon } from "@/lib/iconPacks";

const packs = [
  ...tech.map((icon) => ({ ...icon, pack: "tech" })),
  ...generic.map((icon) => ({ ...icon, pack: "generic" })),
  ...kubernetes.map((icon) => ({ ...icon, pack: "kubernetes" })),
] as PackIcon[];

/**
 * Things architecture, product, and planning diagrams need. Each must find a real icon (never a
 * labeled placeholder) among the first three results. Brands still waiting on I3/I4 are in WAITING.
 */
const MUST_HAVE = {
  actors: ["user", "users", "customer", "admin", "developer", "team", "bot", "client", "mobile", "laptop", "browser", "desktop", "tablet", "iot device", "partner"],
  network: ["internet", "dns", "cdn", "load balancer", "firewall", "vpn", "router", "switch", "gateway", "api gateway", "nat gateway", "subnet", "vpc", "wifi", "proxy", "waf"],
  compute: ["server", "virtual machine", "container", "kubernetes", "pod", "function", "serverless", "lambda", "batch", "cron", "worker", "gpu", "cluster", "autoscaling"],
  data: ["database", "sql", "nosql", "cache", "redis", "queue", "stream", "kafka", "data warehouse", "data lake", "bucket", "object storage", "file storage", "backup", "search", "etl", "table", "spreadsheet", "analytics", "dashboard"],
  security: ["lock", "key", "secret", "certificate", "identity", "sso", "mfa", "shield", "audit", "encryption", "password", "fingerprint"],
  integration: ["webhook", "api", "event", "event bus", "notification", "email", "sms", "chat", "message queue", "pub sub", "workflow", "scheduler"],
  observability: ["logs", "metrics", "monitoring", "alert", "tracing", "health check"],
  delivery: ["git", "github", "gitlab", "ci", "pipeline", "build", "deploy", "docker", "terraform", "artifact", "registry", "release"],
  ai: ["llm", "ai agent", "vector database", "embeddings", "openai", "anthropic", "hugging face", "model", "gpu", "rag"],
  business: ["payment", "invoice", "cart", "order", "shipping", "warehouse", "store", "bank", "money", "report", "document", "calendar", "clock", "location", "map", "phone", "video", "image", "settings", "warning", "error", "success"],
  brands: ["postgresql", "mysql", "mongodb", "elasticsearch", "rabbitmq", "nginx", "react", "node", "python", "java", "go", "rust", "typescript", "grafana", "prometheus", "datadog", "slack", "jira", "stripe", "auth0", "okta", "vercel", "cloudflare", "snowflake", "databricks", "airflow", "spark", "graphql", "helm", "argo", "istio", "vault"],
};
const WAITING = new Set<string>([]);

describe("icon coverage", () => {
  const cases = Object.entries(MUST_HAVE).flatMap(([group, queries]) => queries.map((query) => ({ group, query })));

  it("covers at least 150 must-have concepts", () => expect(cases.length).toBeGreaterThanOrEqual(150));

  it("finds a real icon for every must-have concept", () => {
    const missing = cases.filter(({ query }) => !WAITING.has(query)).filter(({ query }) => {
      const top = searchAllIcons(query, packs).slice(0, 3);
      return !top.some((hit) => !(hit.kind === "pack-icon" && hit.icon.placeholder));
    }).map(({ group, query }) => `${group}: ${query}`);
    expect(missing).toEqual([]);
  });
});
