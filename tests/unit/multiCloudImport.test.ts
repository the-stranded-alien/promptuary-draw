import { describe, expect, it, vi } from "vitest";

vi.mock("@excalidraw/excalidraw", () => ({ convertToExcalidrawElements: vi.fn(), viewportCoordsToSceneCoords: vi.fn() }));

const { detectInfrastructureSource, importInfrastructureWithSummary } = await import("@/lib/diagramFormats");

type Shape = { type: string; text?: string; imageSource?: string };
const boxes = (shapes: Shape[]) => shapes.filter((shape) => shape.type !== "arrow");
const arrows = (shapes: Shape[]) => shapes.filter((shape) => shape.type === "arrow").length;
const firstLines = (shapes: Shape[]) => boxes(shapes).map((shape) => shape.text?.split("\n")[0]);

describe("Terraform for Azure and Google Cloud", () => {
  it("maps azurerm resources to names, icons, and references", () => {
    const summary = importInfrastructureWithSummary(`
resource "azurerm_resource_group" "main" {
  name = "rg"
}

resource "azurerm_kubernetes_cluster" "aks" {
  resource_group_name = azurerm_resource_group.main.name
}

resource "azurerm_key_vault" "kv" {
  resource_group_name = azurerm_resource_group.main.name
}
`, "tf");
    expect(summary.sourceType).toBe("Terraform");
    expect(firstLines(summary.shapes)).toEqual(["Resource Group", "AKS", "Key Vault"]);
    expect(boxes(summary.shapes).every((shape) => shape.imageSource?.startsWith("/cloud-icons/azure/"))).toBe(true);
    expect(arrows(summary.shapes)).toBe(2);
  });

  it("maps google resources", () => {
    const summary = importInfrastructureWithSummary(`
resource "google_pubsub_topic" "events" {
  name = "events"
}

resource "google_cloud_run_v2_service" "api" {
  env { value = google_pubsub_topic.events.id }
}
`, "tf");
    expect(firstLines(summary.shapes)).toEqual(["Pub/Sub Topic", "Cloud Run"]);
    expect(boxes(summary.shapes)[1].imageSource).toMatch(/^\/cloud-icons\/gcp\//);
    expect(arrows(summary.shapes)).toBe(1);
  });
});

describe("Bicep", () => {
  const bicep = `param location string = resourceGroup().location

resource vnet 'Microsoft.Network/virtualNetworks@2023-04-01' = {
  name: 'hub-vnet'
  location: location
}

resource subnet 'Microsoft.Network/virtualNetworks/subnets@2023-04-01' = {
  parent: vnet
  name: 'apps'
}

resource app 'Microsoft.Web/sites@2022-09-01' = {
  name: 'web-\${uniqueString(resourceGroup().id)}'
  properties: {
    virtualNetworkSubnetId: subnet.id
  }
}

module monitoring 'monitoring.bicep' = {
  name: 'monitoring'
}
`;
  it("reads resources and symbolic references", () => {
    expect(detectInfrastructureSource(bicep, "bicep")).toBe("Bicep");
    const summary = importInfrastructureWithSummary(bicep, "bicep");
    expect(firstLines(summary.shapes)).toEqual(["Virtual Network", "Subnet", "App Service"]);
    expect(boxes(summary.shapes).map((shape) => shape.text?.split("\n")[1])).toEqual(["hub-vnet", "apps", "app"]);
    expect(arrows(summary.shapes)).toBe(2);
    expect(summary.notes.join(" ")).toMatch(/1 module not expanded/);
  });
});

describe("ARM templates", () => {
  it("reads resources, nested children, and dependsOn", () => {
    const template = JSON.stringify({
      $schema: "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
      resources: [
        { type: "Microsoft.Sql/servers", name: "[parameters('sqlName')]", resources: [{ type: "databases", name: "orders" }] },
        { type: "Microsoft.Web/serverfarms", name: "plan" },
        { type: "Microsoft.Web/sites", name: "web", dependsOn: ["[resourceId('Microsoft.Web/serverfarms', 'plan')]", "[resourceId('Microsoft.Sql/servers', parameters('sqlName'))]"] },
      ],
    });
    const summary = importInfrastructureWithSummary(template, "json");
    expect(summary.sourceType).toBe("ARM template");
    expect(firstLines(summary.shapes)).toEqual(["SQL Server", "SQL Database", "App Service Plan", "App Service"]);
    expect(boxes(summary.shapes)[0].text).toBe("SQL Server\nsqlName");
    expect(arrows(summary.shapes)).toBe(3);
  });
});

describe("Deployment Manager", () => {
  it("reads resources and $(ref) links", () => {
    const config = `resources:
- name: net
  type: compute.v1.network
- name: vm
  type: compute.v1.instance
  properties:
    networkInterfaces:
    - network: $(ref.net.selfLink)
- name: bucket
  type: gcp-types/storage-v1:buckets
  metadata:
    dependsOn: [vm]
`;
    const summary = importInfrastructureWithSummary(config, "yaml");
    expect(summary.sourceType).toBe("Deployment Manager");
    expect(firstLines(summary.shapes).slice(0, 2)).toEqual(["VPC Network", "Compute Engine"]);
    expect(arrows(summary.shapes)).toBe(2);
  });

  it("leaves Kubernetes and CloudFormation detection alone", () => {
    expect(detectInfrastructureSource("kind: Service\nmetadata:\n  name: web\n", "yaml")).toBe("Kubernetes");
    expect(detectInfrastructureSource("Resources:\n  Bucket:\n    Type: AWS::S3::Bucket\n", "yaml")).toBe("CloudFormation");
  });
});
