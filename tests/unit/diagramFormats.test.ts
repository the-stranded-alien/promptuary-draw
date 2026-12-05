import { describe, expect, it, vi } from "vitest";

vi.mock("@excalidraw/excalidraw", () => ({ convertToExcalidrawElements: vi.fn(), viewportCoordsToSceneCoords: vi.fn() }));

const { importInfrastructureWithSummary, importPlantUml } = await import("@/lib/diagramFormats");

const boxes = (shapes: { type: string; text?: string }[]) => shapes.filter((shape) => shape.type !== "arrow").map((shape) => shape.text);
const arrows = (shapes: { type: string }[]) => shapes.filter((shape) => shape.type === "arrow").length;

describe("Terraform import", () => {
  const source = `
resource "aws_lb" "web" {
  name = "web"
}

resource "aws_ecs_service" "app" {
  load_balancer { target_group_arn = aws_lb.web.arn }
}

variable "region" {}
`;
  it("creates a node per resource and a connector per reference", () => {
    const summary = importInfrastructureWithSummary(source, "tf");
    expect(summary.sourceType).toBe("Terraform");
    expect(summary.resourceCount).toBe(2);
    expect(arrows(summary.shapes)).toBe(1);
    expect(summary.notes.join(" ")).toMatch(/1 data, module, variable, or output block omitted/);
  });
});

describe("CloudFormation import", () => {
  it("links resources through Ref and DependsOn", () => {
    const template = JSON.stringify({
      Resources: {
        Bucket: { Type: "AWS::S3::Bucket" },
        Fn: { Type: "AWS::Lambda::Function", Properties: { Environment: { Variables: { B: { Ref: "Bucket" } } } } },
        Queue: { Type: "AWS::SQS::Queue", DependsOn: "Fn" },
      },
    });
    const summary = importInfrastructureWithSummary(template, "json");
    expect(summary.sourceType).toBe("CloudFormation");
    expect(summary.resourceCount).toBe(3);
    expect(arrows(summary.shapes)).toBe(2);
  });
});

describe("Kubernetes import", () => {
  it("connects a Service to the workloads it selects", () => {
    const manifest = `apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector:
    app: web
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-deploy
  labels:
    app: web
`;
    const summary = importInfrastructureWithSummary(manifest, "yaml");
    expect(summary.sourceType).toBe("Kubernetes");
    expect(summary.resourceCount).toBe(2);
    expect(arrows(summary.shapes)).toBeGreaterThanOrEqual(1);
  });
});

describe("PlantUML import", () => {
  it("reads declarations, implicit components, and labeled relationships", () => {
    const shapes = importPlantUml(`@startuml
actor User
database "Orders DB" as db
User --> api : HTTPS
api --> db
@enduml`);
    expect(boxes(shapes)).toEqual(["User", "Orders DB", "api"]);
    expect(arrows(shapes)).toBe(2);
    expect(shapes.find((shape) => shape.type === "arrow")?.text).toBe("HTTPS");
  });

  it("rejects files with nothing to draw", () => {
    expect(() => importPlantUml("@startuml\n@enduml")).toThrow(/No supported PlantUML/);
  });
});
