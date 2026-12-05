// Plan 5 sections: BPMN, threat modeling, AI and data parts, planning, and arrows and brackets,
// plus extra network and wireframe parts. Same kit, so they take the board's canvas style.

import { arc, arrow, cylinder, diamond, ellipse, FILL, INK, labelBox, MUTED, path, polygon, rect, shape, text } from "./kit";

const B = "BPMN" as const;
const T = "Threat model" as const;
const AI = "AI" as const;
const P = "Planning" as const;
const AR = "Arrows" as const;
const N = "Network" as const;
const W = "Wireframe" as const;
const GREY = "#adb5bd";
const BLUE = "#1c7ed6";
/** kit.arc in degrees (0 = east, clockwise on screen). */
const arcD = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, steps = 12) => arc(cx, cy, rx, ry, (a0 * Math.PI) / 180, (a1 * Math.PI) / 180, steps);
const below = (width: number, y: number, value: string) => labelBox(-10, y + 4, width + 20, 28, value, { fontSize: 15 });

export const BPMN = [
  shape({ id: "bpmn-start", name: "Start event", section: B, keywords: "bpmn start event circle begin trigger", width: 80, height: 108,
    build: () => [ellipse(14, 0, 52, 52, { fill: FILL.green, stroke: "#2f9e44" }), below(80, 54, "Start")] }),
  shape({ id: "bpmn-end", name: "End event", section: B, keywords: "bpmn end event stop finish terminate", width: 80, height: 108,
    build: () => [ellipse(14, 0, 52, 52, { fill: FILL.red, stroke: "#e03131", width: 4 }), below(80, 54, "End")] }),
  shape({ id: "bpmn-intermediate", name: "Intermediate event", section: B, keywords: "bpmn intermediate event timer message catch throw", width: 80, height: 108,
    build: () => [ellipse(14, 0, 52, 52, { fill: FILL.amber }), ellipse(20, 6, 40, 40), below(80, 54, "Event")] }),
  shape({ id: "bpmn-timer", name: "Timer event", section: B, keywords: "bpmn timer event clock wait delay schedule", width: 80, height: 108,
    build: () => [ellipse(14, 0, 52, 52, { fill: FILL.amber }), ellipse(20, 6, 40, 40), path([[40, 26], [40, 14]], { width: 2 }), path([[40, 26], [50, 30]], { width: 2 }), below(80, 54, "Wait")] }),
  shape({ id: "bpmn-message", name: "Message event", section: B, keywords: "bpmn message event envelope email receive send", width: 80, height: 108,
    build: () => [ellipse(14, 0, 52, 52, { fill: FILL.blue }), rect(27, 17, 26, 18, { fill: FILL.white, width: 1.5 }), path([[27, 17], [40, 28], [53, 17]], { width: 1.5 }), below(80, 54, "Message")] }),
  shape({ id: "bpmn-task", name: "Task", section: B, keywords: "bpmn task activity step work", width: 160, height: 80,
    build: () => [rect(0, 0, 160, 80, { fill: FILL.white, round: true, label: "Task" })] }),
  shape({ id: "bpmn-user-task", name: "User task", section: B, keywords: "bpmn user task human manual approval", width: 160, height: 80,
    build: () => [rect(0, 0, 160, 80, { fill: FILL.white, round: true, label: "Review request" }), ellipse(10, 8, 12, 12, { width: 1.5 }), path([[6, 30], [8, 22], [24, 22], [26, 30]], { width: 1.5 })] }),
  shape({ id: "bpmn-service-task", name: "Service task", section: B, keywords: "bpmn service task automated system api call", width: 160, height: 80,
    build: () => [rect(0, 0, 160, 80, { fill: FILL.white, round: true, label: "Call API" }), ellipse(8, 8, 18, 18, { width: 1.5 }), ellipse(13, 13, 8, 8, { width: 1.5 })] }),
  shape({ id: "bpmn-subprocess", name: "Subprocess", section: B, keywords: "bpmn subprocess collapsed call activity", width: 160, height: 80,
    build: () => [rect(0, 0, 160, 80, { fill: FILL.white, round: true, label: "Subprocess" }), rect(72, 62, 16, 16, { width: 1.5 }), path([[76, 70], [84, 70]], { width: 1.5 }), path([[80, 66], [80, 74]], { width: 1.5 })] }),
  shape({ id: "bpmn-xor", name: "Exclusive gateway", section: B, keywords: "bpmn gateway exclusive xor decision branch", width: 80, height: 108,
    build: () => [diamond(10, 0, 60, 60, { fill: FILL.yellow }), path([[30, 20], [50, 40]], { width: 3 }), path([[50, 20], [30, 40]], { width: 3 }), below(80, 62, "Decide")] }),
  shape({ id: "bpmn-and", name: "Parallel gateway", section: B, keywords: "bpmn gateway parallel and fork join", width: 80, height: 108,
    build: () => [diamond(10, 0, 60, 60, { fill: FILL.yellow }), path([[40, 16], [40, 44]], { width: 3 }), path([[26, 30], [54, 30]], { width: 3 }), below(80, 62, "Split")] }),
  shape({ id: "bpmn-pool", name: "Pool with lanes", section: B, keywords: "bpmn pool lane swimlane participant role", width: 600, height: 240, ports: [],
    build: () => [rect(0, 0, 600, 240, { fill: FILL.white }), path([[40, 0], [40, 240]]), path([[40, 120], [600, 120]]), labelBox(0, 0, 40, 240, "Org", { fontSize: 14 }),
      text(52, 8, "Customer", { size: 14, stroke: MUTED }), text(52, 128, "Support", { size: 14, stroke: MUTED })] }),
  shape({ id: "bpmn-data", name: "Data object", section: B, keywords: "bpmn data object document input output", width: 70, height: 116,
    build: () => [polygon([[6, 0], [46, 0], [64, 18], [64, 82], [6, 82]], { fill: FILL.white }), path([[46, 0], [46, 18], [64, 18]], { width: 1.5 }), labelBox(-10, 86, 90, 28, "Order", { fontSize: 14 })] }),
  shape({ id: "bpmn-store", name: "Data store", section: B, keywords: "bpmn data store database persistence", width: 90, height: 116,
    build: () => [...cylinder(5, 0, 80, 80, { fill: FILL.white }), labelBox(-5, 86, 100, 28, "Records", { fontSize: 14 })] }),
];

