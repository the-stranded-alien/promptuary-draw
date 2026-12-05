// Swaps cloud icons on the board to their equivalents on another provider.
// The change is one undoable step; icons with no equivalent are left in place.

import { convertToExcalidrawElements, newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement, ExcalidrawImageElement, ExcalidrawTextElement, FileId } from "@excalidraw/excalidraw/element/types";
import { nanoid } from "nanoid";
import { ALL_CLOUD_ICONS, CLOUD_ICONS_BY_ID, providerInfo } from "@/lib/cloudIcons";
import type { CloudIcon } from "@/lib/cloudIcons";
import { iconTag, loadSvgDataUrl } from "@/lib/canvas";
import type { Provider } from "@/lib/preferences";

/** Equivalent services as [AWS, Google Cloud, Azure] icon names; null where a provider has no close match. */
export const EQUIVALENTS: [aws: string | null, gcp: string | null, azure: string | null][] = [
  ["Amazon EC2", "Compute Engine", "Virtual Machine"],
  ["Amazon EC2 Auto Scaling", "Compute Engine", "VM Scale Sets"],
  ["AWS Lambda", "Cloud Functions", "Function Apps"],
  ["AWS Fargate", "Cloud Run", "Container Instances"],
  ["Amazon Elastic Container Service", "Cloud Run", "Container Apps Environments"],
  ["Amazon Elastic Kubernetes Service", "GKE", "Kubernetes Services"],
  ["Amazon Elastic Container Registry", "Artifact Registry", "Container Registries"],
  ["AWS Elastic Beanstalk", "App Engine", "App Services"],
  ["Amazon Simple Storage Service", "Cloud Storage", "Storage Accounts"],
  ["Amazon Simple Storage Service Glacier", "Cloud Storage", "Storage Accounts"],
  ["Amazon Elastic Block Store", "Persistent Disk", "Disks"],
  ["Amazon EFS", "Filestore", "Azure NetApp Files"],
  ["Amazon RDS", "Cloud SQL", "SQL Database"],
  ["Amazon Aurora", "AlloyDB", "Azure Database PostgreSQL Server"],
  ["Amazon DynamoDB", "Firestore", "Azure Cosmos DB"],
  ["Amazon ElastiCache", "Memorystore", "Cache Redis"],
  ["Amazon Keyspaces", "Bigtable", "Azure Cosmos DB"],
  ["Amazon Redshift", "BigQuery", "Azure Synapse Analytics"],
  ["Amazon Athena", "BigQuery", "Azure Synapse Analytics"],
  ["Amazon EMR", "Dataproc", "HD Insight Clusters"],
  ["AWS Glue", "Dataflow", "Data Factories"],
  ["Amazon Kinesis", "Dataflow", "Event Hubs"],
  ["Amazon Managed Streaming for Apache Kafka", "Pub/Sub", "Event Hubs"],
  ["Amazon Simple Queue Service", "Pub/Sub", "Azure Service Bus"],
  ["Amazon Simple Notification Service", "Pub/Sub", "Event Grid Topics"],
  ["Amazon EventBridge", "Eventarc", "Event Grid Topics"],
  ["AWS Step Functions", "Workflows", "Logic Apps"],
  ["Amazon Managed Workflows for Apache Airflow", "Cloud Composer", "Data Factories"],
  ["Amazon Virtual Private Cloud", "Virtual Private Cloud", "Virtual Networks"],
  ["Elastic Load Balancing", "Cloud Load Balancing", "Load Balancers"],
  ["Amazon API Gateway", "Apigee", "API Management Services"],
  ["Amazon CloudFront", "Cloud CDN", "Front Door and CDN Profiles"],
  ["Amazon Route 53", "Cloud DNS", "DNS Zones"],
  ["AWS WAF", "Cloud Armor", "Web Application Firewall Policies(WAF)"],
  ["AWS Network Firewall", "Cloud Firewall Rules", "Firewalls"],
  ["AWS Direct Connect", "Cloud Interconnect", "ExpressRoute Circuits"],
  ["AWS Site to Site VPN", "Cloud VPN", "Virtual Network Gateways"],
  ["AWS Transit Gateway", "Network Connectivity Center", "Virtual WANs"],
  ["AWS Identity and Access Management", "Identity and Access Management", "Entra Managed Identities"],
  ["Amazon Cognito", "Identity Platform", "External Identities"],
  ["AWS Key Management Service", "Key Management Service", "Key Vaults"],
  ["AWS Secrets Manager", "Secret Manager", "Key Vaults"],
  ["Amazon CloudWatch", "Cloud Monitoring", "Monitor"],
  ["AWS CloudTrail", "Cloud Logging", "Activity Log"],
  ["Amazon GuardDuty", "Security Command Center", "Microsoft Defender for Cloud"],
  ["AWS CodeBuild", "Cloud Build", "Azure DevOps"],
  ["AWS CodePipeline", "Cloud Build", "Azure DevOps"],
  ["Amazon SageMaker AI", "Vertex AI", "Machine Learning"],
  ["Amazon Bedrock", "Vertex AI", "Azure OpenAI"],
  ["Amazon OpenSearch Service", null, "Cognitive Search"],
  ["AWS Organizations", "Cloud Asset Inventory", "Management Groups"],
  ["AWS Batch", "Batch", "Batch Accounts"],
  ["Amazon Quick", "Looker", "Power BI Embedded"],
];

