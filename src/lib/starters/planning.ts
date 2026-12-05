// Planning and workshop boards: ADR, incident postmortem, STRIDE threat model, sprint board,
// user story map, retro, and SWOT. Plain shapes and sticky notes, so everything is editable.

import { FILL, INK, MUTED, rect, text } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { Sketch } from "@/lib/shapes/sketch";
import type { DiagramStarter } from "@/lib/diagramStarters";

const STICKY = { yellow: "#fff3bf", green: "#d3f9d8", pink: "#ffdeeb", blue: "#d0ebff", violet: "#e5dbff", orange: "#ffe8cc" };
const sticky = (x: number, y: number, label: string, fill: string = STICKY.yellow, w = 150, h = 90) =>
  rect(x, y, w, h, { fill, stroke: "transparent", label, fontSize: 14, align: "left", valign: "top" });
const heading = (x: number, y: number, value: string, size = 28) => text(x, y, value, { size });
const section = (x: number, y: number, w: number, h: number, title: string, body: string, fill: string = "#ffffff"): Skeleton[] => [
  rect(x, y, w, h, { fill, stroke: "#ced4da", width: 1, round: true }),
  text(x + 18, y + 14, title, { size: 18 }),
  text(x + 18, y + 48, body, { size: 14, stroke: MUTED }),
];
const column = (x: number, y: number, w: number, h: number, title: string, tint: string): Skeleton[] => [
  rect(x, y, w, h, { fill: tint, stroke: "transparent", round: true }),
  text(x + 16, y + 14, title, { size: 18 }),
];

function adr() {
  return [
    heading(0, 0, "ADR-012: Choose the primary datastore for orders"),
    rect(0, 52, 96, 30, { fill: STICKY.green, stroke: "transparent", round: true, label: "Accepted", fontSize: 14 }),
    text(112, 58, "Date: 2026-12-05   ·   Deciders: platform team   ·   Supersedes: ADR-004", { size: 14, stroke: MUTED }),
    ...section(0, 104, 560, 170, "Context", "What problem are we solving? Which forces\nand constraints apply (scale, cost, skills)?"),
    ...section(580, 104, 560, 170, "Decision", "We will use … because …\nState it in one or two sentences.", FILL.blue),
    text(0, 300, "Options considered", { size: 18 }),
    ...[["Option A: PostgreSQL", "+ Mature, relational\n+ Team knows it\n− Sharding is manual"], ["Option B: DynamoDB", "+ Scales without ops\n+ Pay per request\n− Access patterns up front"], ["Option C: MongoDB", "+ Flexible documents\n− New to the team\n− Licensing questions"]]
      .flatMap(([title, body], index) => section(index * 380, 336, 360, 170, title, body, index === 0 ? FILL.green : "#ffffff")),
    ...section(0, 530, 1140, 150, "Consequences", "What becomes easier or harder? Follow-up work, risks, and when to revisit this decision."),
  ];
}

function postmortem() {
  const s = new Sketch();
  s.add(
    heading(0, 0, "Incident postmortem: checkout errors (SEV-2)"),
    text(0, 48, "Duration 47 min  ·  Detected by alert  ·  Customer impact: 8% of checkouts failed  ·  Blameless", { size: 14, stroke: MUTED }),
    text(0, 100, "Timeline (UTC)", { size: 18 }),
    { type: "arrow", x: 0, y: 190, width: 1140, height: 0, points: [[0, 0], [1140, 0]], strokeColor: INK, strokeWidth: 2, endArrowhead: "arrow", startArrowhead: null },
  );
  const events: [string, string, string][] = [["14:02", "Deploy 4.18 starts", FILL.grey], ["14:09", "Error-rate alert fires", FILL.red], ["14:15", "Incident declared", FILL.amber], ["14:31", "Rollback started", FILL.blue], ["14:49", "Errors back to baseline", FILL.green]];
  events.forEach(([time, label, fill], index) => {
    const x = 40 + index * 220;
    s.add(
      { type: "ellipse", x: x + 70, y: 180, width: 20, height: 20, strokeColor: INK, backgroundColor: INK, fillStyle: "solid", strokeWidth: 1 },
      text(x + 56, 140, time, { size: 14, stroke: MUTED }),
      rect(x, 214, 160, 60, { fill, stroke: "transparent", round: true, label, fontSize: 14 }),
    );
  });
  s.add(
    ...section(0, 310, 560, 160, "Impact", "Who was affected, for how long, and how badly?\nInclude numbers."),
    ...section(580, 310, 560, 160, "Root cause (5 whys)", "1. Why did checkout fail? …\n2. Why …?\n3. Why …?"),
    ...column(0, 500, 370, 250, "What went well", STICKY.green), sticky(16, 552, "Alert fired within 7 minutes", "#ffffff", 338, 60),
    ...column(385, 500, 370, 250, "What went wrong", STICKY.pink), sticky(401, 552, "Rollback needed manual approval", "#ffffff", 338, 60),
    ...column(770, 500, 370, 250, "Action items", STICKY.blue), sticky(786, 552, "Automate rollback on SLO burn  ·  owner  ·  due", "#ffffff", 338, 60),
  );
  return s.items;
}

