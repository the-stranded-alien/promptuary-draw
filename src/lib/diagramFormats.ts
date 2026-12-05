import type { ExcalidrawElement, ExcalidrawImageElement, FileId } from "@excalidraw/excalidraw/element/types";
import type { BinaryFiles } from "@excalidraw/excalidraw/types";
import { convertToExcalidrawElements, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import { load as loadYaml } from "js-yaml";
import { fileIdFor } from "@/lib/fileIds";
import { resourceTypeInfo } from "@/lib/cloudIcons/labelMatching";

type ElementWithText = ExcalidrawElement & {
  text?: string;
  containerId?: string | null;
  points?: readonly [number, number][];
  startBinding?: { elementId: string } | null;
  endBinding?: { elementId: string } | null;
  startArrowhead?: string | null;
  endArrowhead?: string | null;
  fileId?: ExcalidrawImageElement["fileId"];
};

export type ImportShape = {
  type: "rectangle" | "ellipse" | "diamond" | "text" | "arrow" | "line";
  x: number;
  y: number;
  width?: number;
  height?: number;
  text?: string;
  fill?: string;
  stroke?: string;
  points?: [number, number][];
  endArrowhead?: "arrow" | "triangle" | "bar" | null;
  imageData?: string;
  imageMimeType?: string;
  imageSource?: string;
  /** Cloud icons to show on the shape, as "provider:Icon name" (templates only). */
  icons?: string[];
};

export function shapesToSkeleton(shapes: ImportShape[]): ExcalidrawElementSkeleton[] {
  return shapes.map((shape) => {
    if (shape.type === "arrow" || shape.type === "line") {
      return {
        type: shape.type,
        x: shape.x,
        y: shape.y,
        points: shape.points ?? [[0, 0], [shape.width ?? 100, shape.height ?? 0]],
        strokeColor: shape.stroke ?? "#495057",
        endArrowhead: shape.type === "arrow" ? "arrow" : null,
        ...(shape.text ? { label: { text: shape.text, fontSize: 14 } } : {}),
      };
    }
    if (shape.type === "text") return { type: "text", x: shape.x, y: shape.y, text: shape.text ?? "", fontSize: 16 };
    return {
      type: shape.type,
      x: shape.x,
      y: shape.y,
      width: shape.width ?? 140,
      height: shape.height ?? 70,
      backgroundColor: shape.fill ?? "#ffffff",
      strokeColor: shape.stroke ?? "#495057",
      fillStyle: "solid",
      roughness: 0,
      ...(shape.text ? { label: { text: shape.text, fontSize: 14 } } : {}),
    };
  }) as ExcalidrawElementSkeleton[];
}

const importedSvgCache = new Map<string, Promise<string>>();

async function loadSvgDataURL(source: string): Promise<string> {
  let pending = importedSvgCache.get(source);
  if (!pending) {
    pending = fetch(source).then(async (response) => {
      if (!response.ok) throw new Error("A bundled AWS service icon could not be loaded.");
      const bytes = new TextEncoder().encode(await response.text());
      let binary = "";
      bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
      return `data:image/svg+xml;base64,${btoa(binary)}`;
    });
    importedSvgCache.set(source, pending);
  }
  return pending;
}

export async function shapesToSceneData(shapes: ImportShape[]): Promise<{ skeleton: ExcalidrawElementSkeleton[]; files: BinaryFiles }> {
  const skeleton: ExcalidrawElementSkeleton[] = [];
  const files: BinaryFiles = {};
  const sourceFileIds = new Map<string, FileId>();
  await Promise.all([...new Set(shapes.flatMap((shape) => shape.imageSource ? [shape.imageSource] : []))].map(loadSvgDataURL));
  for (const shape of shapes) {
    if (shape.imageSource && shape.type !== "arrow" && shape.type !== "line" && shape.type !== "text") {
      const width = shape.width ?? 140;
      const height = shape.height ?? 70;
      let fileId = sourceFileIds.get(shape.imageSource);
      if (!fileId) {
        const dataURL = await loadSvgDataURL(shape.imageSource);
        fileId = fileIdFor(dataURL) as FileId;
        sourceFileIds.set(shape.imageSource, fileId);
        files[fileId] = { id: fileId, mimeType: "image/svg+xml", dataURL: dataURL as never, created: Date.now() };
      }
      skeleton.push({
        type: shape.type, x: shape.x, y: shape.y - 7, width, height: height + 14,
        backgroundColor: shape.fill ?? "#ffffff", strokeColor: shape.stroke ?? "#495057",
        fillStyle: "solid", roughness: 0,
        ...(shape.text ? { label: { text: shape.text, fontSize: 12, verticalAlign: "bottom" as const } } : {}),
      } as ExcalidrawElementSkeleton);
      skeleton.push({ type: "image", x: shape.x + width / 2 - 16, y: shape.y - 3, width: 32, height: 32, fileId, customData: { cloudIconSrc: shape.imageSource } });
      continue;
    }
    if (!shape.imageData || !shape.imageMimeType) {
      skeleton.push(...shapesToSkeleton([shape]));
      continue;
    }
    const fileId = fileIdFor(shape.imageData) as FileId;
    files[fileId] = {
      id: fileId,
      mimeType: shape.imageMimeType as never,
      dataURL: shape.imageData as never,
      created: Date.now(),
    };
    skeleton.push({ type: "image", x: shape.x, y: shape.y, width: shape.width ?? 140, height: shape.height ?? 70, fileId });
    if (shape.text) skeleton.push({ type: "text", x: shape.x, y: shape.y + (shape.height ?? 70) + 4, text: shape.text, fontSize: 14 });
  }
  return { skeleton, files };
}

const safeColor = (value: string | null, fallback: string) =>
  value && /^#[\da-f]{3,8}$/i.test(value) ? value : fallback;

function decodeHtml(value: string): string {
  const doc = new DOMParser().parseFromString(value, "text/html");
  return (doc.body.textContent ?? "").replace(/\u00a0/g, " ").trim();
}

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (character) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;",
  })[character]!);
}

