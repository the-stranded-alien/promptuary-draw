// Promptuary Draw's core shapes: one consistent, styleable family across thirteen sections.

import { FLOWCHART } from "./flowchart";
import { CORE_SECTIONS } from "./kit";
import type { CoreShape } from "./kit";
import { AI_PARTS, ARROWS, BPMN, NETWORK_MORE, PLANNING, THREAT, WIREFRAME_MORE } from "./more";
import { DATA, NETWORK } from "./networkData";
import { SYSTEM_DESIGN } from "./systemDesign";
import { C4_SHAPES, UML } from "./uml";
import { ANNOTATIONS, WIREFRAME } from "./wireframeNotes";

export { CORE_SECTIONS };
export type { CoreSection, CoreShape, Point } from "./kit";

export const CORE_SHAPES: CoreShape[] = [
  ...FLOWCHART, ...SYSTEM_DESIGN, ...NETWORK, ...NETWORK_MORE, ...DATA, ...AI_PARTS, ...ARROWS, ...UML, ...C4_SHAPES,
  ...BPMN, ...THREAT, ...PLANNING, ...WIREFRAME, ...WIREFRAME_MORE, ...ANNOTATIONS,
];

export const CORE_SHAPES_BY_ID = new Map(CORE_SHAPES.map((item) => [item.id, item]));