function threatModel() {
  const s = new Sketch();
  s.add(heading(0, 0, "Threat model (STRIDE): orders service"))
    .add(rect(250, 70, 560, 260, { stroke: "#e03131", dashed: true, width: 2 }), text(262, 80, "Trust boundary: VPC", { size: 14, stroke: "#e03131" }))
    .node("user", rect(0, 160, 150, 70, { fill: FILL.grey, label: "Customer" }))
    .node("web", rect(290, 160, 150, 70, { fill: FILL.blue, round: true, label: "Web app" }))
    .node("api", rect(500, 160, 150, 70, { fill: FILL.blue, round: true, label: "Orders API" }))
    .node("db", rect(500, 260, 150, 56, { fill: FILL.violet, label: "Orders DB" }))
    .node("pay", rect(900, 160, 170, 70, { fill: FILL.grey, label: "Payment provider" }))
    .link("user", "web", { label: "HTTPS" }).link("web", "api", { label: "JWT" }).link("api", "db", { side: "v" }).link("api", "pay", { label: "mTLS" });
  const rows: [string, string, string][] = [
    ["Spoofing", "Stolen session token reused", "Short-lived tokens, MFA"],
    ["Tampering", "Order total changed in transit", "Server-side pricing, signed requests"],
    ["Repudiation", "Customer disputes an order", "Audit log with request ids"],
    ["Information disclosure", "Card data in logs", "Tokenize; log redaction"],
    ["Denial of service", "Checkout flood", "Rate limits, WAF, autoscaling"],
    ["Elevation of privilege", "Admin API reachable", "Separate admin plane, least privilege"],
  ];
  const widths = [220, 440, 440];
  const header = ["Threat (STRIDE)", "Example", "Mitigation"];
  [header, ...rows].forEach((row, r) => {
    let x = 0;
    row.forEach((cell, c) => {
      s.add(rect(x, 370 + r * 44, widths[c], 44, { fill: r === 0 ? FILL.indigo : c === 0 ? FILL.red : "#ffffff", stroke: "#ced4da", width: 1, label: cell, fontSize: 14, align: c === 0 || r === 0 ? "center" : "left" }));
      x += widths[c];
    });
  });
  return s.items;
}

function kanban() {
  const columns: [string, string, string[]][] = [
    ["Backlog", FILL.grey, ["Export to PDF", "Dark mode polish", "SSO research"]],
    ["To do", FILL.blue, ["Rate limiter", "Onboarding emails"]],
    ["In progress", FILL.amber, ["Checkout redesign", "Search indexing"]],
    ["Review", FILL.violet, ["Audit log API"]],
    ["Done", FILL.green, ["Billing webhooks", "Status page"]],
  ];
  const fills = [STICKY.yellow, STICKY.blue, STICKY.orange, STICKY.violet, STICKY.green];
  return [
    heading(0, 0, "Sprint 24 board"),
    text(0, 46, "Goal: ship the new checkout to 10% of traffic  ·  Dec 1 – Dec 14", { size: 14, stroke: MUTED }),
    ...columns.flatMap(([title, tint, cards], index) => [
      ...column(index * 230, 90, 214, 520, `${title}  ${cards.length}`, tint),
      ...cards.map((card, row) => sticky(index * 230 + 14, 140 + row * 106, card, fills[index], 186, 92)),
    ]),
  ];
}

