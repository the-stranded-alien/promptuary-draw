// Security templates (threat model with trust boundaries, zero trust, incident response) and
// system design interview classics.

import { FILL } from "@/lib/shapes/kit";
import type { DiagramStarter } from "@/lib/diagramStarters";
import { build, card, gen, tech } from "./dsl";

const threat = () => card(FILL.red, "box", 160, 64);

const threatModel = () => build({
  nodes: [
    ["user", 0, 1, "Customer (external)", gen("user")], ["waf", 1, 1, "WAF", gen("shield")], ["web", 2, 1, "Web app", card(FILL.blue, "ellipse", 130, 90)],
    ["api", 3, 1, "Orders API", card(FILL.blue, "ellipse", 130, 90)], ["db", 4, 0, "Orders DB", tech("postgresql")], ["queue", 4, 2, "Job queue", tech("rabbitmq")],
    ["t1", 1, 3, "S: stolen session cookie", threat()], ["t2", 3, 3, "T: tampered order total", threat()], ["t3", 5, 0, "I: data exposure in backups", threat()],
    ["m1", 2, 3, "Mitigation: short-lived tokens, MFA", card(FILL.green, "box", 160, 64)], ["m2", 4, 3, "Mitigation: recompute totals server-side", card(FILL.green, "box", 160, 64)],
  ],
  links: [["user", "waf", "HTTPS"], ["waf", "web"], ["web", "api", "JWT"], ["api", "db", "SQL"], ["api", "queue", "", "a"], ["t1", "web", "", "d-"], ["t2", "api", "", "d-"], ["t3", "db", "", "d-"], ["m1", "t1", "", "d"], ["m2", "t2", "", "d"]],
  zones: [[1, 0, 2, 3, "Trust boundary: DMZ", "#e03131"], [3, 0, 2, 3, "Trust boundary: internal network", "#e03131"]],
  hint: "walk each flow that crosses a boundary through STRIDE and give every threat an owner.",
});

const zeroTrust = () => build({
  nodes: [
    ["user", 0, 0, "Employee", gen("user")], ["device", 0, 2, "Managed laptop", gen("laptop")], ["idp", 1, 0, "Identity provider (SSO, MFA)", tech("okta")],
    ["posture", 1, 2, "Device posture", gen("scan-eye")], ["policy", 2, 1, "Policy engine", tech("opa")], ["proxy", 3, 1, "Access proxy", tech("teleport")],
    ["app", 4, 0, "Internal apps", gen("monitor")], ["ssh", 4, 1, "Servers (SSH)", gen("server")], ["db", 4, 2, "Databases", tech("postgresql")], ["siem", 3, 3, "SIEM", tech("splunk")],
  ],
  links: [["user", "idp", "sign in"], ["device", "posture"], ["idp", "policy", "identity"], ["posture", "policy", "posture"], ["policy", "proxy", "allow or deny"],
    ["proxy", "app"], ["proxy", "ssh"], ["proxy", "db"], ["proxy", "siem", "audit log", "av"]],
  zones: [[4, 0, 1, 3, "Private resources (no public IPs)", "#2f9e44"]],
  hint: "list the signals your policy checks and what happens when a device falls out of compliance.",
});

const incident = () => build({
  nodes: [
    ["alert", 0, 1, "Alert fires", tech("pagerduty")], ["triage", 1, 1, "Triage: severity?", card(FILL.yellow, "diamond", 140, 110)],
    ["ic", 2, 0, "Name an incident commander", card(FILL.red)], ["room", 3, 0, "Open war room", tech("slack")], ["status", 4, 0, "Update status page", tech("statuspage")],
    ["ticket", 2, 2, "Ticket for the owning team", tech("jira")], ["mitigate", 5, 1, "Mitigate (roll back, fail over)", card(FILL.amber)],
    ["resolve", 6, 1, "Resolve and monitor", card(FILL.green)], ["review", 7, 1, "Blameless postmortem", gen("clipboard-list")],
  ],
  links: [["alert", "triage"], ["triage", "ic", "SEV-1 or 2"], ["triage", "ticket", "SEV-3", "v"], ["ic", "room"], ["room", "status"], ["status", "mitigate"], ["ticket", "mitigate", "", "d"], ["mitigate", "resolve"], ["resolve", "review"]],
  stages: [[0, 0, 2, 3, "Detect"], [2, 0, 4, 3, "Respond"], [6, 0, 2, 3, "Recover and learn"]],
  hint: "add your on-call rota, severity definitions, and the people to notify.",
});

