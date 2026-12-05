// Software design templates: microservices map, API design, OAuth and OIDC, CI/CD, release train,
// branching strategy, and bounded contexts.

import { FILL } from "@/lib/shapes/kit";
import { sequenceDiagram } from "@/lib/generators/sequence";
import { timelineDiagram } from "@/lib/generators/timeline";
import type { DiagramStarter } from "@/lib/diagramStarters";
import { build, card, gen, tech, withHint } from "./dsl";

const microservices = () => build({
  nodes: [
    ["web", 0, 0, "Web app", tech("react")], ["mobile", 0, 2, "Mobile app", gen("smartphone")], ["gw", 1, 1, "API gateway", tech("kong")],
    ["users", 2, 0, "Users", card(FILL.blue)], ["catalog", 2, 1, "Catalog", card(FILL.blue)], ["orders", 2, 2, "Orders", card(FILL.blue)],
    ["bus", 3, 1, "Event bus", tech("apachekafka")], ["search", 4, 0, "Search index", tech("elasticsearch")], ["notify", 4, 1, "Notifications", card(FILL.green)],
    ["payments", 4, 2, "Payments", card(FILL.green)], ["stripe", 5, 2, "Stripe", tech("stripe")],
  ],
  links: [["web", "gw"], ["mobile", "gw"], ["gw", "users"], ["gw", "catalog"], ["gw", "orders"], ["catalog", "bus", "", "a"], ["orders", "bus", "", "a"],
    ["bus", "search", "", "a"], ["bus", "notify", "", "a"], ["bus", "payments", "", "a"], ["payments", "stripe"]],
  zones: [[2, 0, 1, 3, "Core services", "#1971c2"], [4, 0, 1, 3, "Event consumers", "#2f9e44"]],
  hint: "one box per service with the team that owns it; dashed arrows are events.",
});

const apiDesign = () => withHint(sequenceDiagram([
  "participant Client", "participant Gateway", "participant Orders API", "participant Event bus", "participant Billing",
  "Client -> Gateway: POST /v1/orders (Idempotency-Key)", "Gateway -> Orders API: validate token, forward",
  "Orders API -> Event bus: publish OrderPlaced", "Orders API --> Client: 202 Accepted, Location: /v1/orders/42",
  "Event bus -> Billing: OrderPlaced", "Billing -> Event bus: publish PaymentTaken",
  "Client -> Gateway: GET /v1/orders/42", "Gateway --> Client: 200 { status: paid }",
  "note over Event bus: Events are versioned; consumers ignore unknown fields",
].join("\n")).items, "replace the endpoints and events with yours, and note the error responses.");

const oauth = () => withHint(sequenceDiagram([
  "participant User", "participant App", "participant Authorization server", "participant API",
  "User -> App: Sign in", "App -> Authorization server: /authorize (code_challenge, scope openid)",
  "Authorization server -> User: Log in and consent", "User -> Authorization server: Credentials, MFA",
  "Authorization server --> App: Redirect with code", "App -> Authorization server: /token (code, code_verifier)",
  "Authorization server --> App: ID token, access token, refresh token", "App -> API: GET /me (Bearer access token)",
  "API -> API: Verify signature, audience, expiry", "API --> App: 200 profile",
  "note over App: PKCE protects the code; keep tokens out of local storage",
].join("\n")).items, "name your identity provider, scopes, and token lifetimes.");

const cicd = () => build({
  nodes: [
    ["dev", 0, 0, "Developer", gen("user")], ["pr", 1, 0, "Pull request", tech("github")], ["build", 2, 0, "Build and unit tests", tech("githubactions")],
    ["quality", 3, 0, "Quality gate", tech("sonarqube")], ["scan", 3, 1, "Image scan", tech("trivy")], ["registry", 4, 0, "Registry", tech("harbor")],
    ["staging", 5, 0, "Staging", card(FILL.amber)], ["e2e", 5, 1, "E2E tests", gen("test-tubes")], ["approve", 6, 0, "Approval", gen("user-check")],
    ["prod", 7, 0, "Production (canary)", card(FILL.green)], ["monitor", 7, 1, "Monitoring", tech("grafana")],
  ],
  links: [["dev", "pr"], ["pr", "build"], ["build", "quality"], ["build", "scan"], ["quality", "registry"], ["registry", "staging", "deploy"], ["staging", "e2e", "", "v"], ["staging", "approve"], ["approve", "prod"], ["prod", "monitor", "", "v"]],
  stages: [[0, 0, 2, 2, "Commit"], [2, 0, 3, 2, "Build and verify"], [5, 0, 2, 2, "Staging"], [7, 0, 1, 2, "Production"]],
  hint: "add your real checks and the rollback trigger for the canary.",
});