export const THREAT = [
  shape({ id: "dfd-process", name: "Process", section: T, keywords: "dfd data flow process threat model stride", width: 120, height: 120,
    build: () => [ellipse(0, 0, 120, 120, { fill: FILL.blue, label: "Process" })] }),
  shape({ id: "dfd-multiprocess", name: "Complex process", section: T, keywords: "dfd complex multiple process threat model", width: 120, height: 120,
    build: () => [ellipse(0, 0, 120, 120, { fill: FILL.blue }), ellipse(8, 8, 104, 104, { fill: FILL.blue, label: "Services" })] }),
  shape({ id: "dfd-store", name: "Data store (DFD)", section: T, keywords: "dfd data store database threat model parallel lines", width: 180, height: 60,
    build: () => [path([[0, 0], [180, 0]]), path([[0, 60], [180, 60]]), labelBox(0, 0, 180, 60, "Data store")] }),
  shape({ id: "dfd-external", name: "External entity", section: T, keywords: "dfd external entity actor interactor threat model", width: 150, height: 80,
    build: () => [rect(0, 0, 150, 80, { fill: FILL.grey, label: "External entity" })] }),
  shape({ id: "dfd-boundary", name: "Trust boundary", section: T, keywords: "trust boundary threat model zone security perimeter", width: 360, height: 220, ports: [],
    build: () => [rect(0, 0, 360, 220, { stroke: "#e03131", dashed: true }), text(12, 8, "Trust boundary", { size: 14, stroke: "#e03131" })] }),
  shape({ id: "dfd-boundary-line", name: "Boundary line", section: T, keywords: "trust boundary line curve threat model crossing", width: 240, height: 80, ports: [],
    build: () => [path(arcD(120, 100, 120, 80, 200, 340, 16), { stroke: "#e03131", dashed: true, width: 2 }), labelBox(60, 50, 120, 28, "Boundary", { fontSize: 13, labelColor: "#e03131" })] }),
  shape({ id: "dfd-flow", name: "Data flow", section: T, keywords: "dfd data flow arrow request threat model", width: 200, height: 40, ports: [],
    build: () => [arrow(0, 28, 200, 28), labelBox(40, 0, 120, 22, "HTTPS request", { fontSize: 13 })] }),
  shape({ id: "threat-tag", name: "Threat marker", section: T, keywords: "threat risk stride vulnerability marker tag", width: 120, height: 44,
    build: () => [polygon([[0, 0], [100, 0], [120, 22], [100, 44], [0, 44]], { fill: FILL.red, stroke: "#e03131", label: "T1 Spoofing", fontSize: 13 })] }),
  shape({ id: "threat-mitigation", name: "Mitigation", section: T, keywords: "mitigation control countermeasure fix security", width: 140, height: 44,
    build: () => [rect(0, 0, 140, 44, { fill: FILL.green, stroke: "#2f9e44", round: true, label: "M1 mTLS", fontSize: 13 })] }),
];

