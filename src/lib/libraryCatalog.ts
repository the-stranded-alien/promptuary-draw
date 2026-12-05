// Organizes the bundled shape library into named sections for the Library panel.

import { LIBRARY_ITEMS } from "@/lib/libraryItems";
import { CORE_SECTIONS, CORE_SHAPES } from "@/lib/shapes";

export type ShapeItem = {
  id: string;
  name: string;
  section: string;
  elements: readonly unknown[];
  custom?: boolean;
  /** Extra search terms. */
  keywords?: string;
  /** The earlier composite drawings, hidden unless Settings → Library → Classic shapes is on. */
  classic?: boolean;
};

const NAMES: Record<string, string> = {
  "shape-server": "Server rack", "sysdesign-lb": "Load balancer", "sysdesign-app-server": "App server",
  "sysdesign-db-primary": "Database (primary)", "sysdesign-db-replica": "Database (replica)", "sysdesign-cdn": "CDN",
  "sysdesign-api-gateway": "API gateway", "sysdesign-k8s-pod": "Kubernetes pod", "sysdesign-docker": "Container",
  "sysdesign-search": "Search index", "cloud-nosql": "NoSQL database", "cloud-graph-db": "Graph database",
  "cloud-timeseries": "Time-series DB", "ds-hashmap": "Hash map", "ds-dag": "DAG", "ds-dp-table": "DP table",
  "ds-min-heap": "Min-heap", "interview-big-o": "Big-O table", "interview-sd-checklist": "System design checklist",
  "interview-algo-approach": "Algorithm approach", "tpl-system-design": "System design board", "tpl-coding": "Coding interview board",
  "aws-s3": "S3", "aws-rds": "RDS", "aws-dynamodb": "DynamoDB", "aws-elasticache": "ElastiCache", "aws-alb": "ALB", "aws-nlb": "NLB",
  "aws-api-gw": "API Gateway", "aws-cloudfront": "CloudFront", "aws-vpc": "VPC", "aws-sqs": "SQS", "aws-sns": "SNS",
};

const PREFIX_SECTIONS: [RegExp, string][] = [
  [/^shape-/, "Basic shapes"],
  [/^(sysdesign|cloud)-/, "System design"],
  [/^(aws-|AWS • )/, "AWS service cards"],
  [/^(Azure|GCP) • /, "Azure & Google Cloud"],
  [/^(Kubernetes|Platform|Network|Security) • /, "Platform & Kubernetes"],
  [/^ds-/, "Data structures"],
  [/^interview-/, "Interview"],
  [/^(tpl-|STARTER • )/, "Whiteboard templates"],
];

const humanize = (id: string) => {
  const rest = id.replace(/^[a-z]+-/, "").replace(/-/g, " ");
  return rest.charAt(0).toUpperCase() + rest.slice(1);
};

function describe(id: string): { name: string; section: string } {
  const section = PREFIX_SECTIONS.find(([pattern]) => pattern.test(id))?.[1] ?? "Other";
  const name = NAMES[id] ?? (id.includes(" • ") ? id.split(" • ")[1] : humanize(id));
  return { name, section };
}

/** The earlier bundled library. Its items stay insertable (and in the engine library) but are listed as "Classic". */
export const BUILT_IN_SHAPES: ShapeItem[] = LIBRARY_ITEMS.map((item) => ({ id: item.id, elements: item.elements, classic: true, ...describe(item.id) }));

export const BUILT_IN_SHAPE_IDS = new Set(BUILT_IN_SHAPES.map((item) => item.id));

export const CLASSIC_SECTIONS = [...new Set(BUILT_IN_SHAPES.map((item) => item.section))].filter((section) => section !== "Whiteboard templates");

/** The core shape family, built once with default geometry; the canvas style is applied on insert. */
export const CORE_SHAPE_ITEMS: ShapeItem[] = CORE_SHAPES.map((item) => ({
  id: `core-${item.id}`, name: item.name, section: item.section, keywords: item.keywords, elements: item.build(),
}));

export const SHAPE_SECTIONS: string[] = [...CORE_SECTIONS];

/** Every bundled shape, for inserting by id. */
export const ALL_BUILT_IN_SHAPES: ShapeItem[] = [...CORE_SHAPE_ITEMS, ...BUILT_IN_SHAPES];
