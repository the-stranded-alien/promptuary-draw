// Process and business templates: customer journey, service blueprint, BPMN order process, RACI,
// OKR tree, product roadmap, and a Gantt-style plan.

import { FILL } from "@/lib/shapes/kit";
import { mindMap } from "@/lib/generators/mindmap";
import { tableDiagram } from "@/lib/generators/table";
import { timelineDiagram } from "@/lib/generators/timeline";
import type { DiagramStarter } from "@/lib/diagramStarters";
import { build, card, withHint } from "./dsl";
import type { NodeSpec } from "./dsl";

const grid = (prefix: string, rows: [string, string, string[]][], header: string[], headerFill: string) => {
  const nodes: NodeSpec[] = header.map((name, index) => [`${prefix}h${index}`, index + 1, 0, name, card(headerFill, "box", 170, 60)]);
  rows.forEach(([key, name, cells], row) => {
    nodes.push([`${prefix}${key}`, 0, row + 1, name, card(FILL.grey, "box", 150, 60)]);
    cells.forEach((cell, index) => nodes.push([`${prefix}${key}${index}`, index + 1, row + 1, cell, card("#ffffff", "box", 170, 90)]));
  });
  return nodes;
};

const journey = () => {
  const stages = ["Discover", "Consider", "Buy", "Use", "Recommend"];
  const nodes = grid("j", [
    ["a", "Actions", ["Sees an ad,\nasks a friend", "Compares plans,\nreads reviews", "Signs up,\nenters card", "Invites team,\nbuilds first board", "Shares a board,\nwrites a review"]],
    ["t", "Touchpoints", ["Social, search", "Pricing page", "Checkout", "Onboarding email", "Referral link"]],
    ["f", "Feelings", ["Curious", "Unsure about cost", "Anxious about\nlock-in", "Delighted", "Proud"]],
    ["o", "Opportunities", ["Clear one-line\npromise", "Plan comparison\ntable", "Free trial,\nno card", "Templates on\nday one", "Referral reward"]],
  ], stages, FILL.indigo);
  return build({
    nodes, links: stages.slice(1).map((_, index) => [`jh${index}`, `jh${index + 1}`] as [string, string]),
    hint: "replace the sample persona's steps with research findings; mark the lowest moment.",
  });
};

const blueprint = () => build({
  nodes: [
    ["c1", 0, 0, "Books online", card(FILL.yellow)], ["c2", 2, 0, "Arrives, checks in", card(FILL.yellow)], ["c3", 4, 0, "Gets the service", card(FILL.yellow)], ["c4", 6, 0, "Pays, leaves a review", card(FILL.yellow)],
    ["f1", 0, 2, "Booking page", card(FILL.blue)], ["f2", 2, 2, "Front desk greets", card(FILL.blue)], ["f3", 4, 2, "Specialist serves", card(FILL.blue)], ["f4", 6, 2, "Card reader, receipt", card(FILL.blue)],
    ["b1", 0, 4, "Confirm slot,\nsend reminder", card(FILL.green)], ["b2", 2, 4, "Pull customer record", card(FILL.green)], ["b3", 4, 4, "Prep room and kit", card(FILL.green)], ["b4", 6, 4, "Close ticket", card(FILL.green)],
    ["s1", 0, 6, "Scheduling system", card(FILL.grey)], ["s2", 2, 6, "CRM", card(FILL.grey)], ["s3", 4, 6, "Inventory", card(FILL.grey)], ["s4", 6, 6, "Payments, reviews", card(FILL.grey)],
  ],
  links: [["c1", "c2"], ["c2", "c3"], ["c3", "c4"], ["c1", "f1", "", "v"], ["c2", "f2", "", "v"], ["c3", "f3", "", "v"], ["c4", "f4", "", "v"],
    ["f1", "b1", "", "dv"], ["f2", "b2", "", "dv"], ["f3", "b3", "", "dv"], ["f4", "b4", "", "dv"], ["b1", "s1", "", "dv"], ["b2", "s2", "", "dv"], ["b3", "s3", "", "dv"], ["b4", "s4", "", "dv"]],
  zones: [[0, 0, 7, 1, "Customer actions", "#e67700"], [0, 2, 7, 1, "Frontstage (visible)", "#1971c2"], [0, 4, 7, 1, "Backstage (line of visibility above)", "#2f9e44"], [0, 6, 7, 1, "Support processes", "#495057"]],
  hint: "map one real visit; mark fail points and waits in red.",
});

