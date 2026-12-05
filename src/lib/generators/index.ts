// The diagram generators offered in the Generate dialog and the command palette.

import { erdDiagram } from "./erd";
import { mindMap } from "./mindmap";
import { sequenceDiagram } from "./sequence";
import { tableDiagram } from "./table";
import { textToDiagram } from "./text";
import { timelineDiagram } from "./timeline";
import type { Generated, IconLookup } from "./common";

export type { Generated, IconLookup, IconRef } from "./common";

export type GeneratorId = "text" | "sequence" | "erd" | "table" | "mindmap" | "timeline";
export type GeneratorOptions = { iconFor?: IconLookup; mindMapLayout?: "balanced" | "right" };

export type Generator = {
  id: GeneratorId;
  label: string;
  description: string;
  keywords: string;
  example: string;
  run: (source: string, options: GeneratorOptions) => Generated;
};

export const GENERATORS: Generator[] = [
  {
    id: "text", label: "Text to diagram", description: "One chain per line. [Type: name] adds the service's icon; --> is dashed; “: label” names the last arrow.",
    keywords: "text diagram dsl write type arrows chain quick",
    example: "direction: right\nUser -> [CloudFront: CDN] -> [ALB: load balancer] -> [ECS: api]\napi -> [RDS: orders db]\napi --> [SQS: events]: async\nevents -> [Lambda: worker]",
    run: (source, options) => textToDiagram(source, options.iconFor),
  },
  {
    id: "sequence", label: "Sequence diagram", description: "“A -> B: message” calls, “B --> A: reply” returns, and “note over A: text”.",
    keywords: "sequence uml messages lifeline interaction calls",
    example: "participant User\nparticipant Web\nparticipant API\nparticipant DB\nUser -> Web: Open checkout\nWeb -> API: POST /orders\nAPI -> DB: insert order\nDB --> API: order id\nnote over API: Publishes OrderCreated\nAPI --> Web: 201 Created\nWeb --> User: Confirmation",
    run: (source) => sequenceDiagram(source),
  },
  {
    id: "erd", label: "Entity relationship", description: "Paste SQL CREATE TABLE statements, or write “table: column pk type, column fk other.id”.",
    keywords: "erd entity relationship database schema sql ddl tables crow foot",
    example: "CREATE TABLE teams (\n  id serial PRIMARY KEY,\n  name text NOT NULL\n);\nCREATE TABLE users (\n  id serial PRIMARY KEY,\n  email text NOT NULL,\n  team_id int REFERENCES teams(id)\n);\nCREATE TABLE orders (\n  id serial PRIMARY KEY,\n  user_id int NOT NULL REFERENCES users(id),\n  total numeric(10,2),\n  created_at timestamptz\n);",
    run: (source) => erdDiagram(source),
  },
  {
    id: "table", label: "Table", description: "Paste CSV, TSV (for example, copied from a spreadsheet), or a Markdown table.",
    keywords: "table matrix grid csv tsv spreadsheet markdown comparison",
    example: "Option,Latency,Cost,Ops effort\nDynamoDB,Single-digit ms,Pay per request,Low\nAurora,Low ms,Instance hours,Medium\nSelf-managed Postgres,Low ms,Instances + staff,High",
    run: (source) => tableDiagram(source),
  },
  {
    id: "mindmap", label: "Mind map", description: "An indented outline. The first line is the center.",
    keywords: "mind map outline brainstorm tree ideas",
    example: "Launch plan\n  Product\n    Pricing page\n    Onboarding\n  Engineering\n    Load testing\n    Runbooks\n  Marketing\n    Blog post\n    Webinar\n  Support\n    FAQ",
    run: (source, options) => mindMap(source, options.mindMapLayout),
  },
  {
    id: "timeline", label: "Timeline", description: "“lane Name” starts a lane; “2026-01 - 2026-03: Item” is a bar; a single day or “Q3 2026” is a milestone or period.",
    keywords: "timeline roadmap gantt schedule plan milestones quarters",
    example: "lane Platform\n2026-01 - 2026-03: Kubernetes migration\n2026-04-15: Cutover\nlane Product\n2026-02 - 2026-04: Self-serve onboarding\nQ2 2026: Usage-based billing\n2026-06-01: GA launch",
    run: (source) => timelineDiagram(source),
  },
];

export const GENERATORS_BY_ID = new Map(GENERATORS.map((generator) => [generator.id, generator]));