function decodeEmbeddedImage(style: string): { dataURL: string; mimeType: string } | null {
  const value = style.match(/(?:^|;)image=(data:[\s\S]+?)(?=;[a-z][\w-]*=|$)/i)?.[1];
  if (!value) return null;
  const comma = value.indexOf(",");
  if (comma < 0) return null;
  const header = value.slice(0, comma);
  const payload = value.slice(comma + 1);
  const mimeType = header.slice(5).split(";")[0];
  if (!mimeType.startsWith("image/")) return null;
  if (/;base64/i.test(header)) return { dataURL: value, mimeType };
  const binary = payload.replace(/%([\da-f]{2})/gi, (_match, hex: string) => String.fromCharCode(parseInt(hex, 16)));
  return { dataURL: `data:${mimeType};base64,${btoa(binary)}`, mimeType };
}

function cellText(cell: Element): string {
  return decodeHtml(cell.getAttribute("value") ?? "");
}

async function inflateDrawioDiagram(encoded: string): Promise<string> {
  const bytes = Uint8Array.from(atob(encoded.trim()), (character) => character.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const decoded = await new Response(stream).text();
  return decodeURIComponent(decoded);
}

export async function importDrawio(text: string): Promise<ImportShape[]> {
  const parser = new DOMParser();
  let document = parser.parseFromString(text, "application/xml");
  if (document.querySelector("parsererror")) throw new Error("This is not a valid diagrams.net XML file.");
  let model = document.querySelector("mxGraphModel");
  if (!model) {
    const diagram = document.querySelector("mxfile > diagram");
    if (!diagram) throw new Error("No diagram data was found in the XML file.");
    const encoded = diagram.textContent?.trim() ?? "";
    if (!encoded) throw new Error("The diagram is empty or uses an unsupported XML format.");
    const inflated = await inflateDrawioDiagram(encoded);
    document = parser.parseFromString(inflated, "application/xml");
    if (document.querySelector("parsererror")) throw new Error("The compressed diagram data could not be decoded.");
    model = document.querySelector("mxGraphModel");
  }
  if (!model) throw new Error("Could not find a diagram model in this file.");

  const cells = Array.from(model.querySelectorAll("root > mxCell"));
  const vertices = new Map<string, { x: number; y: number; w: number; h: number }>();
  const shapes: ImportShape[] = [];
  const edges: Element[] = [];
  for (const cell of cells) {
    if (cell.getAttribute("edge") === "1") {
      edges.push(cell);
      continue;
    }
    if (cell.getAttribute("vertex") !== "1") continue;
    const geometry = cell.querySelector(":scope > mxGeometry");
    if (!geometry) continue;
    const x = Number(geometry.getAttribute("x") ?? 0);
    const y = Number(geometry.getAttribute("y") ?? 0);
    const width = Math.max(32, Number(geometry.getAttribute("width") ?? 120));
    const height = Math.max(24, Number(geometry.getAttribute("height") ?? 64));
    const id = cell.getAttribute("id") ?? `node-${shapes.length}`;
    vertices.set(id, { x, y, w: width, h: height });
    const style = cell.getAttribute("style") ?? "";
    const shapeStyle = style.match(/(?:^|;)shape=([^;]+)/)?.[1] ?? "rectangle";
    const embeddedImage = shapeStyle === "image" ? decodeEmbeddedImage(style) : null;
    const type = /ellipse|circle/.test(shapeStyle) ? "ellipse" : /rhombus|hexagon/.test(shapeStyle) ? "diamond" : "rectangle";
    const value = cellText(cell);
    shapes.push({
      type, x, y, width, height, text: value,
      fill: safeColor(style.match(/(?:^|;)fillColor=([^;]+)/)?.[1] ?? null, "#ffffff"),
      stroke: safeColor(style.match(/(?:^|;)strokeColor=([^;]+)/)?.[1] ?? null, "#495057"),
      ...(embeddedImage ? { imageData: embeddedImage.dataURL, imageMimeType: embeddedImage.mimeType } : {}),
    });
  }

  for (const edge of edges) {
    const geometry = edge.querySelector(":scope > mxGeometry");
    if (!geometry) continue;
    const sourceId = edge.getAttribute("source") ?? "";
    const targetId = edge.getAttribute("target") ?? "";
    const source = vertices.get(sourceId);
    const target = vertices.get(targetId);
    const sourcePoint = geometry.querySelector(":scope > mxPoint[as=sourcePoint]");
    const targetPoint = geometry.querySelector(":scope > mxPoint[as=targetPoint]");
    const x1 = source ? source.x + source.w / 2 : Number(sourcePoint?.getAttribute("x") ?? 0);
    const y1 = source ? source.y + source.h / 2 : Number(sourcePoint?.getAttribute("y") ?? 0);
    const x2 = target ? target.x + target.w / 2 : Number(targetPoint?.getAttribute("x") ?? x1 + 100);
    const y2 = target ? target.y + target.h / 2 : Number(targetPoint?.getAttribute("y") ?? y1);
    const value = cellText(edge);
    shapes.push({
      type: "arrow", x: x1, y: y1, width: x2 - x1, height: y2 - y1,
      text: value, points: [[0, 0], [x2 - x1, y2 - y1]], endArrowhead: "arrow",
      stroke: safeColor((edge.getAttribute("style") ?? "").match(/(?:^|;)strokeColor=([^;]+)/)?.[1] ?? null, "#495057"),
    });
  }
  if (!shapes.length) throw new Error("This diagram does not contain supported shapes.");
  return shapes;
}

export function exportDrawio(elements: readonly ExcalidrawElement[], files: BinaryFiles = {}): string {
  const all = elements as readonly ElementWithText[];
  const labels = new Map(all.filter((element) => element.type === "text" && element.containerId)
    .map((element) => [element.containerId!, element.text ?? ""]));
  const cells: string[] = ['<mxCell id="0"/>', '<mxCell id="1" parent="0"/>'];
  for (const element of all) {
    if (element.isDeleted || element.type === "selection" || (element.type === "text" && element.containerId)) continue;
    const text = element.type === "text" ? element.text ?? "" : labels.get(element.id) ?? "";
    const style = `whiteSpace=wrap;html=1;strokeColor=${safeColor(element.strokeColor, "#1e1e1e")};fillColor=${safeColor(element.backgroundColor, "#ffffff")}`;
    if (element.type === "arrow" || element.type === "line") {
      const points = element.points ?? [[0, 0], [element.width, element.height]];
      const endArrow = element.type === "arrow" && element.endArrowhead ? "block" : "none";
      const value = labels.get(element.id) ?? "";
      cells.push(`<mxCell id="${escapeXml(element.id)}" value="${escapeXml(value)}" style="edgeStyle=none;rounded=0;html=1;endArrow=${endArrow};strokeColor=${safeColor(element.strokeColor, "#1e1e1e")}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${element.x + points[0][0]}" y="${element.y + points[0][1]}" as="sourcePoint"/><mxPoint x="${element.x + points[points.length - 1][0]}" y="${element.y + points[points.length - 1][1]}" as="targetPoint"/></mxGeometry></mxCell>`);
      continue;
    }
    let shape = "rectangle";
    let imageStyle = "";
    if (element.type === "ellipse") shape = "ellipse";
    if (element.type === "diamond") shape = "rhombus";
    if (element.type === "image" && element.fileId && files[element.fileId]) {
      const image = files[element.fileId];
      const encodedPayload = image.dataURL.split(",")[1] ?? "";
      const rawBytes = image.dataURL.includes(";base64,")
        ? atob(encodedPayload)
        : decodeURIComponent(encodedPayload);
      const escapedPayload = Array.from(rawBytes, (character) => `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`).join("");
      imageStyle = `shape=image;image=data:${image.mimeType},${escapedPayload};`;
      shape = "image";
    }
    cells.push(`<mxCell id="${escapeXml(element.id)}" value="${escapeXml(text)}" style="${shape};${style};${imageStyle}" vertex="1" parent="1"><mxGeometry x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}" as="geometry"/></mxCell>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?><mxfile host="Promptuary Draw" modified="${new Date().toISOString()}" agent="Promptuary Draw" version="1"><diagram id="forgeboard" name="Page-1"><mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" page="1" pageWidth="1169" pageHeight="827"><root>${cells.join("")}</root></mxGraphModel></diagram></mxfile>`;
}

function labelById(element: ElementWithText, labels: Map<string, string>): string {
  return element.type === "text" ? element.text ?? "" : labels.get(element.id) ?? "";
}

export function exportMermaid(elements: readonly ExcalidrawElement[]): string {
  const all = elements as readonly ElementWithText[];
  const nodes = all.filter((element) => ["rectangle", "ellipse", "diamond", "text"].includes(element.type) && !element.isDeleted && !(element.type === "text" && element.containerId));
  const labels = new Map(all.filter((element) => element.type === "text" && element.containerId)
    .map((element) => [element.containerId!, element.text ?? ""]));
  const nodeLines: string[] = [];
  const ids = new Map<string, string>();
  nodes.forEach((element, index) => {
    const id = `n${index + 1}`;
    ids.set(element.id, id);
    const text = labelById(element, labels).replace(/"/g, "'").replace(/\n/g, "<br/>") || element.type;
    const syntax = element.type === "diamond" ? `{"${text}"}` : element.type === "ellipse" ? `("${text}")` : `["${text}"]`;
    nodeLines.push(`  ${id}${syntax}`);
  });
  const edges = all.filter((element) => (element.type === "arrow" || element.type === "line") && !element.isDeleted);
  for (const edge of edges) {
    if (!edge.points?.length) continue;
    const start = { x: edge.x + edge.points[0][0], y: edge.y + edge.points[0][1] };
    const endPoint = edge.points[edge.points.length - 1];
    const end = { x: edge.x + endPoint[0], y: edge.y + endPoint[1] };
    const nearest = (point: { x: number; y: number }) => nodes.reduce<ElementWithText | null>((best, candidate) => {
      const distance = Math.hypot(candidate.x + candidate.width / 2 - point.x, candidate.y + candidate.height / 2 - point.y);
      if (!best) return candidate;
      const bestDistance = Math.hypot(best.x + best.width / 2 - point.x, best.y + best.height / 2 - point.y);
      return distance < bestDistance ? candidate : best;
    }, null);
    const source = nearest(start);
    const target = nearest(end);
    if (!source || !target || source.id === target.id) continue;
    const from = ids.get(source.id)!;
    const to = ids.get(target.id)!;
    const label = labels.get(edge.id);
    nodeLines.push(`  ${from} -->${label ? `|${label.replace(/[|\n]/g, " ")}|` : ""} ${to}`);
  }
  return `flowchart LR\n${nodeLines.join("\n")}\n`;
}

export function importPlantUml(source: string): ImportShape[] {
  const declarations = new Map<string, { label: string; kind: string }>();
  const relationships: { from: string; to: string; label: string }[] = [];
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("'") || /^@(?:startuml|enduml)/i.test(line) || /^(?:title|skinparam|left to right direction)/i.test(line)) continue;
    const node = line.match(/^(actor|participant|database|queue|component|cloud|node|rectangle|package|collections)\s+(?:"([^"]+)"\s+as\s+([\w.-]+)|([\w.-]+)(?:\s+as\s+"([^"]+)")?)/i);
    if (node) {
      const kind = node[1].toLowerCase();
      const id = node[3] ?? node[4];
      const label = node[2] ?? node[5] ?? id;
      if (id) declarations.set(id, { label, kind });
      continue;
    }
    const relation = line.match(/^([\w.-]+)\s*(?:-+>|\.+>|-->|\*--|o--|--|\.\.)\s*([\w.-]+)(?:\s*:\s*(.*))?$/);
    if (relation) {
      const from = relation[1], to = relation[2];
      if (!declarations.has(from)) declarations.set(from, { label: from, kind: "component" });
      if (!declarations.has(to)) declarations.set(to, { label: to, kind: "component" });
      relationships.push({ from, to, label: relation[3] ?? "" });
    }
  }
  if (!declarations.size) throw new Error("No supported PlantUML components or relationships were found.");
  const nodes = [...declarations.entries()];
  const positions = new Map<string, { x: number; y: number }>();
  const shapes: ImportShape[] = [];
  nodes.forEach(([id, value], index) => {
    const x = 50 + (index % 4) * 230;
    const y = 70 + Math.floor(index / 4) * 145;
    positions.set(id, { x, y });
    const type = value.kind === "actor" || value.kind === "database" ? "ellipse" : "rectangle";
    shapes.push({ type, x, y, width: 170, height: 62, text: value.label, fill: value.kind === "database" ? "#dbeafe" : "#e9d8fd" });
  });
  for (const relation of relationships) {
    const from = positions.get(relation.from), to = positions.get(relation.to);
    if (!from || !to) continue;
    const x = from.x + 170, y = from.y + 31;
    const endX = to.x, endY = to.y + 31;
    shapes.push({ type: "arrow", x, y, width: endX - x, height: endY - y, points: [[0, 0], [endX - x, endY - y]], text: relation.label, endArrowhead: "arrow" });
  }
  return shapes;
}

export function exportPlantUml(elements: readonly ExcalidrawElement[]): string {
  const all = elements as readonly ElementWithText[];
  const labels = new Map(all.filter((element) => element.type === "text" && element.containerId)
    .map((element) => [element.containerId!, element.text ?? ""]));
  const nodes = all.filter((element) => ["rectangle", "ellipse", "diamond"].includes(element.type) && !element.isDeleted);
  const ids = new Map(nodes.map((element, index) => [element.id, `node${index + 1}`]));
  const lines = ["@startuml", "left to right direction"];
  nodes.forEach((element, index) => {
    const id = `node${index + 1}`;
    const label = labelById(element, labels).replace(/"/g, "'") || element.type;
    const kind = element.type === "ellipse" ? "database" : element.type === "diamond" ? "component" : "rectangle";
    lines.push(`${kind} "${label}" as ${id}`);
  });
  for (const edge of all.filter((element) => (element.type === "arrow" || element.type === "line") && !element.isDeleted)) {
    if (!edge.points?.length) continue;
    const start = { x: edge.x + edge.points[0][0], y: edge.y + edge.points[0][1] };
    const endPoint = edge.points[edge.points.length - 1];
    const end = { x: edge.x + endPoint[0], y: edge.y + endPoint[1] };
    const nearest = (point: { x: number; y: number }) => nodes.reduce<ElementWithText | null>((best, candidate) => {
      const distance = Math.hypot(candidate.x + candidate.width / 2 - point.x, candidate.y + candidate.height / 2 - point.y);
      if (!best) return candidate;
      const prior = Math.hypot(best.x + best.width / 2 - point.x, best.y + best.height / 2 - point.y);
      return distance < prior ? candidate : best;
    }, null);
    const source = nearest(start), target = nearest(end);
    if (!source || !target || source.id === target.id) continue;
    const label = labels.get(edge.id)?.replace(/[:\n]/g, " ");
    lines.push(`${ids.get(source.id)} --> ${ids.get(target.id)}${label ? ` : ${label}` : ""}`);
  }
  lines.push("@enduml");
  return `${lines.join("\n")}\n`;
}

type InfraNode = { id: string; label: string; kind: string };
type InfraEdge = { from: string; to: string; label?: string };

function resourceLabel(kind: string, name: string): string {
  const names: Record<string, string> = {
    aws_instance: "EC2", aws_s3_bucket: "S3 Bucket", aws_lambda_function: "Lambda",
    aws_dynamodb_table: "DynamoDB", aws_db_instance: "RDS", aws_vpc: "VPC",
    aws_subnet: "Subnet", aws_security_group: "Security Group", aws_eks_cluster: "EKS",
    aws_ecs_cluster: "ECS", "AWS::EC2::Instance": "EC2", "AWS::S3::Bucket": "S3 Bucket",
    "AWS::Lambda::Function": "Lambda", "AWS::DynamoDB::Table": "DynamoDB",
    "AWS::RDS::DBInstance": "RDS", "AWS::EC2::VPC": "VPC", "AWS::EC2::Subnet": "Subnet",
    aws_ebs_volume: "EBS Volume", aws_efs_file_system: "EFS", aws_lb: "Elastic Load Balancer",
    aws_alb: "Application Load Balancer", aws_elb: "Elastic Load Balancer", aws_ecs_service: "ECS Service",
    aws_ecs_task_definition: "ECS Task Definition", aws_eks_node_group: "EKS Node Group",
    aws_ecr_repository: "ECR", aws_api_gateway_rest_api: "API Gateway", aws_api_gateway_v2_api: "API Gateway",
    aws_sqs_queue: "SQS", aws_sns_topic: "SNS", aws_cloudfront_distribution: "CloudFront",
    aws_route53_zone: "Route 53", aws_cloudwatch_log_group: "CloudWatch", aws_kms_key: "KMS",
    aws_iam_role: "IAM Role", aws_secretsmanager_secret: "Secrets Manager", aws_kinesis_stream: "Kinesis",
    aws_kinesis_firehose_delivery_stream: "Data Firehose", aws_glue_catalog_database: "Glue Catalog",
    aws_athena_workgroup: "Athena", aws_opensearch_domain: "OpenSearch", aws_nat_gateway: "NAT Gateway",
    aws_internet_gateway: "Internet Gateway", aws_vpc_endpoint: "VPC Endpoint",
    "AWS::ElasticLoadBalancingV2::LoadBalancer": "Application Load Balancer",
    "AWS::ECS::Service": "ECS Service", "AWS::EKS::Cluster": "EKS Cluster",
    "AWS::ApiGateway::RestApi": "API Gateway", "AWS::ApiGatewayV2::Api": "API Gateway",
    "AWS::SQS::Queue": "SQS", "AWS::SNS::Topic": "SNS", "AWS::CloudFront::Distribution": "CloudFront",
    "AWS::Route53::HostedZone": "Route 53", "AWS::KMS::Key": "KMS", "AWS::IAM::Role": "IAM Role",
    "AWS::SecretsManager::Secret": "Secrets Manager", "AWS::Kinesis::Stream": "Kinesis",
    "AWS::EC2::NatGateway": "NAT Gateway", "AWS::EC2::InternetGateway": "Internet Gateway",
    Deployment: "Kubernetes Deployment", StatefulSet: "Kubernetes StatefulSet",
    Service: "Kubernetes Service", Ingress: "Kubernetes Ingress", Pod: "Pod",
  };
  const known = names[kind] ?? resourceTypeInfo(kind)?.label;
  const fallback = kind.replace(/^aws_/, "AWS ").replace(/^azurerm_/, "Azure ").replace(/^google_/, "Google ").replace(/^Microsoft\./, "").replace(/_/g, " ");
  return `${known ?? fallback}\n${name}`;
}

function graphShapes(nodes: InfraNode[], edges: InfraEdge[]): ImportShape[] {
  if (!nodes.length) throw new Error("No supported resources were found in this file.");
  const positions = new Map<string, { x: number; y: number }>();
  const shapes: ImportShape[] = [];
  nodes.forEach((node, index) => {
    const x = 50 + (index % 4) * 230;
    const y = 50 + Math.floor(index / 4) * 150;
    positions.set(node.id, { x, y });
    const icon = resourceTypeInfo(node.kind)?.icon;
    shapes.push({
      type: "rectangle", x, y, width: 180, height: 72, text: resourceLabel(node.kind, node.label),
      fill: /secret|iam|security|kms|waf|keyvault|key_vault|firewall/i.test(node.kind) ? "#ffe3e3" : "#e9f4ff",
      ...(icon ? { imageSource: icon.src } : {}),
    });
  });
  edges.forEach((edge) => {
    const from = positions.get(edge.from), to = positions.get(edge.to);
    if (!from || !to) return;
    const x = from.x + 180, y = from.y + 36;
    const endX = to.x, endY = to.y + 36;
    shapes.push({ type: "arrow", x, y, width: endX - x, height: endY - y, points: [[0, 0], [endX - x, endY - y]], text: edge.label ?? "" , endArrowhead: "arrow" });
  });
  return shapes;
}

export type InfrastructureSource = "Terraform" | "CloudFormation" | "ARM template" | "Bicep" | "Deployment Manager" | "Kubernetes" | "Infrastructure file";

type YamlResource = { name?: unknown; type?: unknown; properties?: unknown; metadata?: { dependsOn?: unknown } };

const parseJson = (source: string): unknown => { try { return JSON.parse(source); } catch { return null; } };
const parseYaml = (source: string): unknown => { try { return loadYaml(source); } catch { return null; } };

function isDeploymentManager(value: unknown): value is { resources: YamlResource[] } {
  const resources = (value as { resources?: unknown } | null)?.resources;
  return Array.isArray(resources) && resources.length > 0
    && resources.every((resource) => typeof resource?.type === "string" && typeof resource?.name === "string")
    && resources.some((resource) => /^(?:[\w-]+\.v\d\w*\.\w+|gcp-types\/)/.test(resource.type));
}

function isArmTemplate(value: unknown): value is { resources: unknown } {
  if (!value || typeof value !== "object" || !("resources" in value)) return false;
  const template = value as { $schema?: unknown; resources?: unknown };
  return (typeof template.$schema === "string" && /deploymentTemplate/i.test(template.$schema))
    || (Array.isArray(template.resources) && template.resources.some((resource) => /^Microsoft\./.test(resource?.type ?? "")));
}

/** Which infrastructure format a file holds, from its extension and contents. */
export function detectInfrastructureSource(source: string, extension: string): InfrastructureSource {
  const trimmed = source.trim();
  const ext = extension.toLowerCase();
  if (ext === "bicep" || /^\s*resource\s+\w+\s+'[\w./-]+@[^']*'/m.test(trimmed)) return "Bicep";
  if (ext === "tf" || /resource\s+"(?:aws|azurerm|google)_\w+"/.test(trimmed)) return "Terraform";
  const json = parseJson(trimmed);
  if (json && typeof json === "object") {
    if ("Resources" in json) return "CloudFormation";
    if (isArmTemplate(json)) return "ARM template";
  }
  if (/(?:^|\n)Resources:\s*\n/.test(trimmed)) return "CloudFormation";
  if (isDeploymentManager(parseYaml(trimmed))) return "Deployment Manager";
  if (/(?:^|\n)kind:\s*[\w-]+/.test(trimmed)) return "Kubernetes";
  return "Infrastructure file";
}

/** Terraform resources for AWS, Azure (azurerm_*), and Google Cloud (google_*); references become connectors. */
function terraformGraph(source: string): [InfraNode[], InfraEdge[]] {
  const nodes: InfraNode[] = [];
  const edges: InfraEdge[] = [];
  const blocks = [...source.matchAll(/resource\s+"([\w-]+)"\s+"([\w-]+)"\s*\{([\s\S]*?)\n\}/g)];
  blocks.forEach((match) => nodes.push({ id: `${match[1]}.${match[2]}`, kind: match[1], label: match[2] }));
  const ids = new Set(nodes.map((node) => node.id));
  blocks.forEach((match) => {
    const to = `${match[1]}.${match[2]}`;
    const seen = new Set<string>();
    for (const ref of match[3].matchAll(/\b((?:aws|azurerm|google|google-beta)_[\w]+\.[\w-]+)/g)) {
      if (ids.has(ref[1]) && ref[1] !== to && !seen.has(ref[1])) {
        seen.add(ref[1]);
        edges.push({ from: ref[1], to });
      }
    }
  });
  return [nodes, edges];
}

/** Bicep resources by symbolic name; parent, dependsOn, and property references become connectors. */
function bicepGraph(source: string): [InfraNode[], InfraEdge[]] {
  const blocks = [...source.matchAll(/^resource\s+(\w+)\s+'([^'@]+)@[^']*'[^=\n]*=\s*(?:if\s*\([^)]*\)\s*)?(?:\[[^\n]*\n)?\{([\s\S]*?)^\}/gm)];
  const nodes = blocks.map((match) => {
    const name = match[3].match(/^\s*name:\s*'([^']+)'/m)?.[1];
    return { id: match[1], kind: match[2], label: name && !name.includes("${") ? name : match[1] };
  });
  const edges: InfraEdge[] = [];
  blocks.forEach((match) => {
    for (const other of nodes) {
      if (other.id === match[1]) continue;
      if (new RegExp(`(?<![\\w.'])${other.id}(?:\\.|\\s*$|\\s*[\\],])`, "m").test(match[3])) edges.push({ from: other.id, to: match[1] });
    }
  });
  return [nodes, edges];
}

