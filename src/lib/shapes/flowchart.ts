import { arc, diamond, ellipse, FILL, labelBox, path, polygon, rect, shape } from "./kit";

const S = "Flowchart" as const;

export const FLOWCHART = [
  shape({ id: "process", name: "Process", section: S, keywords: "step action task box", width: 160, height: 80,
    build: () => [rect(0, 0, 160, 80, { fill: FILL.blue, round: true, label: "Process" })] }),
  shape({ id: "decision", name: "Decision", section: S, keywords: "if branch condition question diamond", width: 170, height: 110,
    build: () => [diamond(0, 0, 170, 110, { fill: FILL.amber, label: "Decision?" })] }),
  shape({ id: "terminator", name: "Start / end", section: S, keywords: "terminator start end begin stop pill", width: 160, height: 56,
    build: () => [rect(0, 0, 160, 56, { fill: FILL.green, round: true, label: "Start" })] }),
  shape({ id: "data", name: "Data (input/output)", section: S, keywords: "io input output parallelogram", width: 170, height: 80,
    build: () => [polygon([[24, 0], [170, 0], [146, 80], [0, 80]], { fill: FILL.violet }), labelBox(24, 0, 122, 80, "Data")] }),
  shape({ id: "document", name: "Document", section: S, keywords: "report file paper wavy", width: 160, height: 96,
    build: () => [
      polygon([[0, 0], [160, 0], [160, 80], ...arc(120, 80, 40, 12, 0, Math.PI, 8).slice(1), ...arc(40, 80, 40, 12, 0, -Math.PI, 8).slice(1)], { fill: FILL.white }),
      labelBox(0, 0, 160, 76, "Document"),
    ] }),
  shape({ id: "manual-input", name: "Manual input", section: S, keywords: "keyboard entry form user input", width: 160, height: 80,
    build: () => [polygon([[0, 24], [160, 0], [160, 80], [0, 80]], { fill: FILL.white }), labelBox(0, 24, 160, 56, "Manual input")] }),
  shape({ id: "predefined", name: "Predefined process", section: S, keywords: "subroutine function call module", width: 170, height: 80,
    build: () => [rect(0, 0, 170, 80, { fill: FILL.blue, label: "Subprocess" }), path([[14, 0], [14, 80]]), path([[156, 0], [156, 80]])] }),
  shape({ id: "delay", name: "Delay", section: S, keywords: "wait pause timer d shape", width: 150, height: 80,
    build: () => [polygon([[0, 0], [110, 0], ...arc(110, 40, 40, 40, -Math.PI / 2, Math.PI / 2, 12).slice(1), [0, 80]], { fill: FILL.white }), labelBox(0, 0, 130, 80, "Delay")] }),
  shape({ id: "connector", name: "Connector", section: S, keywords: "on-page reference circle jump", width: 48, height: 48,
    build: () => [ellipse(0, 0, 48, 48, { fill: FILL.white, label: "A" })] }),
  shape({ id: "swimlane", name: "Swimlane", section: S, keywords: "lane pool responsibility actor row", width: 640, height: 160, ports: [],
    build: () => [rect(0, 0, 640, 160, { stroke: "#adb5bd" }), rect(0, 0, 44, 160, { stroke: "#adb5bd", fill: FILL.grey }), labelBox(0, 0, 44, 160, "Lane", { fontSize: 14 })] }),
];