export const AI_PARTS = [
  shape({ id: "ai-model", name: "Model", section: AI, keywords: "llm model ai foundation model inference", width: 150, height: 90,
    build: () => [rect(0, 0, 150, 90, { fill: FILL.violet, stroke: "#7048e8", round: true, label: "LLM" }), ...[[12, 12], [130, 12], [12, 70], [130, 70]].map(([x, y]) => ellipse(x, y, 8, 8, { fill: "#7048e8", stroke: "#7048e8", width: 1 }))] }),
  shape({ id: "ai-prompt", name: "Prompt", section: AI, keywords: "prompt template system instructions input", width: 170, height: 100,
    build: () => [rect(0, 0, 170, 100, { fill: FILL.yellow, round: true }), text(12, 10, "Prompt", { size: 14, stroke: MUTED }), labelBox(12, 30, 146, 60, "You are a helpful…", { fontSize: 14, align: "left", valign: "top" })] }),
  shape({ id: "ai-vector-store", name: "Vector store", section: AI, keywords: "vector store database embeddings rag retrieval index", width: 130, height: 134,
    build: () => [...cylinder(0, 0, 130, 100, { fill: FILL.indigo }), ...[[30, 48], [56, 40], [82, 56], [48, 70], [92, 76]].map(([x, y]) => ellipse(x, y, 8, 8, { fill: "#4263eb", stroke: "#4263eb", width: 1 })), below(130, 102, "Vector store")] }),
  shape({ id: "ai-embedding", name: "Embedding", section: AI, keywords: "embedding vectors encoder numbers", width: 150, height: 70,
    build: () => [rect(0, 0, 150, 70, { fill: FILL.indigo, round: true, label: "[0.12, -0.4, …]", fontSize: 14 })] }),
  shape({ id: "ai-agent", name: "Agent", section: AI, keywords: "ai agent autonomous planner loop llm", width: 140, height: 136,
    build: () => [rect(10, 10, 120, 90, { fill: FILL.teal, stroke: "#0ca678", round: true }), ellipse(40, 36, 14, 14, { fill: INK }), ellipse(86, 36, 14, 14, { fill: INK }), path([[50, 74], [90, 74]], { width: 3 }), path([[70, 10], [70, 0]], { width: 2 }), below(140, 102, "Agent")] }),
  shape({ id: "ai-tool", name: "Tool", section: AI, keywords: "tool function call mcp plugin action", width: 140, height: 70,
    build: () => [rect(0, 0, 140, 70, { fill: FILL.amber, round: true, label: "search_docs()", fontSize: 14 })] }),
  shape({ id: "ai-eval", name: "Eval", section: AI, keywords: "eval evaluation benchmark test score quality", width: 140, height: 80,
    build: () => [rect(0, 0, 140, 80, { fill: FILL.green, round: true }), text(12, 10, "Eval", { size: 14, stroke: MUTED }), text(12, 34, "92% pass", { size: 22 })] }),
  shape({ id: "ai-guardrail", name: "Guardrail", section: AI, keywords: "guardrail safety moderation filter policy", width: 120, height: 130,
    build: () => [polygon([[60, 0], [112, 18], [104, 70], [60, 96], [16, 70], [8, 18]], { fill: FILL.red, stroke: "#e03131" }), path([[40, 48], [56, 62], [82, 34]], { width: 3 }), below(120, 98, "Guardrail")] }),
  shape({ id: "ai-memory", name: "Memory", section: AI, keywords: "memory context conversation history state", width: 150, height: 80,
    build: () => [rect(0, 0, 150, 80, { fill: FILL.pink, round: true, label: "Memory" }), ...[20, 40, 60].map((y) => path([[110, y], [138, y]], { width: 1.5 }))] }),
  shape({ id: "ai-rag", name: "Retriever", section: AI, keywords: "retriever rag retrieval search rerank context", width: 150, height: 80,
    build: () => [rect(0, 0, 150, 80, { fill: FILL.blue, round: true, label: "Retriever" }), ellipse(112, 10, 22, 22, { width: 2 }), path([[130, 28], [140, 38]], { width: 2 })] }),
];

