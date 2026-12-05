import { ellipse, FILL, INK, labelBox, MUTED, path, polygon, rect, shape, text } from "./kit";

const W = "Wireframe" as const;
const A = "Annotations" as const;
const GREY = "#adb5bd";

export const WIREFRAME = [
  shape({ id: "wf-window", name: "Window", section: W, keywords: "desktop window app frame", width: 360, height: 240, ports: [],
    build: () => [rect(0, 0, 360, 240, { stroke: GREY, fill: FILL.white, round: true }), path([[0, 28], [360, 28]], { stroke: GREY }), labelBox(0, 0, 360, 28, "Window title", { fontSize: 13 })] }),
  shape({ id: "wf-browser", name: "Browser frame", section: W, keywords: "browser page url address bar website", width: 420, height: 280, ports: [],
    build: () => [rect(0, 0, 420, 280, { stroke: GREY, fill: FILL.white, round: true }), path([[0, 36], [420, 36]], { stroke: GREY }),
      ...[12, 26, 40].map((x) => ellipse(x, 13, 9, 9, { stroke: GREY, fill: FILL.grey, width: 1 })), rect(64, 8, 300, 20, { stroke: GREY, fill: FILL.grey, width: 1, round: true, label: "https://example.com", fontSize: 12, labelColor: MUTED })] }),
  shape({ id: "wf-phone", name: "Phone frame", section: W, keywords: "phone mobile screen device ios android", width: 200, height: 400, ports: [],
    build: () => [rect(0, 0, 200, 400, { stroke: INK, fill: FILL.white, round: true, width: 3 }), rect(70, 12, 60, 10, { fill: INK, round: true, width: 1 }), path([[70, 384], [130, 384]], { width: 3 })] }),
  shape({ id: "wf-button", name: "Button", section: W, keywords: "button cta submit action", width: 120, height: 40,
    build: () => [rect(0, 0, 120, 40, { stroke: "#1c7ed6", fill: "#1c7ed6", round: true, label: "Button", fontSize: 15, labelColor: "#ffffff" })] }),
  shape({ id: "wf-input", name: "Text input", section: W, keywords: "input field text box form", width: 240, height: 64,
    build: () => [text(0, 0, "Label", { size: 13, stroke: MUTED }), rect(0, 24, 240, 40, { stroke: GREY, fill: FILL.white, round: true, label: "Placeholder", fontSize: 14, align: "left", labelColor: MUTED })] }),
  shape({ id: "wf-dropdown", name: "Dropdown", section: W, keywords: "select dropdown menu picker combobox", width: 240, height: 40,
    build: () => [rect(0, 0, 240, 40, { stroke: GREY, fill: FILL.white, round: true, label: "Choose…", fontSize: 14, align: "left", labelColor: MUTED }), polygon([[212, 16], [226, 16], [219, 25]], { fill: MUTED, stroke: MUTED, width: 1 })] }),
  shape({ id: "wf-card", name: "Card", section: W, keywords: "card tile panel content", width: 220, height: 200,
    build: () => [rect(0, 0, 220, 200, { stroke: GREY, fill: FILL.white, round: true }), rect(0, 0, 220, 100, { stroke: GREY, fill: FILL.grey }), path([[0, 0], [220, 100]], { stroke: GREY, width: 1 }), path([[220, 0], [0, 100]], { stroke: GREY, width: 1 }), labelBox(12, 108, 196, 80, "Card title\nSupporting text", { fontSize: 14, align: "left", valign: "top" })] }),
  shape({ id: "wf-navbar", name: "Navigation bar", section: W, keywords: "nav header menu top bar", width: 420, height: 48,
    build: () => [rect(0, 0, 420, 48, { stroke: GREY, fill: FILL.grey }), text(16, 14, "Logo", { size: 16 }), text(220, 15, "Home    Docs    Pricing", { size: 14, stroke: MUTED })] }),
  shape({ id: "wf-tabs", name: "Tabs", section: W, keywords: "tabs segmented navigation", width: 320, height: 40,
    build: () => [path([[0, 40], [320, 40]], { stroke: GREY }), rect(0, 0, 100, 40, { stroke: "transparent", label: "Overview", fontSize: 14 }), path([[10, 40], [90, 40]], { stroke: "#1c7ed6", width: 3 }), rect(100, 0, 100, 40, { stroke: "transparent", label: "Activity", fontSize: 14, labelColor: MUTED }), rect(200, 0, 100, 40, { stroke: "transparent", label: "Settings", fontSize: 14, labelColor: MUTED })] }),
  shape({ id: "wf-modal", name: "Modal", section: W, keywords: "modal dialog popup overlay", width: 300, height: 180,
    build: () => [rect(0, 0, 300, 180, { stroke: GREY, fill: FILL.white, round: true }), labelBox(16, 12, 268, 70, "Dialog title\nBody text explaining the choice.", { fontSize: 14, align: "left", valign: "top" }),
      rect(172, 128, 112, 36, { stroke: "#1c7ed6", fill: "#1c7ed6", round: true, label: "Confirm", fontSize: 14, labelColor: "#ffffff" }), rect(76, 128, 88, 36, { stroke: GREY, round: true, label: "Cancel", fontSize: 14 })] }),
  shape({ id: "wf-image", name: "Image placeholder", section: W, keywords: "image picture photo placeholder media", width: 200, height: 130,
    build: () => [rect(0, 0, 200, 130, { stroke: GREY, fill: FILL.grey }), path([[0, 0], [200, 130]], { stroke: GREY, width: 1 }), path([[200, 0], [0, 130]], { stroke: GREY, width: 1 })] }),
];