const releaseTrain = () => withHint(timelineDiagram([
  "lane Train 27.1", "2027-01-04 - 2027-01-22: Build", "2027-01-25 - 2027-01-29: Stabilize", "2027-02-01: Release 27.1",
  "lane Train 27.2", "2027-02-01 - 2027-02-19: Build", "2027-02-22 - 2027-02-26: Stabilize", "2027-03-01: Release 27.2",
  "lane Train 27.3", "2027-03-01 - 2027-03-19: Build", "2027-03-22 - 2027-03-26: Stabilize", "2027-03-29: Release 27.3",
].join("\n")).items, "set your cadence; what misses the cut waits for the next train.");

const branching = () => build({
  nodes: [
    ["m1", 0, 0, "v1.0", card(FILL.blue, "ellipse", 64, 64)], ["m2", 3, 0, "merge", card(FILL.blue, "ellipse", 64, 64)], ["m3", 5, 0, "v1.1", card(FILL.blue, "ellipse", 64, 64)], ["m4", 7, 0, "v1.1.1", card(FILL.blue, "ellipse", 64, 64)],
    ["r1", 4, 2, "rc1", card(FILL.amber, "ellipse", 64, 64)], ["h1", 6, 2, "fix", card(FILL.red, "ellipse", 64, 64)],
    ["f1", 1, 4, "feat", card(FILL.green, "ellipse", 64, 64)], ["f2", 2, 4, "tests", card(FILL.green, "ellipse", 64, 64)],
  ],
  links: [["m1", "m2"], ["m2", "m3"], ["m3", "m4"], ["m1", "f1", "branch"], ["f1", "f2"], ["f2", "m2", "PR + review"], ["m2", "r1", "cut"], ["r1", "m3", "tag"], ["m3", "h1"], ["h1", "m4", "hotfix"]],
  zones: [[0, 0, 8, 1, "main", "#1971c2"], [0, 2, 8, 1, "release/* and hotfix/*", "#e8590c"], [0, 4, 8, 1, "feature/*", "#2f9e44"]],
  hint: "write down who may merge to main and how long branches may live.",
});

const contexts = () => build({
  nodes: [
    ["customer", 0, 0, "Customer", card(FILL.blue)], ["cart", 1, 0, "Cart", card(FILL.blue)], ["order", 1, 1, "Order (aggregate)", card(FILL.blue)],
    ["shipment", 3, 0, "Shipment", card(FILL.green)], ["warehouse", 4, 0, "Warehouse", card(FILL.green)], ["pick", 3, 1, "Pick list", card(FILL.green)],
    ["invoice", 0, 3, "Invoice", card(FILL.violet)], ["payment", 1, 3, "Payment", card(FILL.violet)],
    ["tax", 4, 3, "Tax service (external)", card(FILL.grey)], ["acl", 3, 3, "Anti-corruption layer", card(FILL.amber)],
  ],
  links: [["customer", "cart"], ["cart", "order", "checkout", "v"], ["order", "pick", "OrderPlaced", "a"], ["shipment", "warehouse"], ["pick", "shipment", "", "v"],
    ["order", "invoice", "OrderPlaced", "a"], ["invoice", "payment"], ["payment", "acl"], ["acl", "tax", "translate"]],
  zones: [[0, 0, 2, 2, "Sales context", "#1971c2"], [3, 0, 2, 2, "Fulfilment context", "#2f9e44"], [0, 3, 2, 1, "Billing context", "#7048e8"]],
  hint: "rename contexts to your domain and label each relationship (events, customer-supplier, ACL).",
});

export const SOFTWARE_STARTERS: DiagramStarter[] = [
  { id: "sw-microservices", name: "Microservices map", kind: "Software", keywords: "microservices map services gateway event bus ownership", description: "Clients, a gateway, core services, an event bus, and consumers.", build: microservices },
  { id: "sw-api", name: "API design (REST and events)", kind: "Software", keywords: "api design rest http events async idempotency sequence", description: "An async REST call with 202 Accepted, events, and polling.", build: apiDesign },
  { id: "sw-oauth", name: "OAuth 2.0 and OIDC sign-in", kind: "Software", keywords: "oauth oidc auth login pkce authorization code token sso", description: "The authorization code flow with PKCE, step by step.", build: oauth },
  { id: "sw-cicd", name: "CI/CD pipeline", kind: "Software", keywords: "ci cd pipeline build test deploy canary devops github actions", description: "Pull request to canary release, with quality gates and scans.", build: cicd },
  { id: "sw-release-train", name: "Release train", kind: "Software", keywords: "release train cadence schedule stabilize timeline", description: "Fixed-cadence trains with build and stabilize windows.", build: releaseTrain },
  { id: "sw-branching", name: "Branching strategy", kind: "Software", keywords: "git branching gitflow trunk feature release hotfix merge", description: "Main, release, hotfix, and feature branches with merges.", build: branching },
  { id: "sw-contexts", name: "Bounded contexts", kind: "Software", keywords: "ddd domain driven design bounded context aggregate context map", description: "Three bounded contexts, their aggregates, events, and an anti-corruption layer.", build: contexts },
];
