// Label-based architecture checks that run entirely in the browser. They read
// diagram text only; they can't verify configuration of a deployed system.

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { CLOUD_ICONS_BY_ID } from "@/lib/cloudIcons";

export type ReviewScope = "general" | "aws" | "gcp" | "azure";
export type ReviewFinding = { id: string; message: string; relatedIds: string[]; scope: ReviewScope };

export const SCOPE_LABELS: Record<ReviewScope, string> = { general: "General", aws: "AWS", gcp: "Google Cloud", azure: "Azure" };

const PROVIDER_TEXT: Record<Exclude<ReviewScope, "general">, RegExp> = {
  aws: /\baws\b|amazon|\bvpc\b|\beks\b|\bec2\b|\blambda\b|\bs3\b|dynamodb|\brds\b/,
  gcp: /\bgcp\b|google cloud|\bgke\b|cloud run|cloud sql|bigquery|pub\s*\/?\s*sub|compute engine|spanner|firestore|cloud storage/,
  azure: /\bazure\b|\baks\b|cosmos|app service|function app|\bvnet\b|virtual network|key vault|front door|entra|sql database|storage account/,
};

export function reviewArchitecture(allElements: readonly ExcalidrawElement[]): ReviewFinding[] {
  const elements = allElements.filter((element) => !element.isDeleted);
  const labels = elements.filter((element) => element.type === "text");
  const textOf = (element: ExcalidrawElement) => (element.type === "text" ? element.text : "");
  const fullText = labels.map(textOf).join(" ").toLowerCase();
  const has = (pattern: RegExp) => pattern.test(fullText);
  const related = (pattern: RegExp) => [...new Set(labels.filter((element) => pattern.test(textOf(element))).flatMap((element) =>
    element.type === "text" && element.containerId ? [element.id, element.containerId] : [element.id]))];
  const findings: ReviewFinding[] = [];
  const add = (scope: ReviewScope, id: string, message: string, pattern?: RegExp) =>
    findings.push({ id: scope === "general" ? id : `${scope}-${id}`, scope, message, relatedIds: pattern ? related(pattern) : [] });

  // A provider counts as present when labels name it or its icons are on the board.
  const iconProviders = new Set(elements.flatMap((element) => {
    const data = element.customData as { cloudIcon?: string; cloudIconSrc?: string } | undefined;
    const provider = data?.cloudIcon ? CLOUD_ICONS_BY_ID.get(data.cloudIcon)?.provider
      : data?.cloudIconSrc?.match(/^\/cloud-icons\/(azure|gcp)\//)?.[1] ?? (data?.cloudIconSrc?.startsWith("/aws-icons/") ? "aws" : undefined);
    return provider ? [provider] : [];
  }));
  const providers = (Object.keys(PROVIDER_TEXT) as Exclude<ReviewScope, "general">[]).filter((provider) => iconProviders.has(provider) || has(PROVIDER_TEXT[provider]));
  const publicEdge = has(/public|internet|0\.0\.0\.0|internet gateway|external ip|public ip/);
  const publicPattern = /public|internet|0\.0\.0\.0|internet gateway|external ip/i;
  const storagePattern = /database|\brds\b|dynamodb|aurora|postgres|mysql|\bs3\b|storage|\befs\b|cloud sql|spanner|firestore|bigtable|cosmos|sql database|alloydb/;
  const hasRecovery = has(/multi.?az|replica|replication|backup|standby|failover|global table|recovery|geo.?redundan|zone.?redundan|\bha\b|high availability|regional|multi.?region|pitr|point.in.time/);
  const hasApi = has(/api gateway|\brest api\b|http api|\balb\b|application load balancer|api management|\bapim\b|apigee|load balanc|application gateway|front door/);
  const hasAuth = has(/cognito|identity|\boidc\b|oauth|authentication|authorization|authn|authz|entra|\biap\b|identity.aware|firebase auth|\bjwt\b/);
  const hasBoundaries = has(/trust boundary|security boundary|\baccount\b|\bregion\b|\bvpc\b|subnet|subscription|resource group|\bvnet\b|virtual network|\bproject\b|landing zone/);
  const arrows = elements.filter((element) => element.type === "arrow");
  const labeledArrows = arrows.filter((arrow) => labels.some((label) => label.type === "text" && label.containerId === arrow.id));

  // General checks apply to any diagram.
  if (elements.length < 3) add("general", "scope", "Add a title, scope, and system boundary before reviewing.");
  if (publicEdge && !providers.length && !has(/waf|firewall|security group|network acl|shield|armor|\bnsg\b/)) add("general", "edge", "A public edge is shown, but no WAF, firewall, or network access control.", publicPattern);
  if (storagePattern.test(fullText) && !hasRecovery) add("general", "recovery", "A stateful service has no visible backup, replica, standby, or failover path.", storagePattern);
  if (hasApi && !hasAuth) add("general", "auth", "An API or load balancer is shown without an authentication or authorization control.", /api gateway|rest api|http api|alb|load balanc|api management|apim|apigee|application gateway|front door/i);
  if (!hasBoundaries) add("general", "boundaries", "Mark the account, subscription, project, region, network, or trust boundaries that affect ownership and security.");
  if (!arrows.length) add("general", "flows", "Add connectors to show the main request and data paths.");
  else if (labeledArrows.length < arrows.length) add("general", "labels", `${arrows.length - labeledArrows.length} of ${arrows.length} connectors have no label. Note protocols and trust-boundary crossings.`);

  if (providers.includes("aws")) {
    if (!has(/availability zone|\baz\b|multi.?az/)) add("aws", "az", "Label availability zones and call out components that run in only one zone.", /vpc|subnet|availability zone|application|database|rds|eks|ecs/i);
    if (publicEdge && !has(/waf|security group|network acl|shield|network firewall/)) add("aws", "edge", "A public edge is shown, but no AWS WAF, security group, or network ACL.", publicPattern);
    if (has(/lambda|ecs|eks|ec2|fargate/) && has(/database|\brds\b|aurora|api key|credential|password/) && !has(/secrets manager|parameter store|\bkms\b/)) add("aws", "secrets", "Compute talks to a database or API, but no Secrets Manager, Parameter Store, or KMS is shown for credentials.", /lambda|ecs|eks|ec2|fargate/i);
  }
  if (providers.includes("azure")) {
    if (has(/public ip|internet|public/) && !has(/\bnsg\b|network security group|azure firewall|firewall|\bwaf\b|front door|application gateway|ddos/)) add("azure", "edge", "A public IP or endpoint is shown without an NSG, Azure Firewall, or WAF on Front Door or Application Gateway.", /public ip|internet|public/i);
    if (has(/sql database|cosmos|postgres|mysql|azure sql/) && !has(/zone.?redundan|geo.?replica|geo.?redundan|failover group|read replica|backup|multi.?region/)) add("azure", "database", "An Azure database has no zone redundancy, geo-replica, or failover group noted.", /sql database|cosmos|postgres|mysql|azure sql/i);
    if (has(/app service|function app|\baks\b|container app|virtual machine|\bvm\b/) && !has(/key vault/)) add("azure", "secrets", "Apps are shown without a Key Vault for secrets and certificates.", /app service|function app|aks|container app|virtual machine/i);
    if (!has(/availability zone|zone.?redundan|\bzones?\b/)) add("azure", "zones", "Show which resources are zone-redundant or pinned to one availability zone.", /aks|app service|vm|virtual machine|sql/i);
    if (!has(/managed identit|entra|service principal/)) add("azure", "identity", "Show how services authenticate to each other, such as managed identities.");
  }
  if (providers.includes("gcp")) {
    if (has(/external ip|public ip|internet|public/) && !has(/cloud armor|firewall|\bvpc.?sc\b|service controls|\biap\b|identity.aware/)) add("gcp", "edge", "A public endpoint is shown without Cloud Armor, firewall rules, or Identity-Aware Proxy.", /external ip|public ip|internet|public/i);
    if (has(/cloud sql|alloydb/) && !has(/\bha\b|high availability|regional|replica|failover|backup/)) add("gcp", "database", "Cloud SQL or AlloyDB has no high-availability (regional) setup, replica, or backup noted.", /cloud sql|alloydb/i);
    if (has(/cloud run|\bgke\b|cloud functions?|compute engine|app engine/) && !has(/secret manager|\bkms\b|key management/)) add("gcp", "secrets", "Workloads are shown without Secret Manager or Cloud KMS for credentials and keys.", /cloud run|gke|cloud functions?|compute engine|app engine/i);
    if (!has(/\bzones?\b|regional|multi.?region/)) add("gcp", "zones", "Mark zonal versus regional resources so single-zone components are visible.", /gke|compute engine|cloud sql|instance/i);
    if (!has(/service account|workload identity|\biam\b/)) add("gcp", "identity", "Show the service accounts or Workload Identity that services run as.");
  }
  return findings;
}

export function focusFinding(api: ExcalidrawImperativeAPI, finding: Pick<ReviewFinding, "relatedIds">) {
  const related = api.getSceneElements().filter((element) => finding.relatedIds.includes(element.id));
  if (!related.length) return false;
  api.updateScene({ appState: { selectedElementIds: Object.fromEntries(related.map((element) => [element.id, true])) } });
  api.scrollToContent(related, { fitToContent: true, animate: true });
  return true;
}
