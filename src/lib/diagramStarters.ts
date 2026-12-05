// Diagram starters: editable diagrams built from the core shapes, with bound connectors
// (they follow when shapes move) and frames where a diagram has stages.

import { cylinder, diamond, ellipse, FILL, INK, MUTED, path, rect, text } from "@/lib/shapes/kit";
import type { Skeleton } from "@/lib/shapes/kit";
import { Sketch } from "@/lib/shapes/sketch";
import { PLANNING_STARTERS } from "@/lib/starters/planning";
import { PLATFORM_STARTERS } from "@/lib/starters/platform";
import { AI_STARTERS } from "@/lib/starters/ai";
import { BUSINESS_STARTERS } from "@/lib/starters/business";
import { CLOUD_STARTERS } from "@/lib/starters/cloud";
import { INTERVIEW_STARTERS, SECURITY_STARTERS } from "@/lib/starters/security";
import { SOFTWARE_STARTERS } from "@/lib/starters/software";
import type { Provider } from "@/lib/preferences";

export { Sketch };

export type DiagramKind = "Process" | "Software" | "Data" | "Structure" | "Network" | "Planning" | "Platform" | "AI" | "Architecture" | "Security" | "Interview";

export type DiagramStarter = {
  id: string;
  name: string;
  description: string;
  kind: DiagramKind;
  /** Set for templates drawn with one cloud's icons. */
  provider?: Provider;
  keywords: string;
  build: () => Skeleton[];
};

const card = (x: number, y: number, label: string, fill: string = FILL.blue, w = 160, h = 70) => rect(x, y, w, h, { fill, round: true, label });

function flowchart() {
  const s = new Sketch();
  s.node("start", rect(70, 0, 160, 56, { fill: FILL.green, round: true, label: "Start" }))
    .node("input", card(70, 110, "Receive request"))
    .node("valid", diamond(55, 230, 190, 120, { fill: FILL.amber, label: "Valid?" }))
    .node("process", card(70, 410, "Process order"))
    .node("reject", rect(340, 262, 160, 56, { fill: FILL.red, round: true, label: "Return error" }))
    .node("notify", card(70, 530, "Notify customer"))
    .node("end", rect(70, 650, 160, 56, { fill: FILL.green, round: true, label: "End" }))
    .link("start", "input").link("input", "valid").link("valid", "process", { label: "Yes" }).link("valid", "reject", { label: "No" })
    .link("process", "notify").link("notify", "end");
  return s.items;
}

function swimlane() {
  const s = new Sketch();
  const lanes = ["Customer", "Sales", "Fulfilment"];
  lanes.forEach((lane, index) => {
    s.add(rect(0, index * 170, 980, 170, { stroke: "#adb5bd" }), rect(0, index * 170, 48, 170, { stroke: "#adb5bd", fill: FILL.grey, label: lane, fontSize: 15 }));
  });
  s.node("c1", card(90, 50, "Place order", FILL.green))
    .node("s1", card(300, 220, "Review order"))
    .node("s2", diamond(520, 200, 170, 110, { fill: FILL.amber, label: "In stock?" }))
    .node("f1", card(740, 390, "Pick and ship"))
    .node("c2", card(740, 50, "Receive goods", FILL.green))
    .node("s3", card(520, 390, "Back-order", FILL.red))
    .link("c1", "s1", { side: "v" }).link("s1", "s2").link("s2", "f1", { label: "Yes", side: "h" }).link("s2", "s3", { label: "No" }).link("f1", "c2");
  return s.items;
}

function sequence() {
  const s = new Sketch();
  const actors = ["Browser", "API", "Auth", "Database"];
  actors.forEach((actor, index) => {
    const x = index * 220;
    s.node(`p${index}`, rect(x, 0, 150, 52, { fill: FILL.indigo, round: true, label: actor }));
    s.add(path([[x + 75, 52], [x + 75, 520]], { stroke: MUTED, dashed: true, width: 1.5 }));
  });
  const msg = (from: number, to: number, y: number, label: string, reply = false) => {
    const x1 = from * 220 + 75;
    const x2 = to * 220 + 75;
    s.add({ type: "arrow", x: x1, y, width: Math.abs(x2 - x1), height: 0, points: [[0, 0], [x2 - x1, 0]], strokeColor: INK, strokeWidth: 1.5,
      strokeStyle: reply ? "dashed" : "solid", startArrowhead: null, endArrowhead: "arrow", roundness: null, label: { text: label, fontSize: 14 } });
  };
  msg(0, 1, 110, "POST /login");
  msg(1, 2, 170, "verify(credentials)");
  msg(2, 3, 230, "find user");
  msg(3, 2, 290, "user row", true);
  msg(2, 1, 350, "token", true);
  msg(1, 0, 410, "200 OK + session", true);
  return s.items;
}