export const PLANNING = [
  shape({ id: "plan-gantt", name: "Gantt bar", section: P, keywords: "gantt bar task duration schedule timeline", width: 240, height: 36,
    build: () => [rect(0, 0, 240, 36, { fill: FILL.blue, stroke: BLUE, round: true, label: "Design · 2 weeks", fontSize: 14, align: "left" })] }),
  shape({ id: "plan-milestone", name: "Milestone", section: P, keywords: "milestone diamond deadline launch date", width: 100, height: 92,
    build: () => [diamond(30, 0, 40, 40, { fill: "#f59f00", stroke: "#f08c00" }), labelBox(-10, 46, 120, 44, "Launch\nMar 3", { fontSize: 13 })] }),
  shape({ id: "plan-tick", name: "Timeline tick", section: P, keywords: "timeline tick marker date point event", width: 120, height: 90,
    build: () => [path([[0, 30], [120, 30]], { width: 3 }), ellipse(52, 22, 16, 16, { fill: FILL.white, width: 3 }), labelBox(0, 46, 120, 40, "Q1\nBeta", { fontSize: 13 }), text(42, 0, "2026", { size: 13, stroke: MUTED })] }),
  shape({ id: "plan-progress", name: "Progress bar", section: P, keywords: "progress bar percent completion status", width: 240, height: 44,
    build: () => [text(0, 0, "Migration  60%", { size: 13, stroke: MUTED }), rect(0, 22, 240, 16, { fill: FILL.grey, round: true, width: 1 }), rect(0, 22, 144, 16, { fill: "#40c057", stroke: "#2f9e44", round: true, width: 1 })] }),
  shape({ id: "plan-bars", name: "Bar chart", section: P, keywords: "bar chart column chart metrics graph placeholder", width: 200, height: 140,
    build: () => [path([[0, 0], [0, 140], [200, 140]], { width: 2 }), ...[[20, 60], [64, 100], [108, 40], [152, 120]].map(([x, h]) => rect(x, 140 - h, 32, h, { fill: FILL.blue, stroke: BLUE, width: 1 }))] }),
  shape({ id: "plan-pie", name: "Pie chart", section: P, keywords: "pie chart donut share percentage placeholder", width: 140, height: 140,
    build: () => [ellipse(0, 0, 140, 140, { fill: FILL.blue, stroke: BLUE }), polygon([[70, 70], ...arcD(70, 70, 70, 70, -90, 30, 10)], { fill: "#74c0fc", stroke: BLUE }), polygon([[70, 70], ...arcD(70, 70, 70, 70, 30, 120, 8)], { fill: "#d0ebff", stroke: BLUE })] }),
  shape({ id: "plan-kpi", name: "KPI tile", section: P, keywords: "kpi metric number stat tile okr", width: 160, height: 90,
    build: () => [rect(0, 0, 160, 90, { fill: FILL.white, round: true }), text(14, 12, "Weekly users", { size: 13, stroke: MUTED }), text(14, 36, "12.4k", { size: 28 }), text(104, 46, "▲ 8%", { size: 13, stroke: "#2f9e44" })] }),
  shape({ id: "plan-card", name: "Task card", section: P, keywords: "kanban card task ticket story issue", width: 200, height: 90,
    build: () => [rect(0, 0, 200, 90, { fill: FILL.white, round: true }), rect(0, 0, 6, 90, { fill: BLUE, stroke: BLUE, width: 1 }), labelBox(16, 8, 176, 48, "Add SSO login", { fontSize: 15, align: "left", valign: "top" }), rect(16, 60, 56, 20, { fill: FILL.violet, stroke: "#7048e8", width: 1, round: true, label: "Auth", fontSize: 12 })] }),
  shape({ id: "plan-swimlane", name: "Roadmap lane", section: P, keywords: "roadmap lane quarter track swimlane", width: 520, height: 80, ports: [],
    build: () => [rect(0, 0, 520, 80, { fill: FILL.grey, stroke: GREY }), labelBox(0, 0, 100, 80, "Platform", { fontSize: 14 }), path([[100, 0], [100, 80]], { stroke: GREY })] }),
];

