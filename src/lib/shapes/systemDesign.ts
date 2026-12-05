import { arc, arrow, cylinder, ellipse, FILL, labelBox, path, polygon, rect, shape, text } from "./kit";

const S = "System design" as const;
const below = (width: number, y: number, value: string) => labelBox(-10, y + 4, width + 20, 28, value, { fontSize: 15 });

export const SYSTEM_DESIGN = [
  shape({ id: "client", name: "Client", section: S, keywords: "desktop computer monitor user pc", width: 120, height: 124,
    build: () => [rect(0, 0, 120, 76, { fill: FILL.white, round: true }), rect(8, 8, 104, 56, { fill: FILL.blue, width: 1 }), path([[60, 76], [60, 88]]), path([[36, 90], [84, 90]]), below(120, 92, "Client")] }),
  shape({ id: "browser", name: "Web browser", section: S, keywords: "web app frontend spa site window", width: 160, height: 110,
    build: () => [rect(0, 0, 160, 110, { fill: FILL.white, round: true }), path([[0, 22], [160, 22]]), ellipse(10, 7, 8, 8, { fill: "#fa5252", width: 1 }), ellipse(22, 7, 8, 8, { fill: "#fab005", width: 1 }), ellipse(34, 7, 8, 8, { fill: "#40c057", width: 1 }), labelBox(0, 22, 160, 88, "Web app")] }),
  shape({ id: "mobile", name: "Mobile app", section: S, keywords: "phone ios android device", width: 64, height: 140,
    build: () => [rect(0, 0, 64, 108, { fill: FILL.white, round: true }), rect(6, 12, 52, 80, { fill: FILL.blue, width: 1 }), path([[26, 100], [38, 100]]), below(64, 108, "Mobile")] }),
  shape({ id: "server", name: "Server", section: S, keywords: "host vm machine compute backend rack", width: 120, height: 124,
    build: () => [rect(0, 0, 120, 90, { fill: FILL.grey, round: true }), path([[0, 30], [120, 30]]), path([[0, 60], [120, 60]]),
      ellipse(10, 11, 8, 8, { fill: "#40c057", width: 1 }), ellipse(10, 41, 8, 8, { fill: "#40c057", width: 1 }), ellipse(10, 71, 8, 8, { fill: "#40c057", width: 1 }), below(120, 92, "Server")] }),
  shape({ id: "load-balancer", name: "Load balancer", section: S, keywords: "lb alb nlb proxy distribute traffic", width: 110, height: 140,
    build: () => [ellipse(5, 0, 100, 100, { fill: FILL.violet }), arrow(30, 50, 82, 22), arrow(30, 50, 86, 50), arrow(30, 50, 82, 78), below(110, 104, "Load balancer")] }),
  shape({ id: "api-gateway", name: "API gateway", section: S, keywords: "gateway api edge routing ingress", width: 170, height: 80,
    build: () => [polygon([[24, 0], [146, 0], [170, 40], [146, 80], [24, 80], [0, 40]], { fill: FILL.violet }), labelBox(24, 0, 122, 80, "API gateway")] }),
  shape({ id: "queue", name: "Queue", section: S, keywords: "message queue sqs rabbitmq buffer fifo", width: 170, height: 56,
    build: () => [rect(0, 0, 170, 56, { fill: FILL.amber, round: true }), ...[110, 128, 146].map((x) => path([[x, 10], [x, 46]])), labelBox(0, 0, 104, 56, "Queue")] }),
  shape({ id: "topic", name: "Topic / pub-sub", section: S, keywords: "pubsub sns kafka event bus fan out broadcast", width: 210, height: 92,
    build: () => [rect(0, 18, 130, 56, { fill: FILL.amber, round: true, label: "Topic" }), arrow(132, 46, 204, 10), arrow(132, 46, 204, 46), arrow(132, 46, 204, 82)] }),
  shape({ id: "cache", name: "Cache", section: S, keywords: "redis memcached in-memory elasticache", width: 120, height: 124,
    build: () => [...cylinder(0, 0, 120, 90, { fill: FILL.red }), text(48, 30, "⚡", { size: 24 }), below(120, 92, "Cache")] }),
  shape({ id: "database", name: "Database", section: S, keywords: "db sql postgres mysql rds storage", width: 120, height: 124,
    build: () => [...cylinder(0, 0, 120, 90, { fill: FILL.blue }), below(120, 92, "Database")] }),
  shape({ id: "object-store", name: "Object storage", section: S, keywords: "bucket blob s3 gcs files", width: 120, height: 124,
    build: () => [polygon([[0, 10], [120, 10], [106, 88], [14, 88]], { fill: FILL.green }), ellipse(0, 0, 120, 20, { fill: FILL.green }), below(120, 92, "Object storage")] }),
  shape({ id: "cdn", name: "CDN", section: S, keywords: "edge cache content delivery cloudfront globe", width: 110, height: 136,
    build: () => [ellipse(5, 0, 100, 100, { fill: FILL.teal }), ellipse(30, 0, 50, 100), path([[5, 50], [105, 50]]), path([[14, 25], [96, 25]]), path([[14, 75], [96, 75]]), below(110, 102, "CDN")] }),
  shape({ id: "dns", name: "DNS", section: S, keywords: "domain name resolver route53 records", width: 120, height: 80,
    build: () => [rect(0, 0, 120, 80, { fill: FILL.indigo, round: true, label: "DNS" }), path([[10, 62], [110, 62]], { dashed: true, width: 1 })] }),
  shape({ id: "firewall", name: "Firewall", section: S, keywords: "waf security wall filter block", width: 120, height: 124,
    build: () => [rect(0, 0, 120, 90, { fill: FILL.red }), ...[22, 45, 68].map((y) => path([[0, y], [120, y]], { width: 1 })),
      ...[[40, 0, 22], [80, 0, 22], [20, 22, 45], [60, 22, 45], [100, 22, 45], [40, 45, 68], [80, 45, 68], [20, 68, 90], [60, 68, 90], [100, 68, 90]].map(([x, a, b]) => path([[x, a], [x, b]], { width: 1 })), below(120, 92, "Firewall")] }),
  shape({ id: "worker", name: "Worker", section: S, keywords: "job processor consumer background task gear", width: 110, height: 132,
    build: () => {
      const teeth: [number, number][] = [];
      for (let i = 0; i < 16; i += 1) {
        const r = i % 2 ? 50 : 40;
        const t = (i / 16) * Math.PI * 2;
        teeth.push([Math.round(55 + r * Math.cos(t)), Math.round(50 + r * Math.sin(t))]);
      }
      return [polygon(teeth, { fill: FILL.grey }), ellipse(37, 32, 36, 36, { fill: FILL.white }), below(110, 100, "Worker")];
    } }),
  shape({ id: "scheduler", name: "Scheduled job", section: S, keywords: "cron timer schedule clock periodic", width: 110, height: 136,
    build: () => [ellipse(5, 0, 100, 100, { fill: FILL.white }), path([[55, 50], [55, 20]]), path([[55, 50], [78, 62]]), below(110, 102, "Cron job")] }),
  shape({ id: "external", name: "External system", section: S, keywords: "third party saas partner dependency outside", width: 170, height: 80,
    build: () => [rect(0, 0, 170, 80, { dashed: true, fill: FILL.grey, round: true, label: "External system" })] }),
  shape({ id: "user", name: "User", section: S, keywords: "person actor human customer", width: 90, height: 124,
    build: () => [ellipse(27, 0, 36, 36, { fill: FILL.white }), polygon([...arc(45, 86, 45, 46, Math.PI, 2 * Math.PI, 14)], { fill: FILL.blue }), below(90, 90, "User")] }),
];