const urlShortener = () => build({
  nodes: [
    ["client", 0, 1, "Client", gen("monitor-smartphone")], ["lb", 1, 1, "Load balancer", tech("nginx")], ["write", 2, 0, "Shorten API", card(FILL.blue)], ["read", 2, 2, "Redirect API", card(FILL.blue)],
    ["ids", 3, 0, "ID generator (base62)", card(FILL.violet)], ["cache", 3, 2, "Cache (hot links)", tech("redis")], ["db", 4, 1, "Links store", tech("apachecassandra")],
    ["events", 4, 2, "Click events", tech("apachekafka")], ["analytics", 5, 2, "Analytics", tech("clickhouse")],
  ],
  links: [["client", "lb"], ["lb", "write", "POST /shorten"], ["lb", "read", "GET /{code}"], ["write", "ids"], ["ids", "db", "save"], ["read", "cache"], ["cache", "db", "miss"], ["read", "events", "", "a"], ["events", "analytics", "", "a"]],
  hint: "estimate QPS and storage first: reads outnumber writes about 100 to 1.",
});

const chat = () => build({
  nodes: [
    ["a", 0, 0, "Alice", gen("smartphone")], ["b", 0, 2, "Bob", gen("laptop")], ["ws", 1, 1, "WebSocket gateway", tech("websocket")], ["chat", 2, 1, "Chat service", card(FILL.blue)],
    ["presence", 2, 0, "Presence", tech("redis")], ["queue", 3, 1, "Fan-out queue", tech("apachekafka")], ["store", 3, 2, "Message store", tech("apachecassandra")],
    ["push", 4, 0, "Push notifications", gen("bell")], ["media", 4, 2, "Media storage", tech("minio")],
  ],
  links: [["a", "ws", "", "2"], ["b", "ws", "", "2"], ["ws", "chat"], ["chat", "presence", "online?", "v"], ["chat", "queue", "", "a"], ["chat", "store", "", "v"], ["queue", "push", "offline users", "a"], ["store", "media", "attachments", "d"]],
  hint: "decide delivery guarantees, message ordering per conversation, and group size limits.",
});

const newsFeed = () => build({
  nodes: [
    ["author", 0, 0, "Author", gen("user")], ["reader", 0, 2, "Reader", gen("user")], ["post", 1, 0, "Post service", card(FILL.blue)], ["posts", 2, 0, "Posts DB", tech("postgresql")],
    ["fanout", 2, 1, "Fan-out workers", card(FILL.violet)], ["graph", 3, 1, "Social graph", gen("chart-network")], ["feeds", 3, 2, "Feed cache", tech("redis")],
    ["feed", 1, 2, "Feed service", card(FILL.blue)], ["rank", 2, 3, "Ranking", gen("brain")], ["cdn", 4, 0, "Media CDN", tech("cloudflare")],
  ],
  links: [["author", "post"], ["post", "posts"], ["post", "fanout", "", "a"], ["fanout", "graph", "followers"], ["fanout", "feeds", "push to feeds"], ["reader", "feed"], ["feed", "feeds"], ["feed", "rank", "", "v"], ["posts", "cdn", "media", "d"]],
  hint: "choose push, pull, or hybrid fan-out; celebrities with millions of followers change the answer.",
});