export const ARROWS = [
  shape({ id: "arr-block", name: "Block arrow", section: AR, keywords: "block arrow fat arrow direction next", width: 160, height: 80,
    build: () => [polygon([[0, 20], [110, 20], [110, 0], [160, 40], [110, 80], [110, 60], [0, 60]], { fill: FILL.blue, stroke: BLUE })] }),
  shape({ id: "arr-double", name: "Double arrow", section: AR, keywords: "double arrow two way bidirectional sync exchange", width: 180, height: 80,
    build: () => [polygon([[0, 40], [40, 0], [40, 20], [140, 20], [140, 0], [180, 40], [140, 80], [140, 60], [40, 60], [40, 80]], { fill: FILL.teal, stroke: "#0ca678" })] }),
  shape({ id: "arr-chevron", name: "Chevron step", section: AR, keywords: "chevron process step stage phase", width: 160, height: 70,
    build: () => [polygon([[0, 0], [130, 0], [160, 35], [130, 70], [0, 70], [30, 35]], { fill: FILL.amber, stroke: "#f08c00" }), labelBox(30, 0, 100, 70, "Step")] }),
  shape({ id: "arr-chevrons", name: "Chevron process", section: AR, keywords: "chevron process steps stages pipeline phases", width: 420, height: 70, ports: [[0, 0.5], [1, 0.5]],
    build: () => ["Plan", "Build", "Ship"].flatMap((label, index) => {
      const x = index * 136;
      return [polygon([[x, 0], [x + 130, 0], [x + 150, 35], [x + 130, 70], [x, 70], [x + 20, 35]], { fill: [FILL.blue, FILL.violet, FILL.green][index], stroke: INK }), labelBox(x + 20, 0, 110, 70, label)];
    }) }),
  shape({ id: "arr-cycle", name: "Cycle", section: AR, keywords: "cycle loop circular iterate feedback", width: 160, height: 160,
    build: () => [path(arcD(80, 80, 66, 66, -60, 200, 18), { width: 4, stroke: BLUE }), polygon([[18, 44], [44, 60], [16, 66]], { fill: BLUE, stroke: BLUE, width: 1 }), labelBox(30, 60, 100, 40, "Iterate")] }),
  shape({ id: "arr-brace-left", name: "Curly brace", section: AR, keywords: "curly brace bracket group annotate", width: 40, height: 200, ports: [[0, 0.5]],
    build: () => [path([[36, 0], [22, 6], [20, 90], [4, 100], [20, 110], [22, 194], [36, 200]], { width: 2 })] }),
  shape({ id: "arr-brace-top", name: "Brace (horizontal)", section: AR, keywords: "curly brace horizontal span range bracket", width: 240, height: 70,
    build: () => [path([[0, 4], [6, 18], [110, 20], [120, 34], [130, 20], [234, 18], [240, 4]], { width: 2 }), labelBox(60, 38, 120, 28, "3 weeks", { fontSize: 14 })] }),
  shape({ id: "arr-uturn", name: "U-turn arrow", section: AR, keywords: "u-turn return loop back arrow", width: 160, height: 120,
    build: () => [path([[0, 100], [110, 100], ...arcD(110, 60, 40, 40, 90, -90, 10), [30, 20]], { width: 4, stroke: BLUE }), polygon([[30, 6], [6, 20], [30, 34]], { fill: BLUE, stroke: BLUE, width: 1 })] }),
  shape({ id: "arr-split", name: "Split arrow", section: AR, keywords: "split fork fan out branch arrows", width: 180, height: 140, ports: [[0, 0.5]],
    build: () => [arrow(0, 70, 180, 10), arrow(0, 70, 180, 70), arrow(0, 70, 180, 130)] }),
];