/** A readable name from an ARM name expression such as "[parameters('vnetName')]" or "[concat(variables('app'), '-plan')]". */
function armName(name: unknown, fallback: string): string {
  if (typeof name !== "string" || !name) return fallback;
  if (!name.startsWith("[")) return name;
  const literals = [...name.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  return literals.at(-1)?.replace(/^-/, "") ?? fallback;
}

/** ARM template resources, including nested child resources; dependsOn and parent-child links become connectors. */
function armGraph(template: { resources: unknown }): [InfraNode[], InfraEdge[]] {
  type ArmResource = { type?: string; name?: unknown; dependsOn?: unknown; resources?: unknown };
  const nodes: (InfraNode & { raw: string })[] = [];
  const pending: { to: string; dependsOn: string[] }[] = [];
  const edges: InfraEdge[] = [];
  const visit = (entries: [string | null, ArmResource][], parent?: InfraNode) => {
    for (const [symbol, resource] of entries) {
      if (!resource?.type) continue;
      const kind = parent && !resource.type.includes("/") ? `${parent.kind}/${resource.type}` : resource.type;
      const raw = typeof resource.name === "string" ? resource.name : "";
      const id = `${symbol ?? kind}#${nodes.length}`;
      const node = { id, kind, label: armName(resource.name, symbol ?? kind.split("/").pop() ?? kind), raw };
      nodes.push(node);
      if (parent) edges.push({ from: parent.id, to: id });
      if (Array.isArray(resource.dependsOn)) pending.push({ to: id, dependsOn: resource.dependsOn.filter((dep): dep is string => typeof dep === "string") });
      if (Array.isArray(resource.resources)) visit(resource.resources.map((child) => [null, child as ArmResource]), node);
    }
  };
  const resources = template.resources;
  visit(Array.isArray(resources)
    ? resources.map((resource) => [null, resource as ArmResource])
    : Object.entries((resources ?? {}) as Record<string, ArmResource>));
  for (const { to, dependsOn } of pending) {
    for (const dep of dependsOn) {
      // A dependency names a symbol, a resource name, or a resourceId('Type', name) expression.
      const target = nodes.find((node) => node.id !== to && (node.id.startsWith(`${dep}#`) || dep === node.raw || (node.label.length > 2 && dep.includes(`'${node.label}'`))))
        ?? nodes.filter((node) => node.id !== to && dep.includes(`'${node.kind}'`)).at(0);
      if (target && !edges.some((edge) => edge.from === target.id && edge.to === to)) edges.push({ from: target.id, to });
    }
  }
  return [nodes, edges];
}

/** Google Cloud Deployment Manager resources; $(ref.name.…) and metadata.dependsOn become connectors. */
function deploymentManagerGraph(config: { resources: YamlResource[] }): [InfraNode[], InfraEdge[]] {
  const nodes = config.resources.map((resource) => ({ id: String(resource.name), kind: String(resource.type).replace(/^gcp-types\/([\w-]+)-(v\w+):(\w+)$/, "$1.$2.$3"), label: String(resource.name) }));
  const ids = new Set(nodes.map((node) => node.id));
  const edges: InfraEdge[] = [];
  config.resources.forEach((resource) => {
    const to = String(resource.name);
    const refs = new Set([...JSON.stringify(resource.properties ?? {}).matchAll(/\$\(ref\.([\w-]+)\./g)].map((match) => match[1]));
    if (Array.isArray(resource.metadata?.dependsOn)) resource.metadata.dependsOn.forEach((dep) => refs.add(String(dep)));
    refs.forEach((from) => { if (ids.has(from) && from !== to) edges.push({ from, to }); });
  });
  return [nodes, edges];
}

export function importInfrastructure(source: string, extension: string): ImportShape[] {
  const trimmed = source.trim();
  const nodes: InfraNode[] = [];
  const edges: InfraEdge[] = [];
  const kind = detectInfrastructureSource(trimmed, extension);
  if (kind === "Terraform") return graphShapes(...terraformGraph(trimmed));
  if (kind === "Bicep") return graphShapes(...bicepGraph(trimmed));
  if (kind === "ARM template") return graphShapes(...armGraph(parseJson(trimmed) as { resources: unknown }));
  if (kind === "Deployment Manager") return graphShapes(...deploymentManagerGraph(parseYaml(trimmed) as { resources: YamlResource[] }));

  let parsed: unknown;
  try { parsed = JSON.parse(trimmed); }
  catch {
    // The parser is invoked only on a user-selected local file; malformed or
    // unsupported YAML falls through to the resource-line parser below.
    parsed = null;
  }
  if (parsed && typeof parsed === "object" && "Resources" in parsed) {
    const resources = (parsed as { Resources: Record<string, { Type?: string; DependsOn?: string | string[]; Properties?: unknown }> }).Resources ?? {};
    for (const [id, resource] of Object.entries(resources)) {
      nodes.push({ id, label: id, kind: resource.Type ?? "Cloud Resource" });
      const deps = Array.isArray(resource.DependsOn) ? resource.DependsOn : resource.DependsOn ? [resource.DependsOn] : [];
      deps.forEach((from) => edges.push({ from, to: id }));
      const serialized = JSON.stringify(resource.Properties ?? {});
      for (const ref of serialized.matchAll(/"Ref"\s*:\s*"([^"]+)"|"Fn::GetAtt"\s*:\s*\[\s*"([^"]+)"/g)) {
        const from = ref[1] ?? ref[2];
        if (from && resources[from]) edges.push({ from, to: id });
      }
    }
    return graphShapes(nodes, edges);
  }

  // Kubernetes manifests are multi-document YAML. Parse each document locally;
  // files with CloudFormation custom tags fall through to the raw YAML parser below.
  const docs = trimmed.split(/^---\s*$/m).filter(Boolean);
  const resources: { id: string; kind: string; name: string; labels: Record<string, string>; selectors: Record<string, string>; raw: string }[] = [];
  for (const doc of docs) {
    try {
      const manifest = loadYaml(doc) as {
        kind?: string;
        metadata?: { name?: string; labels?: Record<string, string> };
        spec?: { selector?: Record<string, string> | { matchLabels?: Record<string, string> }; rules?: unknown };
      } | null;
      if (manifest?.kind && manifest.metadata?.name) {
        const selector = manifest.spec?.selector;
        const selectorMap = selector && "matchLabels" in selector ? selector.matchLabels ?? {} : selector ?? {};
        resources.push({
          id: `${manifest.kind}/${manifest.metadata.name}`,
          kind: manifest.kind,
          name: manifest.metadata.name,
          labels: manifest.metadata.labels ?? {},
          selectors: selectorMap as Record<string, string>,
          raw: doc,
        });
        continue;
      }
    } catch { /* CloudFormation tags and non-Kubernetes YAML use the fallback parser below. */ }
    const kind = doc.match(/^kind:\s*([\w-]+)/m)?.[1];
    const name = doc.match(/^\s{2}name:\s*([\w.-]+)/m)?.[1] ?? doc.match(/^metadata:\s*\n(?:.*\n)*?\s{2}name:\s*([\w.-]+)/m)?.[1];
    if (!kind || !name) continue;
    resources.push({ id: `${kind}/${name}`, kind, name, labels: {}, selectors: {}, raw: doc });
  }
  resources.forEach((resource) => {
    const selectorStart = resource.raw.indexOf("selector:");
    if (selectorStart >= 0) {
      const selectorBlock = resource.raw.slice(selectorStart, selectorStart + 400);
      for (const match of selectorBlock.matchAll(/^\s{6,}([\w.-]+):\s*([\w.-]+)/gm)) resource.selectors[match[1]] = match[2];
    }
    const labelsStart = resource.raw.indexOf("labels:");
    if (labelsStart >= 0) {
      const labelBlock = resource.raw.slice(labelsStart, labelsStart + 400);
      for (const match of labelBlock.matchAll(/^\s{6,}([\w.-]+):\s*([\w.-]+)/gm)) resource.labels[match[1]] = match[2];
    }
    const referenceNames = [...resource.raw.matchAll(/(?:serviceName|name|claimName|secretName|configMapName):\s*([\w.-]+)/g)].map((match) => match[1]);
    referenceNames.forEach((name) => {
      const target = resources.find((candidate) => candidate.name === name && candidate.id !== resource.id);
      if (target) edges.push({ from: resource.id, to: target.id });
    });
  });
  for (const service of resources.filter((resource) => resource.kind === "Service")) {
    for (const workload of resources.filter((resource) => ["Deployment", "StatefulSet", "DaemonSet", "Pod"].includes(resource.kind))) {
      const entries = Object.entries(service.selectors);
      if (entries.length && entries.every(([key, value]) => workload.labels[key] === value)) edges.push({ from: service.id, to: workload.id });
    }
  }
  if (resources.length) return graphShapes(resources.map((resource) => ({ id: resource.id, label: resource.name, kind: resource.kind })), edges);

  // YAML CloudFormation resources: extract resource types, IDs, and Ref links.
  const yamlResources: { id: string; kind: string; block: string }[] = [];
  let currentResource: { id: string; kind: string; lines: string[] } | null = null;
  for (const line of trimmed.split(/\r?\n/)) {
    const resourceHeader = line.match(/^  ([\w-]+):\s*$/);
    if (resourceHeader) {
      if (currentResource?.kind) yamlResources.push({ ...currentResource, block: currentResource.lines.join("\n") });
      currentResource = { id: resourceHeader[1], kind: "", lines: [line] };
      continue;
    }
    if (currentResource) {
      currentResource.lines.push(line);
      const type = line.match(/^    Type:\s*([\w:]+)/);
      if (type) currentResource.kind = type[1];
    }
  }
  if (currentResource?.kind) yamlResources.push({ ...currentResource, block: currentResource.lines.join("\n") });
  for (const resource of yamlResources) nodes.push({ id: resource.id, label: resource.id, kind: resource.kind });
  const ids = new Set(nodes.map((node) => node.id));
  for (const resource of yamlResources) {
    for (const match of resource.block.matchAll(/!Ref\s+([\w-]+)|(?:Ref|GetAtt):\s*([\w-]+)/g)) {
      const ref = match[1] ?? match[2];
      if (ref && ids.has(ref)) edges.push({ from: ref, to: resource.id });
    }
  }
  return graphShapes(nodes, edges);
}

export type InfrastructureImportSummary = {
  shapes: ImportShape[];
  resourceCount: number;
  sourceType: InfrastructureSource;
  notes: string[];
};

export function importInfrastructureWithSummary(source: string, extension: string): InfrastructureImportSummary {
  const shapes = importInfrastructure(source, extension);
  const sourceType = detectInfrastructureSource(source, extension);
  const isTerraform = sourceType === "Terraform";
  const isCloudFormation = sourceType === "CloudFormation";
  const isKubernetes = sourceType === "Kubernetes";
  const resourceCount = shapes.filter((shape) => shape.type !== "arrow" && shape.type !== "line").length;
  const notes: string[] = [];

  if (!resourceCount) notes.push("No supported resource declarations were found.");
  if (isTerraform) {
    const omittedBlocks = [...source.matchAll(/^\s*(?:data|module|variable|output)\s+"[^"]+"(?:\s+"[^"]+")?/gm)].length;
    if (omittedBlocks) notes.push(`${omittedBlocks} data, module, variable, or output block${omittedBlocks === 1 ? "" : "s"} omitted`);
    if (/\b(?:count|for_each|dynamic)\s*=/.test(source)) notes.push("Terraform expressions and dynamic instances are not evaluated");
    notes.push("Resource properties are not expanded; dependency references become connectors");
  } else if (isCloudFormation) {
    if (/Fn::(?:Sub|Join|If|ImportValue|Select|Transform)|!Sub\b|!Join\b/.test(source)) notes.push("CloudFormation intrinsic expressions are not evaluated");
    notes.push("Resource properties are summarized as labels; Ref, GetAtt, and DependsOn links become connectors");
  } else if (sourceType === "ARM template") {
    notes.push("Template expressions are not evaluated; dependsOn and parent-child links become connectors");
  } else if (sourceType === "Bicep") {
    const modules = [...source.matchAll(/^module\s+\w+/gm)].length;
    if (modules) notes.push(`${modules} module${modules === 1 ? "" : "s"} not expanded`);
    if (/\[\s*for\s/.test(source)) notes.push("Loops are drawn once, not per instance");
    notes.push("Parent, dependsOn, and symbolic references become connectors");
  } else if (sourceType === "Deployment Manager") {
    if (/^imports:/m.test(source)) notes.push("Imported Jinja or Python templates are not expanded");
    notes.push("$(ref.…) and dependsOn links become connectors");
  } else if (isKubernetes) {
    notes.push("Workload specs and policies are omitted; common Service selectors and named references become connectors");
  } else {
    notes.push("Only recognized resource names, types, and relationships are represented");
  }

  return { shapes, resourceCount, sourceType, notes };
}

export function downloadTextFile(name: string, contents: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function addSkeletonToScene(
  api: ExcalidrawImperativeAPI,
  skeleton: ExcalidrawElementSkeleton[],
  files: BinaryFiles = {},
): void {
  if (!skeleton.length) throw new Error("No editable elements were found in that diagram.");
  const appState = api.getAppState();
  const center = viewportCoordsToSceneCoords({
    clientX: appState.offsetLeft + appState.width / 2,
    clientY: appState.offsetTop + appState.height / 2,
  }, appState);
  const positioned = skeleton.filter((element) => "x" in element && typeof element.x === "number" && "y" in element && typeof element.y === "number") as (ExcalidrawElementSkeleton & { x: number; y: number })[];
  const minX = Math.min(...positioned.map((element) => element.x));
  const minY = Math.min(...positioned.map((element) => element.y));
  const maxX = Math.max(...positioned.map((element) => element.x + (("width" in element && typeof element.width === "number") ? element.width : 0)));
  const maxY = Math.max(...positioned.map((element) => element.y + (("height" in element && typeof element.height === "number") ? element.height : 0)));
  const dx = center.x - (minX + maxX) / 2;
  const dy = center.y - (minY + maxY) / 2;
  const offset = skeleton.map((element) => ({
    ...element,
    ...( "x" in element && typeof element.x === "number" ? { x: element.x + dx } : {}),
    ...( "y" in element && typeof element.y === "number" ? { y: element.y + dy } : {}),
  })) as ExcalidrawElementSkeleton[];
  if (Object.keys(files).length) api.addFiles(Object.values(files));
  const elements = convertToExcalidrawElements(offset, { regenerateIds: true });
  api.updateScene({ elements: [...api.getSceneElements(), ...elements], captureUpdate: "IMMEDIATELY" });
  api.scrollToContent(elements, { fitToContent: true });
}