function erd() {
  const s = new Sketch();
  const table = (id: string, x: number, y: number, name: string, columns: string[]) => {
    s.node(id, rect(x, y, 210, 36, { fill: FILL.indigo, label: name, fontSize: 16 }),
      rect(x, y + 36, 210, columns.length * 22 + 16, { fill: FILL.white, label: columns.join("\n"), fontSize: 14, align: "left", valign: "top" }));
  };
  table("users", 0, 0, "users", ["🔑 id  uuid", "email  text", "name  text", "created_at  timestamp"]);
  table("orders", 330, 0, "orders", ["🔑 id  uuid", "🔗 user_id  uuid", "status  text", "total  numeric", "placed_at  timestamp"]);
  table("items", 660, 0, "order_items", ["🔑 id  uuid", "🔗 order_id  uuid", "🔗 product_id  uuid", "quantity  int"]);
  table("products", 660, 220, "products", ["🔑 id  uuid", "sku  text", "name  text", "price  numeric"]);
  s.link("users", "orders", { label: "1 : N", end: "triangle_outline" })
    .link("orders", "items", { label: "1 : N", end: "triangle_outline" })
    .link("products", "items", { label: "1 : N", end: "triangle_outline", side: "v" });
  return s.items;
}

function classDiagram() {
  const s = new Sketch();
  const cls = (id: string, x: number, y: number, name: string, fields: string[], methods: string[], fill: string = FILL.indigo) => {
    const fh = fields.length * 20 + 16;
    const mh = methods.length * 20 + 16;
    s.node(id, rect(x, y, 220, 36 + fh + mh, { stroke: "transparent" }),
      rect(x, y, 220, 36, { fill, label: name }),
      rect(x, y + 36, 220, fh, { fill: FILL.white, label: fields.join("\n"), fontSize: 14, align: "left", valign: "top" }),
      rect(x, y + 36 + fh, 220, mh, { fill: FILL.white, label: methods.join("\n"), fontSize: 14, align: "left", valign: "top" }));
  };
  cls("shape", 250, 0, "«abstract» Shape", ["# id: string", "# position: Point"], ["+ area(): number", "+ move(dx, dy)"], FILL.green);
  cls("circle", 0, 260, "Circle", ["- radius: number"], ["+ area(): number"]);
  cls("rect", 500, 260, "Rectangle", ["- width: number", "- height: number"], ["+ area(): number"]);
  cls("canvas", 250, 500, "Canvas", ["- shapes: Shape[]"], ["+ add(shape)", "+ render()"]);
  s.link("circle", "shape", { end: "triangle_outline" }).link("rect", "shape", { end: "triangle_outline" })
    .link("canvas", "circle", { end: "diamond_outline", label: "has many", dashed: true }).link("canvas", "rect", { end: "diamond_outline", dashed: true });
  return s.items;
}

function stateMachine() {
  const s = new Sketch();
  s.node("init", ellipse(0, 112, 32, 32, { fill: INK }))
    .node("draft", rect(100, 93, 150, 70, { fill: FILL.teal, round: true, label: "Draft" }))
    .node("review", rect(340, 93, 150, 70, { fill: FILL.teal, round: true, label: "In review" }))
    .node("approved", rect(580, 0, 150, 70, { fill: FILL.green, round: true, label: "Approved" }))
    .node("rejected", rect(580, 186, 150, 70, { fill: FILL.red, round: true, label: "Changes requested" }))
    .node("done", ellipse(830, 17, 36, 36, { fill: FILL.white }), ellipse(837, 24, 22, 22, { fill: INK }))
    .link("init", "draft").link("draft", "review", { label: "submit" }).link("review", "approved", { label: "approve", side: "h" })
    .link("review", "rejected", { label: "request changes", side: "h" }).link("rejected", "draft", { label: "revise", side: "v" }).link("approved", "done", { label: "publish" });
  return s.items;
}