export const NETWORK_MORE = [
  shape({ id: "net-lb-pair", name: "Load balancer pair", section: N, keywords: "load balancer pair ha active standby redundant", width: 200, height: 110,
    build: () => [rect(0, 0, 90, 70, { fill: FILL.green, round: true, label: "LB 1" }), rect(110, 0, 90, 70, { fill: FILL.grey, round: true, label: "LB 2" }), path([[90, 35], [110, 35]], { dashed: true }), labelBox(0, 78, 200, 28, "Active / standby", { fontSize: 14 })] }),
  shape({ id: "net-dmz", name: "DMZ", section: N, keywords: "dmz perimeter network zone public subnet", width: 320, height: 200, ports: [],
    build: () => [rect(0, 0, 320, 200, { stroke: "#f08c00", fill: FILL.amber, dashed: true, opacity: 60 }), text(12, 8, "DMZ", { size: 15, stroke: "#e8590c" })] }),
  shape({ id: "net-vlan", name: "VLAN", section: N, keywords: "vlan segment network subnet layer 2", width: 300, height: 180, ports: [],
    build: () => [rect(0, 0, 300, 180, { stroke: "#1971c2", dotted: true, round: true }), rect(10, 10, 80, 24, { fill: "#1971c2", stroke: "#1971c2", round: true, label: "VLAN 10", fontSize: 13, labelColor: "#ffffff" })] }),
  shape({ id: "net-rack", name: "Server rack", section: N, keywords: "rack server cabinet datacenter units", width: 110, height: 196,
    build: () => [rect(5, 0, 100, 160, { fill: FILL.grey, width: 3 }), ...[12, 40, 68, 96, 124].map((y) => rect(14, y, 82, 22, { fill: FILL.white, width: 1 })), ...[12, 40, 68, 96, 124].map((y) => ellipse(82, y + 8, 6, 6, { fill: "#40c057", stroke: "#2f9e44", width: 1 })), below(110, 162, "Rack")] }),
  shape({ id: "net-wifi", name: "Wireless access point", section: N, keywords: "wifi access point wireless ap wlan", width: 110, height: 126,
    build: () => [path(arcD(55, 70, 46, 46, 220, 320, 8), { width: 3 }), path(arcD(55, 70, 30, 30, 220, 320, 8), { width: 3 }), path(arcD(55, 70, 14, 14, 220, 320, 6), { width: 3 }), rect(15, 72, 80, 18, { fill: FILL.blue, round: true }), below(110, 92, "Access point")] }),
];