const rateLimiter = () => build({
  nodes: [
    ["client", 0, 1, "Clients", gen("users")], ["gw", 1, 1, "Gateway with limiter", tech("kong")], ["redis", 2, 0, "Token buckets", tech("redis")],
    ["rules", 1, 0, "Rules (per key, per route)", gen("file-text")], ["api", 3, 1, "Backend services", card(FILL.blue)], ["reject", 2, 2, "429 Too Many Requests", card(FILL.red)],
    ["metrics", 3, 0, "Metrics", tech("prometheus")],
  ],
  links: [["client", "gw"], ["rules", "gw", "", "dv"], ["gw", "redis", "take token"], ["gw", "api", "allowed"], ["gw", "reject", "over limit"], ["redis", "metrics", "", "d"]],
  hint: "pick the algorithm (token bucket, sliding window) and what happens when Redis is down.",
});

const video = () => build({
  nodes: [
    ["creator", 0, 0, "Creator", gen("video")], ["upload", 1, 0, "Upload service", card(FILL.blue)], ["raw", 2, 0, "Raw videos", tech("minio")], ["queue", 3, 0, "Transcode jobs", tech("rabbitmq")],
    ["transcode", 4, 0, "Transcoders", tech("ffmpeg")], ["encoded", 4, 1, "Encoded renditions", tech("minio")], ["cdn", 3, 2, "CDN", tech("cloudflare")],
    ["meta", 2, 1, "Metadata DB", tech("postgresql")], ["viewer", 1, 2, "Viewer", gen("monitor-play")], ["api", 2, 2, "Playback API", card(FILL.blue)],
  ],
  links: [["creator", "upload"], ["upload", "raw"], ["upload", "meta", "", "v"], ["raw", "queue", "", "a"], ["queue", "transcode", "", "a"], ["transcode", "encoded", "HLS, DASH", "v"], ["encoded", "cdn"], ["viewer", "api"], ["api", "meta", "", "v"], ["api", "cdn", "signed URLs", "d"]],
  hint: "estimate upload hours per day and storage per rendition; the CDN serves almost all traffic.",
});

export const SECURITY_STARTERS: DiagramStarter[] = [
  { id: "sec-threat-model", name: "Threat model with trust boundaries", kind: "Security", keywords: "threat model stride trust boundary data flow dfd mitigation", description: "A data-flow diagram with trust boundaries, threats, and mitigations.", build: threatModel },
  { id: "sec-zero-trust", name: "Zero-trust access", kind: "Security", keywords: "zero trust beyondcorp sso mfa device posture policy access proxy", description: "Identity and device posture feed a policy engine in front of every app.", build: zeroTrust },
  { id: "sec-incident", name: "Incident response runbook", kind: "Security", keywords: "incident response runbook on call sev triage war room status page", description: "Detect, respond, and recover, with severity-based paths.", build: incident },
];

export const INTERVIEW_STARTERS: DiagramStarter[] = [
  { id: "iv-url-shortener", name: "URL shortener", kind: "Interview", keywords: "system design interview url shortener tinyurl bitly base62", description: "Write and redirect paths, ID generation, caching, and click analytics.", build: urlShortener },
  { id: "iv-chat", name: "Chat app", kind: "Interview", keywords: "system design interview chat messaging whatsapp websocket presence", description: "WebSockets, presence, fan-out, message storage, and push.", build: chat },
  { id: "iv-news-feed", name: "News feed", kind: "Interview", keywords: "system design interview news feed timeline fan out ranking", description: "Posting, fan-out to feed caches, and ranked reads.", build: newsFeed },
  { id: "iv-rate-limiter", name: "Rate limiter", kind: "Interview", keywords: "system design interview rate limiter token bucket throttling 429", description: "A gateway limiter with shared token buckets and rules.", build: rateLimiter },
  { id: "iv-video", name: "Video streaming", kind: "Interview", keywords: "system design interview video streaming youtube transcoding cdn hls", description: "Upload, transcoding, renditions, and CDN playback.", build: video },
];
