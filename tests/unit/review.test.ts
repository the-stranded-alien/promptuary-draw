import { describe, expect, it } from "vitest";
import { reviewArchitecture } from "@/lib/review";

let n = 0;
const text = (value: string, containerId?: string) => ({ id: `t${n++}`, type: "text", text: value, containerId: containerId ?? null, isDeleted: false });
const shape = (id: string) => ({ id, type: "rectangle", isDeleted: false });
const arrow = (id: string) => ({ id, type: "arrow", isDeleted: false });
const ids = (elements: unknown[]) => reviewArchitecture(elements as never).map((finding) => finding.id);

describe("reviewArchitecture", () => {
  it("asks for scope on a near-empty board", () => {
    expect(ids([shape("a")])).toContain("scope");
  });

  it("flags a public edge without controls, and clears it with a WAF", () => {
    const base = [shape("a"), text("Internet users"), text("API Gateway"), shape("b")];
    expect(ids(base)).toContain("edge");
    expect(ids([...base, text("AWS WAF")])).not.toContain("edge");
  });

  it("flags stateful services without recovery", () => {
    expect(ids([shape("a"), shape("b"), text("Postgres database")])).toContain("recovery");
    expect(ids([shape("a"), shape("b"), text("Postgres database"), text("read replica")])).not.toContain("recovery");
  });

  it("counts unlabeled connectors", () => {
    const findings = reviewArchitecture([shape("a"), shape("b"), arrow("x"), arrow("y"), text("HTTPS", "x")] as never);
    expect(findings.find((finding) => finding.id === "labels")?.message).toMatch(/^1 of 2/);
  });

  it("ignores deleted elements", () => {
    expect(ids([{ ...text("Internet"), isDeleted: true }, shape("a"), shape("b"), shape("c")])).not.toContain("edge");
  });

  it("groups provider-specific findings by provider", () => {
    const azure = reviewArchitecture([shape("a"), shape("b"), text("Azure App Service"), text("Azure SQL Database"), text("Public IP")] as never);
    const scopes = new Set(azure.map((finding) => finding.scope));
    expect(scopes).toEqual(new Set(["general", "azure"]));
    expect(azure.map((finding) => finding.id)).toEqual(expect.arrayContaining(["azure-edge", "azure-database", "azure-secrets"]));
    const fixed = ids([shape("a"), shape("b"), text("Azure App Service"), text("Key Vault"), text("NSG"), text("SQL Database geo-replica"), text("Public IP")]);
    expect(fixed).not.toContain("azure-edge");
    expect(fixed).not.toContain("azure-secrets");
    expect(fixed).not.toContain("azure-database");
  });

  it("checks Google Cloud workloads", () => {
    const gcp = ids([shape("a"), shape("b"), text("Cloud Run"), text("Cloud SQL"), text("External IP")]);
    expect(gcp).toEqual(expect.arrayContaining(["gcp-edge", "gcp-database", "gcp-secrets", "gcp-zones"]));
    expect(gcp).not.toContain("edge");
  });
});