const COLUMN: Record<Provider, 0 | 1 | 2> = { aws: 0, gcp: 1, azure: 2 };
const byName = new Map(ALL_CLOUD_ICONS.map((icon) => [`${icon.provider}:${icon.name}`, icon]));
const bySrc = new Map(ALL_CLOUD_ICONS.map((icon) => [icon.src, icon]));

/** The closest icon on the target provider, if the table lists one. */
export function equivalentIcon(icon: CloudIcon, target: Provider): CloudIcon | undefined {
  if (icon.provider === target) return icon;
  const row = EQUIVALENTS.find((entry) => entry[COLUMN[icon.provider]] === icon.name);
  const name = row?.[COLUMN[target]];
  return name ? byName.get(`${target}:${name}`) : undefined;
}

/** The cloud icon an image element shows, from the tag added when it was inserted. */
export function identifyIcon(element: ExcalidrawElement): CloudIcon | undefined {
  const data = element.customData as { cloudIcon?: string; cloudIconSrc?: string } | undefined;
  if (data?.cloudIcon) return CLOUD_ICONS_BY_ID.get(data.cloudIcon);
  if (data?.cloudIconSrc) return bySrc.get(data.cloudIconSrc);
  return undefined;
}

export type SwapResult = { swapped: number; unmatched: string[]; untagged: number; scope: "selection" | "board" };

/** Swaps icons in the selection (or the whole board when nothing is selected) to the target provider. */
export async function swapProvider(api: ExcalidrawImperativeAPI, target: Provider): Promise<SwapResult> {
  const elements: readonly ExcalidrawElement[] = api.getSceneElements();
  const selected = new Set(Object.keys(api.getAppState().selectedElementIds).filter((id) => api.getAppState().selectedElementIds[id]));
  const scope = selected.size ? "selection" : "board";
  const inScope = (element: ExcalidrawElement) => !element.isDeleted && (!selected.size || selected.has(element.id));
  const images = elements.filter((element): element is ExcalidrawImageElement => element.type === "image" && inScope(element));

  const plan = new Map<string, { from: CloudIcon; to: CloudIcon }>();
  const unmatched = new Set<string>();
  let untagged = 0;
  for (const image of images) {
    const from = identifyIcon(image);
    if (!from) { untagged += 1; continue; }
    if (from.provider === target) continue;
    const to = equivalentIcon(from, target);
    if (to) plan.set(image.id, { from, to });
    else unmatched.add(from.name);
  }
  if (!plan.size) return { swapped: 0, unmatched: [...unmatched], untagged, scope };

  const targets = [...new Set([...plan.values()].map(({ to }) => to))];
  const fileIds = new Map<string, FileId>();
  const files = await Promise.all(targets.map(async (icon) => {
    const id = nanoid() as FileId;
    fileIds.set(icon.id, id);
    return { id, mimeType: "image/svg+xml" as const, dataURL: (await loadSvgDataUrl(icon.src)) as never, created: Date.now() };
  }));
  api.addFiles(files);

  // Labels under swapped icons: text in the same group that reads exactly as the old icon name.
  const relabel = new Map<string, { image: ExcalidrawImageElement; to: CloudIcon }>();
  for (const element of elements) {
    if (element.type !== "text" || element.isDeleted || element.containerId) continue;
    for (const image of images) {
      const swap = plan.get(image.id);
      if (!swap || element.text !== swap.from.name) continue;
      if (image.groupIds.some((group) => element.groupIds.includes(group))) relabel.set(element.id, { image, to: swap.to });
    }
  }

  const next = elements.map((element) => {
    const swap = plan.get(element.id);
    if (swap) {
      const { cloudIconSrc: _src, ...rest } = (element.customData ?? {}) as Record<string, unknown>;
      void _src;
      return newElementWith(element as ExcalidrawImageElement, { fileId: fileIds.get(swap.to.id)!, status: "saved", customData: { ...rest, ...iconTag(swap.to) } });
    }
    const label = relabel.get(element.id);
    if (label && element.type === "text") return relabelText(element, label.to.name);
    return element;
  });
  api.updateScene({ elements: next, captureUpdate: "IMMEDIATELY" });
  return { swapped: plan.size, unmatched: [...unmatched], untagged, scope };
}

/** Replaces a label's text, re-measuring it and keeping it centered where it was. */
export function relabelText(element: ExcalidrawTextElement, text: string): ExcalidrawElement {
  const [measured] = convertToExcalidrawElements([{
    type: "text", x: 0, y: 0, text, fontSize: element.fontSize, fontFamily: element.fontFamily, textAlign: element.textAlign,
  }]);
  const center = element.x + element.width / 2;
  return newElementWith(element, { text, originalText: text, width: measured.width, height: measured.height, x: center - measured.width / 2 });
}

/** A one-line summary of a swap for a toast. */
export function describeSwap(result: SwapResult, target: Provider): string {
  const name = providerInfo(target).label;
  const parts: string[] = [];
  if (result.swapped) parts.push(`Swapped ${result.swapped} icon${result.swapped === 1 ? "" : "s"} to ${name}.`);
  else parts.push(`No icons in the ${result.scope} to swap to ${name}.`);
  if (result.unmatched.length) parts.push(`No ${name} match for ${result.unmatched.slice(0, 3).join(", ")}${result.unmatched.length > 3 ? ` and ${result.unmatched.length - 3} more` : ""}.`);
  if (result.untagged) parts.push(`${result.untagged} image${result.untagged === 1 ? " was" : "s were"} not recognized.`);
  return parts.join(" ");
}