function c4() {
  const s = new Sketch();
  const person = (id: string, x: number, y: number, label: string) =>
    s.node(id, rect(x, y + 50, 180, 100, { fill: "#08427b", stroke: "#08427b", round: true, label, fontSize: 14, labelColor: "#ffffff" }), ellipse(x + 55, y, 70, 70, { fill: "#08427b", stroke: "#08427b" }));
  const box = (id: string, x: number, y: number, label: string, fill: string, dark = true) =>
    s.node(id, rect(x, y, 220, 120, { fill, stroke: fill, round: true, label, fontSize: 14, labelColor: dark ? "#ffffff" : INK }));

  // Context
  person("ctx-user", 40, 70, "Customer\n[Person]");
  box("ctx-sys", 400, 100, "Online shop\n[Software system]\n\nBrowse and buy", "#1168bd");
  box("ctx-pay", 860, 30, "Payment provider\n[External system]", "#8a8a8a");
  box("ctx-mail", 860, 210, "Email service\n[External system]", "#8a8a8a");
  s.link("ctx-user", "ctx-sys", { label: "Buys using" }).link("ctx-sys", "ctx-pay", { label: "Charges via", side: "h" }).link("ctx-sys", "ctx-mail", { label: "Sends email via", side: "h" });
  s.frame("ctx-frame", "1 · System context", 0, 0, 1120, 370, s.ids("ctx-"));

  // Containers
  const oy = 450;
  person("con-user", 40, oy + 70, "Customer\n[Person]");
  box("con-web", 400, oy + 40, "Web app\n[Container: Next.js]", "#438dd5");
  box("con-api", 860, oy + 40, "API\n[Container: Node.js]", "#438dd5");
  s.node("con-db", rect(860, oy + 240, 220, 110, { fill: "#438dd5", stroke: "#438dd5", label: "Database\n[Container: Postgres]", fontSize: 14, labelColor: "#ffffff" }));
  s.link("con-user", "con-web", { label: "Uses" }).link("con-web", "con-api", { label: "JSON/HTTPS" }).link("con-api", "con-db", { label: "SQL" });
  s.frame("con-frame", "2 · Containers", 0, oy, 1120, 380, s.ids("con-"));

  // Components
  const cy = 910;
  box("cmp-ctl", 40, cy + 40, "Orders controller\n[Component]", "#85bbf0", false);
  box("cmp-svc", 440, cy + 40, "Order service\n[Component]", "#85bbf0", false);
  box("cmp-repo", 860, cy + 40, "Order repository\n[Component]", "#85bbf0", false);
  box("cmp-pay", 440, cy + 240, "Payment client\n[Component]", "#85bbf0", false);
  s.link("cmp-ctl", "cmp-svc", { label: "Calls" }).link("cmp-svc", "cmp-repo", { label: "Reads/writes" }).link("cmp-svc", "cmp-pay", { label: "Charges" });
  s.frame("cmp-frame", "3 · Components (API)", 0, cy, 1120, 390, s.ids("cmp-"));
  return s.items;
}

function mindMap() {
  const s = new Sketch();
  s.node("root", ellipse(330, 200, 200, 90, { fill: FILL.violet, label: "Product launch", fontSize: 18 }));
  const branches: [string, number, number, string, string[]][] = [
    ["Audience", 0, 20, FILL.blue, ["Developers", "Team leads"]],
    ["Channels", 640, 20, FILL.green, ["Blog", "Social", "Newsletter"]],
    ["Timeline", 0, 360, FILL.amber, ["Beta: May", "GA: June"]],
    ["Risks", 640, 360, FILL.red, ["Scaling", "Pricing"]],
  ];
  branches.forEach(([label, x, y, fill, leaves], index) => {
    s.node(`b${index}`, rect(x, y + 30, 170, 56, { fill, round: true, label })).link("root", `b${index}`, { end: null, side: "h" });
    leaves.forEach((leaf, leafIndex) => {
      const lx = x < 300 ? x : x + 30;
      const ly = y + 100 + leafIndex * 44;
      s.add(text(lx + 18, ly, `• ${leaf}`, { size: 15 }));
    });
  });
  return s.items;
}

function orgChart() {
  const s = new Sketch();
  const person = (id: string, x: number, y: number, name: string, role: string, fill: string = FILL.blue) =>
    s.node(id, rect(x, y, 180, 70, { fill, round: true, label: `${name}\n${role}`, fontSize: 15 }));
  person("ceo", 370, 0, "Alex Kim", "CEO", FILL.violet);
  person("cto", 100, 140, "Sam Lee", "CTO");
  person("cpo", 370, 140, "Jo Park", "CPO");
  person("cfo", 640, 140, "Riley Chen", "CFO");
  person("eng1", 0, 280, "Platform", "Team", FILL.grey);
  person("eng2", 200, 280, "Product eng", "Team", FILL.grey);
  person("des", 400, 280, "Design", "Team", FILL.grey);
  person("fin", 640, 280, "Finance", "Team", FILL.grey);
  s.link("ceo", "cto", { end: null, side: "v" }).link("ceo", "cpo", { end: null }).link("ceo", "cfo", { end: null, side: "v" })
    .link("cto", "eng1", { end: null, side: "v" }).link("cto", "eng2", { end: null, side: "v" }).link("cpo", "des", { end: null, side: "v" }).link("cfo", "fin", { end: null });
  return s.items;
}

