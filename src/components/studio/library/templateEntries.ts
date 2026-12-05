// Every template in one list, for the template gallery and the Templates tab.

import { LAYOUTS, templateSkeleton } from "@/lib/canvas";
import { CLOUD_ICONS_BY_ID } from "@/lib/cloudIcons";
import type { DragPayload } from "@/lib/canvas";
import { DIAGRAM_STARTERS } from "@/lib/diagramStarters";
import type { DiagramStarter } from "@/lib/diagramStarters";
import { BUILT_IN_SHAPES } from "@/lib/libraryCatalog";
import type { Provider } from "@/lib/preferences";
import { STARTER_TEMPLATES } from "@/lib/starterTemplates";

/** Templates are grouped by what people use them for, most common first. */
export type TemplateGroup = "architecture" | "ai" | "software" | "process" | "planning" | "security" | "interview" | "layout";

export type TemplateEntry = {
  id: string;
  name: string;
  description?: string;
  group: TemplateGroup;
  /** Diagram kind (Process, Software…) or architecture category. */
  kind?: string;
  provider?: Provider;
  keywords?: string;
  payload: DragPayload;
  build: () => readonly unknown[];
};

export const TEMPLATE_GROUPS: { value: TemplateGroup; label: string }[] = [
  { value: "architecture", label: "Architecture" },
  { value: "ai", label: "AI & data" },
  { value: "software", label: "Software design" },
  { value: "process", label: "Process" },
  { value: "planning", label: "Planning" },
  { value: "security", label: "Security" },
  { value: "interview", label: "Interviews" },
  { value: "layout", label: "Layouts" },
];

const STARTER_GROUP: Record<DiagramStarter["kind"], TemplateGroup> = {
  Architecture: "architecture", Network: "architecture", Platform: "architecture", AI: "ai", Data: "ai", Software: "software",
  Process: "process", Structure: "process", Planning: "planning", Security: "security", Interview: "interview",
};
const ARCHITECTURE_AI = new Set(["AI", "AI / ML", "Data"]);

export const TEMPLATE_ENTRIES: TemplateEntry[] = [
  ...DIAGRAM_STARTERS.map((item): TemplateEntry => ({
    id: item.id, name: item.name, description: item.description, keywords: item.keywords,
    // The kind tag only when it says more than the group.
    kind: ["Planning", "Security", "Interview", "AI", "Architecture", "Software", "Process"].includes(item.kind) ? undefined : item.kind,
    group: item.id === "pl-threat-model" ? "security" : STARTER_GROUP[item.kind], provider: item.provider,
    payload: { kind: "diagram", id: item.id }, build: item.build,
  })),
  ...STARTER_TEMPLATES.map((item): TemplateEntry => ({
    id: item.id, name: item.name.replace(/^[^•]+• /, ""), description: item.description, group: ARCHITECTURE_AI.has(item.category ?? "") ? "ai" : "architecture", kind: item.category, provider: item.provider ?? "aws",
    keywords: item.shapes.flatMap((shape) => shape.icons ?? []).map((icon) => icon.replace(/^\w+:/, "")).join(" "),
    payload: { kind: "template", id: item.id }, build: () => templateSkeleton(item.shapes),
  })),
  ...LAYOUTS.map((item): TemplateEntry => ({
    id: `layout-${item.id}`, name: item.name, description: item.description, group: "layout", provider: item.provider,
    payload: { kind: "layout", id: item.id }, build: item.build,
  })),
  // The old "STARTER •" sketches duplicate the architecture starters, so only the interview boards are listed.
  ...BUILT_IN_SHAPES.filter((item) => item.id.startsWith("tpl-")).map((item): TemplateEntry => ({
    id: item.id, name: item.name, group: "interview", payload: { kind: "shape", id: item.id }, build: () => item.elements,
  })),
];

/** The templates most people start from, shown first in the panel, the gallery, and the empty board. */
export const START_HERE = ["dg-flowchart", "aws-serverless-api", "dg-sequence", "dg-c4", "pf-gitops", "pl-kanban"];

/** What people reach for most after the basics, shown second. */
export const POPULAR = ["ai-rag", "ar-three-tier-aws", "sw-cicd", "ar-events-aws", "ai-agent", "dg-erd", "iv-url-shortener", "bp-journey"];

/** The small tag under a template's name: its diagram kind, or its group when that says more. */
export const templateTag = (entry: TemplateEntry) => entry.kind ?? TEMPLATE_GROUPS.find((group) => group.value === entry.group)?.label;

/** A readable board name for a new board made from a template. */
export const templateBoardName = (entry: TemplateEntry) => entry.provider
  ? `${({ aws: "AWS", gcp: "Google Cloud", azure: "Azure" } as const)[entry.provider]}: ${entry.name}` : entry.name;

// The names of the icons a template contains, so "redis" finds every template that uses Redis.
const iconWords = new Map<string, string>();
function iconText(entry: TemplateEntry) {
  if (entry.payload.kind !== "diagram") return "";
  let words = iconWords.get(entry.id);
  if (words === undefined) {
    words = (entry.build() as { customData?: { cloudIcon?: string; packIcon?: string } }[]).flatMap((item) => {
      const tag = item.customData;
      if (tag?.cloudIcon) return [CLOUD_ICONS_BY_ID.get(tag.cloudIcon)?.name ?? ""];
      return tag?.packIcon ? [tag.packIcon.split(":")[1]] : [];
    }).join(" ");
    iconWords.set(entry.id, words);
  }
  return words;
}

export function matchesTemplate(entry: TemplateEntry, needle: string) {
  if (!needle) return true;
  const label = TEMPLATE_GROUPS.find((group) => group.value === entry.group)?.label;
  const haystack = [entry.name, entry.description, entry.kind, entry.keywords, entry.provider, label, iconText(entry)].filter(Boolean).join(" ").toLowerCase();
  return needle.split(/\s+/).every((word) => haystack.includes(word));
}

/** Frame names in a template, shown as its structure in the gallery. */
export function frameNames(entry: TemplateEntry): string[] {
  return (entry.build() as { type?: string; name?: string }[]).filter((element) => element.type === "frame").map((element) => element.name ?? "Frame");
}