export const WIREFRAME_MORE = [
  shape({ id: "wf-list", name: "List", section: W, keywords: "list rows items table view", width: 240, height: 150,
    build: () => [rect(0, 0, 240, 150, { stroke: GREY, fill: FILL.white, round: true }), ...[0, 50, 100].flatMap((y) => [ellipse(12, y + 13, 24, 24, { stroke: GREY, fill: FILL.grey, width: 1 }), text(46, y + 10, "List item", { size: 14 }), text(46, y + 28, "Secondary text", { size: 12, stroke: MUTED })]), path([[0, 50], [240, 50]], { stroke: GREY, width: 1 }), path([[0, 100], [240, 100]], { stroke: GREY, width: 1 })] }),
  shape({ id: "wf-form", name: "Form", section: W, keywords: "form fields inputs submit sign up", width: 260, height: 220,
    build: () => [rect(0, 0, 260, 220, { stroke: GREY, fill: FILL.white, round: true }), ...[16, 76].flatMap((y, i) => [text(16, y, ["Email", "Password"][i], { size: 12, stroke: MUTED }), rect(16, y + 18, 228, 32, { stroke: GREY, fill: FILL.white, round: true, width: 1 })]),
      rect(16, 160, 228, 40, { stroke: BLUE, fill: BLUE, round: true, label: "Sign in", fontSize: 15, labelColor: "#ffffff" })] }),
  shape({ id: "wf-toggle", name: "Toggle", section: W, keywords: "toggle switch on off setting", width: 160, height: 30,
    build: () => [rect(0, 2, 48, 26, { stroke: BLUE, fill: BLUE, round: true, width: 1 }), ellipse(25, 5, 20, 20, { stroke: "#ffffff", fill: "#ffffff", width: 1 }), text(60, 5, "Notifications", { size: 14 })] }),
  shape({ id: "wf-slider", name: "Slider", section: W, keywords: "slider range input volume value", width: 220, height: 30,
    build: () => [rect(0, 12, 220, 6, { stroke: GREY, fill: FILL.grey, round: true, width: 1 }), rect(0, 12, 130, 6, { stroke: BLUE, fill: BLUE, round: true, width: 1 }), ellipse(120, 4, 22, 22, { stroke: BLUE, fill: FILL.white, width: 2 })] }),
  shape({ id: "wf-avatar", name: "Avatar", section: W, keywords: "avatar profile picture user photo initials", width: 160, height: 56,
    build: () => [ellipse(0, 0, 56, 56, { stroke: GREY, fill: FILL.violet, label: "AK", fontSize: 18 }), text(68, 8, "Ana Kim", { size: 15 }), text(68, 30, "Designer", { size: 13, stroke: MUTED })] }),
  shape({ id: "wf-toast", name: "Toast", section: W, keywords: "toast snackbar notification message alert", width: 280, height: 52,
    build: () => [rect(0, 0, 280, 52, { stroke: INK, fill: INK, round: true, label: "Saved. Undo?", fontSize: 14, align: "left", labelColor: "#ffffff" })] }),
  shape({ id: "wf-checkbox", name: "Checkbox", section: W, keywords: "checkbox check option agree tick", width: 180, height: 26,
    build: () => [rect(0, 2, 22, 22, { stroke: BLUE, fill: BLUE, round: true, width: 1 }), path([[5, 13], [10, 18], [18, 8]], { stroke: "#ffffff", width: 2 }), text(32, 3, "Remember me", { size: 14 })] }),
];