const bpmnOrder = () => build({
  nodes: [
    ["start", 0, 0, "Order placed", card(FILL.green, "ellipse", 90, 90)], ["review", 1, 0, "Review order", card("#ffffff")],
    ["stock", 1, 2, "Check stock", card("#ffffff")], ["gate", 2, 2, "In stock?", card(FILL.yellow, "diamond", 120, 100)],
    ["pick", 3, 2, "Pick and pack", card("#ffffff")], ["back", 2, 4, "Back-order", card("#ffffff")], ["ship", 4, 2, "Ship", card("#ffffff")],
    ["notify", 4, 0, "Send tracking", card("#ffffff")], ["end", 5, 0, "Delivered", card(FILL.red, "ellipse", 90, 90)],
  ],
  links: [["start", "review"], ["review", "stock", "", "v"], ["stock", "gate"], ["gate", "pick", "yes"], ["gate", "back", "no", "v"], ["pick", "ship"], ["ship", "notify", "", "v"], ["notify", "end"]],
  zones: [[0, 0, 6, 1, "Customer service"], [0, 2, 6, 1, "Warehouse"], [0, 4, 6, 1, "Purchasing"]],
  hint: "rename the lanes to your teams and add the exceptions you actually handle.",
});

const raci = () => withHint(tableDiagram([
  "Activity,Product,Engineering,Design,Support,Leadership",
  "Define requirements,A/R,C,C,C,I", "Design the experience,C,C,A/R,I,I", "Build and test,C,A/R,C,I,I",
  "Launch communication,A/R,I,C,C,I", "Customer escalations,I,C,I,A/R,I", "Budget approval,R,C,I,I,A",
].join("\n")).items, "one A per row: R does the work, A owns it, C is consulted, I is informed.");

const okr = () => withHint(mindMap([
  "Grow self-serve revenue",
  "  O1: Make activation effortless", "    KR: 60% of sign-ups build a board on day one", "    KR: Time to first diagram under 2 minutes",
  "  O2: Turn teams into advocates", "    KR: 25% of workspaces invite a teammate", "    KR: NPS from 32 to 45",
  "  O3: Ship reliably", "    KR: 99.9% monthly uptime", "    KR: Zero SEV-1 incidents",
].join("\n"), "right").items, "keep three objectives at most, each with measurable key results.");

const roadmap = () => build({
  nodes: [
    ["now", 0, 0, "Now", card(FILL.green, "box", 170, 50)], ["next", 1, 0, "Next", card(FILL.blue, "box", 170, 50)], ["later", 2, 0, "Later", card(FILL.violet, "box", 170, 50)],
    ["n1", 0, 1, "Self-serve onboarding", card("#ffffff", "box", 170, 70)], ["n2", 0, 2, "Usage-based billing", card("#ffffff", "box", 170, 70)], ["n3", 0, 3, "SSO for teams", card("#ffffff", "box", 170, 70)],
    ["x1", 1, 1, "Templates marketplace", card("#ffffff", "box", 170, 70)], ["x2", 1, 2, "Comments and review", card("#ffffff", "box", 170, 70)],
    ["l1", 2, 1, "Offline mobile app", card("#ffffff", "box", 170, 70)], ["l2", 2, 2, "Partner integrations", card("#ffffff", "box", 170, 70)],
  ],
  links: [["now", "next", "", "-"], ["next", "later", "", "-"]],
  hint: "Now is committed, Next is likely, Later is a direction; tie each item to an outcome.",
});

const gantt = () => withHint(timelineDiagram([
  "lane Discovery", "2027-01-04 - 2027-01-29: Research and interviews", "2027-02-01: Problem statement signed off",
  "lane Design", "2027-02-01 - 2027-03-05: Prototypes and testing", "lane Engineering", "2027-02-15 - 2027-04-30: Build", "2027-04-01: Feature freeze",
  "lane Launch", "2027-05-03 - 2027-05-14: Beta", "2027-05-17: General availability",
].join("\n")).items, "replace the dates with yours and mark the dependencies that could slip the launch.");

export const BUSINESS_STARTERS: DiagramStarter[] = [
  { id: "bp-journey", name: "Customer journey map", kind: "Process", keywords: "customer journey map persona touchpoints feelings opportunities ux cx", description: "Five stages with actions, touchpoints, feelings, and opportunities.", build: journey },
  { id: "bp-blueprint", name: "Service blueprint", kind: "Process", keywords: "service blueprint frontstage backstage line of visibility cx", description: "Customer actions, frontstage, backstage, and support processes.", build: blueprint },
  { id: "bp-bpmn-order", name: "Order process (BPMN)", kind: "Process", keywords: "bpmn order process lanes gateway workflow fulfilment", description: "An order from placement to delivery across three lanes, with a gateway.", build: bpmnOrder },
  { id: "bp-raci", name: "RACI matrix", kind: "Planning", keywords: "raci responsible accountable consulted informed roles matrix", description: "Who is responsible, accountable, consulted, and informed for each activity.", build: raci },
  { id: "bp-okr", name: "OKR tree", kind: "Planning", keywords: "okr objectives key results goals tree strategy", description: "A goal broken into objectives and measurable key results.", build: okr },
  { id: "bp-roadmap", name: "Product roadmap", kind: "Planning", keywords: "product roadmap now next later themes priorities", description: "Now, next, and later columns of outcomes.", build: roadmap },
  { id: "bp-gantt", name: "Project plan (Gantt)", kind: "Planning", keywords: "gantt project plan timeline schedule milestones lanes", description: "Workstreams over time with milestones.", build: gantt },
];
