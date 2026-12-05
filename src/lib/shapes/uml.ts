import { ellipse, FILL, INK, labelBox, path, polygon, rect, shape } from "./kit";

const S = "UML" as const;
const C4 = "C4 model" as const;

export const UML = [
  shape({ id: "uml-class", name: "Class", section: S, keywords: "uml class attributes methods oop object", width: 200, height: 150,
    build: () => [
      rect(0, 0, 200, 36, { fill: FILL.indigo, label: "ClassName", fontSize: 16 }),
      rect(0, 36, 200, 56, { fill: FILL.white, label: "+ id: string\n+ name: string", fontSize: 14, align: "left", valign: "top" }),
      rect(0, 92, 200, 58, { fill: FILL.white, label: "+ save(): void\n+ load(id): Class", fontSize: 14, align: "left", valign: "top" }),
    ] }),
  shape({ id: "uml-interface", name: "Interface", section: S, keywords: "uml interface contract protocol abstract", width: 200, height: 110,
    build: () => [
      rect(0, 0, 200, 50, { fill: FILL.green, label: "«interface»\nRepository", fontSize: 14 }),
      rect(0, 50, 200, 60, { fill: FILL.white, label: "+ find(id)\n+ save(item)", fontSize: 14, align: "left", valign: "top" }),
    ] }),
  shape({ id: "uml-actor", name: "Actor", section: S, keywords: "uml actor stick figure user role", width: 60, height: 130,
    build: () => [ellipse(15, 0, 30, 30, { fill: FILL.white }), path([[30, 30], [30, 72]]), path([[6, 46], [54, 46]]), path([[30, 72], [8, 100]]), path([[30, 72], [52, 100]]), labelBox(-20, 102, 100, 26, "Actor", { fontSize: 15 })] }),
  shape({ id: "uml-use-case", name: "Use case", section: S, keywords: "uml use case goal ellipse feature", width: 180, height: 80,
    build: () => [ellipse(0, 0, 180, 80, { fill: FILL.white, label: "Use case" })] }),
  shape({ id: "uml-component", name: "Component", section: S, keywords: "uml component module service part", width: 180, height: 90,
    build: () => [rect(10, 0, 170, 90, { fill: FILL.blue, label: "Component" }), rect(0, 20, 22, 14, { fill: FILL.white, width: 1.5 }), rect(0, 52, 22, 14, { fill: FILL.white, width: 1.5 })] }),
  shape({ id: "uml-package", name: "Package", section: S, keywords: "uml package namespace folder module", width: 200, height: 130,
    build: () => [rect(0, 0, 76, 22, { fill: FILL.amber, label: "package", fontSize: 13 }), rect(0, 22, 200, 108, { fill: FILL.amber })] }),
  shape({ id: "uml-node", name: "Node", section: S, keywords: "uml deployment node device 3d box", width: 190, height: 110,
    build: () => [polygon([[0, 16], [16, 0], [190, 0], [174, 16]], { fill: FILL.grey }), polygon([[174, 16], [190, 0], [190, 94], [174, 110]], { fill: FILL.grey }), rect(0, 16, 174, 94, { fill: FILL.white, label: "Node" })] }),
  shape({ id: "uml-state", name: "State", section: S, keywords: "uml state machine status rounded", width: 160, height: 70,
    build: () => [rect(0, 0, 160, 70, { fill: FILL.teal, round: true, label: "State" })] }),
  shape({ id: "uml-initial", name: "Initial state", section: S, keywords: "uml start initial pseudostate dot", width: 32, height: 32,
    build: () => [ellipse(0, 0, 32, 32, { fill: INK })] }),
  shape({ id: "uml-final", name: "Final state", section: S, keywords: "uml end final bullseye", width: 36, height: 36,
    build: () => [ellipse(0, 0, 36, 36, { fill: FILL.white }), ellipse(7, 7, 22, 22, { fill: INK })] }),
  shape({ id: "uml-fork", name: "Fork / join", section: S, keywords: "uml fork join bar parallel synchronization", width: 160, height: 10, ports: [[0.5, 0], [0.25, 1], [0.75, 1]],
    build: () => [rect(0, 0, 160, 10, { fill: INK })] }),
  shape({ id: "uml-note", name: "Note", section: S, keywords: "uml note comment folded corner", width: 170, height: 100,
    build: () => [polygon([[0, 0], [146, 0], [170, 24], [170, 100], [0, 100]], { fill: FILL.yellow }), path([[146, 0], [146, 24], [170, 24]]), labelBox(0, 10, 160, 90, "Note", { fontSize: 15 })] }),
];

const c4Box = (id: string, name: string, keywords: string, fill: string, title: string, kind: string, dark = true, dashed = false) =>
  shape({ id, name, section: C4, keywords: `c4 ${keywords}`, width: 220, height: 130,
    build: () => [rect(0, 0, 220, 130, { fill, stroke: dashed ? "#495057" : fill, round: true, dashed, label: `${title}\n[${kind}]\n\nWhat it does`, fontSize: 15, labelColor: dark ? "#ffffff" : INK })] });

export const C4_SHAPES = [
  shape({ id: "c4-person", name: "Person", section: C4, keywords: "c4 person user actor customer", width: 180, height: 170,
    build: () => [ellipse(55, 0, 70, 70, { fill: "#08427b", stroke: "#08427b" }), rect(0, 58, 180, 112, { fill: "#08427b", stroke: "#08427b", round: true, label: "Person\n[Person]\n\nWho they are", fontSize: 15, labelColor: "#ffffff" })] }),
  shape({ id: "c4-person-external", name: "External person", section: C4, keywords: "c4 external person partner user", width: 180, height: 170,
    build: () => [ellipse(55, 0, 70, 70, { fill: "#6b6b6b", stroke: "#6b6b6b" }), rect(0, 58, 180, 112, { fill: "#6b6b6b", stroke: "#6b6b6b", round: true, label: "Person\n[External person]", fontSize: 15, labelColor: "#ffffff" })] }),
  c4Box("c4-system", "Software system", "software system context", "#1168bd", "System", "Software system"),
  c4Box("c4-system-external", "External system", "external software system third party", "#8a8a8a", "External system", "Software system"),
  c4Box("c4-container", "Container", "container app service database", "#438dd5", "Container", "Technology"),
  c4Box("c4-component", "Component", "component module class", "#85bbf0", "Component", "Technology", false),
  shape({ id: "c4-boundary", name: "Boundary", section: C4, keywords: "c4 boundary system enterprise scope", width: 520, height: 320, ports: [],
    build: () => [rect(0, 0, 520, 320, { stroke: "#495057", dashed: true, round: true }), labelBox(8, 286, 260, 30, "System boundary [Software system]", { fontSize: 14, align: "left" })] }),
];
