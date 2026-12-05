import { describe, expect, it } from "vitest";
import { RESOURCE_TYPES, detectProvider, iconByRef, iconsForLabel, resourceTypeInfo } from "@/lib/cloudIcons/labelMatching";

const names = (label: string, provider?: "aws" | "gcp" | "azure") => iconsForLabel(label, provider).map((icon) => `${icon.provider}:${icon.name}`);

describe("label matching", () => {
  it("every resource type points at a bundled icon", () => {
    const missing = Object.entries(RESOURCE_TYPES).filter(([, [, ref]]) => !iconByRef(ref)).map(([type]) => type);
    expect(missing).toEqual([]);
  });

  it("detects the provider from the label", () => {
    expect(detectProvider("Azure SQL Database")).toBe("azure");
    expect(detectProvider("GKE Autopilot cluster")).toBe("gcp");
    expect(detectProvider("Amazon S3 bucket")).toBe("aws");
    expect(detectProvider("Orders service")).toBeNull();
  });

  it("matches labels within each provider", () => {
    expect(names("Azure Cosmos DB")).toEqual(["azure:Azure Cosmos DB"]);
    expect(names("Pub/Sub events", "gcp")).toEqual(["gcp:Pub/Sub"]);
    expect(names("Cloud Run API on GKE")[0]).toBe("gcp:GKE");
    expect(names("API Gateway + Lambda")).toEqual(["aws:Amazon API Gateway", "aws:AWS Lambda"]);
  });

  it("defaults unlabeled diagrams to AWS", () => {
    expect(names("Redis cache")).toEqual(["aws:Amazon ElastiCache"]);
  });

  it("looks up resource types case-insensitively", () => {
    expect(resourceTypeInfo("microsoft.web/sites")?.label).toBe("App Service");
    expect(resourceTypeInfo("unknown_type")).toBeUndefined();
  });
});