function storyMap() {
  const activities = ["Discover", "Sign up", "Set up workspace", "Collaborate"];
  const tasks = [["Browse templates", "Read pricing"], ["Create account", "Verify email"], ["Invite team", "Import data"], ["Share board", "Comment"]];
  const stories = [[["Search templates"], ["Compare plans"]], [["Google sign-in", "Password rules"], ["Resend link"]], [["Invite by link"], ["CSV import", "Jira import"]], [["Public link"], ["Mentions", "Threads"]]];
  const out: Skeleton[] = [heading(0, 0, "User story map: onboarding"), text(0, 46, "Activities → tasks → stories; stories above a release line ship in that release", { size: 14, stroke: MUTED })];
  let x = 0;
  activities.forEach((activity, a) => {
    const width = tasks[a].length * 170 - 20;
    out.push(rect(x, 90, width, 60, { fill: "#a5d8ff", stroke: "transparent", round: true, label: activity, fontSize: 16 }));
    tasks[a].forEach((task, t) => {
      out.push(sticky(x + t * 170, 170, task, STICKY.orange, 150, 64));
      stories[a][t].forEach((story, row) => out.push(sticky(x + t * 170, 290 + row * 150, story, STICKY.yellow, 150, 64)));
    });
    x += width + 40;
  });
  const end = x - 40;
  for (const [y, label] of [[270, "MVP"], [420, "Release 2"]] as const) {
    out.push({ type: "line", x: -20, y, width: end + 40, height: 0, points: [[0, 0], [end + 40, 0]], strokeColor: MUTED, strokeWidth: 1, strokeStyle: "dashed" });
    out.push(text(end + 30, y - 10, label, { size: 14, stroke: MUTED }));
  }
  return out;
}

function retro() {
  const columns: [string, string, string, string[]][] = [
    ["Went well", STICKY.green, "#ebfbee", ["Fast reviews", "Clear sprint goal"]],
    ["To improve", STICKY.pink, "#fff0f6", ["Flaky e2e tests", "Late design changes"]],
    ["Ideas", STICKY.blue, "#e7f5ff", ["Pair on hard tickets"]],
    ["Action items", STICKY.violet, "#f3f0ff", ["Quarantine flaky tests · owner"]],
  ];
  return [
    heading(0, 0, "Sprint retro"),
    text(0, 46, "Add notes silently for 5 minutes, group them, vote, then agree on actions", { size: 14, stroke: MUTED }),
    ...columns.flatMap(([title, note, tint, notes], index) => [
      ...column(index * 290, 90, 270, 460, title, tint),
      ...notes.map((value, row) => sticky(index * 290 + 16, 140 + row * 110, value, note, 238, 94)),
    ]),
  ];
}

function swot() {
  const quadrants: [string, string, string, number, number][] = [
    ["Strengths", "Internal, helpful", "#d3f9d8", 0, 0], ["Weaknesses", "Internal, harmful", "#ffe3e3", 1, 0],
    ["Opportunities", "External, helpful", "#d0ebff", 0, 1], ["Threats", "External, harmful", "#fff3bf", 1, 1],
  ];
  return [
    heading(0, 0, "SWOT analysis"),
    ...quadrants.flatMap(([title, hint, fill, cx, cy]) => [
      rect(cx * 520, 60 + cy * 340, 500, 320, { fill, stroke: "transparent", round: true }),
      text(cx * 520 + 20, 76 + cy * 340, title, { size: 22 }),
      text(cx * 520 + 20, 110 + cy * 340, hint, { size: 14, stroke: MUTED }),
      sticky(cx * 520 + 20, 150 + cy * 340, "Add a point", "#ffffff", 200, 80),
    ]),
  ];
}

export const PLANNING_STARTERS: DiagramStarter[] = [
  { id: "pl-adr", name: "Architecture decision record", kind: "Planning", keywords: "adr decision record options consequences rfc", description: "Status, context, decision, options with trade-offs, and consequences.", build: adr },
  { id: "pl-postmortem", name: "Incident postmortem", kind: "Planning", keywords: "incident postmortem timeline root cause sev outage blameless", description: "Timeline, impact, five whys, and what went well or wrong with action items.", build: postmortem },
  { id: "pl-threat-model", name: "Threat model (STRIDE)", kind: "Planning", keywords: "threat model stride security trust boundary dfd", description: "A data-flow diagram with a trust boundary and a STRIDE table of threats and mitigations.", build: threatModel },
  { id: "pl-kanban", name: "Sprint board", kind: "Planning", keywords: "kanban sprint scrum board backlog todo progress done", description: "Five columns from backlog to done, with a sprint goal and cards.", build: kanban },
  { id: "pl-story-map", name: "User story map", kind: "Planning", keywords: "story map user journey backbone release mvp", description: "Activities, tasks, and stories with MVP and release lines.", build: storyMap },
  { id: "pl-retro", name: "Retrospective", kind: "Planning", keywords: "retro retrospective went well improve actions", description: "Went well, to improve, ideas, and action items.", build: retro },
  { id: "pl-swot", name: "SWOT analysis", kind: "Planning", keywords: "swot strengths weaknesses opportunities threats strategy", description: "Four quadrants for strengths, weaknesses, opportunities, and threats.", build: swot },
];