function network() {
  const s = new Sketch();
  s.node("internet", ellipse(330, 0, 200, 90, { fill: FILL.teal, label: "Internet" }))
    .node("fw", rect(355, 150, 150, 64, { fill: FILL.red, round: true, label: "Firewall" }))
    .node("router", ellipse(375, 270, 110, 80, { fill: FILL.blue, label: "Core router", fontSize: 14 }))
    .node("sw1", rect(120, 410, 170, 56, { fill: FILL.blue, label: "Switch · Office" }))
    .node("sw2", rect(570, 410, 170, 56, { fill: FILL.blue, label: "Switch · Servers" }))
    .node("dmz", rect(650, 270, 170, 64, { fill: FILL.amber, round: true, label: "DMZ web server" }));
  ["Laptops", "Printers", "Wi-Fi AP"].forEach((label, index) => s.node(`o${index}`, rect(index * 140, 530, 120, 56, { fill: FILL.white, round: true, label, fontSize: 14 })));
  ["App server", "File server"].forEach((label, index) => s.node(`v${index}`, rect(520 + index * 160, 530, 140, 56, { fill: FILL.grey, round: true, label, fontSize: 14 })));
  s.add(...cylinder(860, 520, 110, 76, { fill: FILL.blue }), text(880, 604, "Backup NAS", { size: 14 }));
  s.link("internet", "fw", { end: null }).link("fw", "router", { end: null }).link("fw", "dmz", { end: null, side: "h" })
    .link("router", "sw1", { end: null, side: "v" }).link("router", "sw2", { end: null, side: "v" });
  [0, 1, 2].forEach((index) => s.link("sw1", `o${index}`, { end: null, side: "v" }));
  [0, 1].forEach((index) => s.link("sw2", `v${index}`, { end: null, side: "v" }));
  return s.items;
}

export const DIAGRAM_STARTERS: DiagramStarter[] = [
  { id: "dg-flowchart", name: "Flowchart", kind: "Process", keywords: "flow decision process steps", description: "Start, steps, a decision with two branches, and an end.", build: flowchart },
  { id: "dg-swimlane", name: "Swimlane process", kind: "Process", keywords: "lanes cross-functional bpmn handoff", description: "Three lanes showing who does what, with hand-offs.", build: swimlane },
  { id: "dg-sequence", name: "Sequence diagram", kind: "Software", keywords: "uml sequence messages calls lifeline", description: "Four participants and request/response messages.", build: sequence },
  { id: "dg-erd", name: "Entity relationship", kind: "Data", keywords: "erd database schema tables relations", description: "Users, orders, items, and products with keys and relations.", build: erd },
  { id: "dg-class", name: "Class diagram", kind: "Software", keywords: "uml class inheritance composition oop", description: "An abstract base, two subclasses, and a container.", build: classDiagram },
  { id: "dg-state", name: "State machine", kind: "Software", keywords: "uml state transitions lifecycle workflow", description: "A review lifecycle with transitions and end state.", build: stateMachine },
  { id: "dg-c4", name: "C4 model", kind: "Software", keywords: "c4 context container component architecture frames", description: "Context, container, and component views as three frames.", build: c4 },
  { id: "dg-mindmap", name: "Mind map", kind: "Structure", keywords: "mind map brainstorm ideas branches", description: "A central topic with four branches and notes.", build: mindMap },
  { id: "dg-org", name: "Org chart", kind: "Structure", keywords: "organization hierarchy team reporting", description: "Leadership and teams in a reporting tree.", build: orgChart },
  { id: "dg-network", name: "Network topology", kind: "Network", keywords: "network lan firewall router switch dmz", description: "Internet edge, firewall, DMZ, core, and access switches.", build: network },
  ...PLANNING_STARTERS,
  ...PLATFORM_STARTERS,
  ...AI_STARTERS,
  ...CLOUD_STARTERS,
  ...SOFTWARE_STARTERS,
  ...BUSINESS_STARTERS,
  ...SECURITY_STARTERS,
  ...INTERVIEW_STARTERS,
];

export const DIAGRAM_STARTERS_BY_ID = new Map(DIAGRAM_STARTERS.map((item) => [item.id, item]));