export const ANNOTATIONS = [
  shape({ id: "note-sticky", name: "Sticky note", section: A, keywords: "sticky note post-it comment idea", width: 180, height: 160,
    build: () => [rect(0, 0, 180, 160, { stroke: "#f08c00", fill: "#ffec99", label: "Note", fontSize: 18, align: "left", valign: "top" })] }),
  shape({ id: "note-callout", name: "Callout", section: A, keywords: "callout speech bubble comment explain", width: 200, height: 120, ports: [[0.15, 1]],
    build: () => [polygon([[0, 0], [200, 0], [200, 84], [70, 84], [30, 120], [40, 84], [0, 84]], { fill: FILL.white, stroke: "#1971c2" }), labelBox(0, 0, 200, 84, "Callout")] }),
  shape({ id: "note-badge", name: "Step badge", section: A, keywords: "number step badge order sequence circle", width: 36, height: 36,
    build: () => [ellipse(0, 0, 36, 36, { fill: "#1971c2", stroke: "#1971c2", label: "1", fontSize: 16, labelColor: "#ffffff" })] }),
  shape({ id: "note-bracket", name: "Bracket", section: A, keywords: "bracket brace group span range", width: 24, height: 160, ports: [[1, 0.5]],
    build: () => [path([[20, 0], [8, 0], [8, 70], [0, 80], [8, 90], [8, 160], [20, 160]])] }),
  shape({ id: "note-highlight", name: "Highlight", section: A, keywords: "highlight marker emphasis focus area", width: 220, height: 120, ports: [],
    build: () => [rect(0, 0, 220, 120, { stroke: "transparent", fill: "#ffd43b", opacity: 35 })] }),
  shape({ id: "note-check", name: "Check stamp", section: A, keywords: "check done approved ok tick yes", width: 44, height: 44,
    build: () => [ellipse(0, 0, 44, 44, { fill: "#d3f9d8", stroke: "#2f9e44" }), path([[12, 23], [19, 30], [32, 15]], { stroke: "#2f9e44", width: 3 })] }),
  shape({ id: "note-cross", name: "Cross stamp", section: A, keywords: "cross no rejected fail x error", width: 44, height: 44,
    build: () => [ellipse(0, 0, 44, 44, { fill: "#ffe3e3", stroke: "#e03131" }), path([[14, 14], [30, 30]], { stroke: "#e03131", width: 3 }), path([[30, 14], [14, 30]], { stroke: "#e03131", width: 3 })] }),
  shape({ id: "note-heading", name: "Heading", section: A, keywords: "title heading text label header", width: 260, height: 40, ports: [],
    build: () => [text(0, 0, "Diagram title", { size: 28 })] }),
];
