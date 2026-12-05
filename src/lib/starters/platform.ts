// Kubernetes and platform templates: cluster anatomy, GitOps delivery, service mesh, and an
// observability stack. Icons come from the Kubernetes and tech logo packs and are embedded on insert.

import { FILL, iconBox, MUTED, rect, text } from "@/lib/shapes/kit";
import { Sketch } from "@/lib/shapes/sketch";
import type { DiagramStarter } from "@/lib/diagramStarters";

/** A Kubernetes icon by file name, e.g. k8s("pod"). */
const k8s = (file: string) => ({ src: `/icon-packs/kubernetes/${file}.svg`, tag: { packIcon: `k8s:${file}` } });
/** A tech logo by id, e.g. tech("argo"). */
const tech = (id: string) => ({ src: `/icon-packs/tech/${id}.svg`, tag: { packIcon: `tech:${id}` } });

const icon = (s: Sketch, id: string, x: number, y: number, name: string, ref: { src: string; tag: Record<string, unknown> }) => {
  const [box, image] = iconBox(x, y, name, ref.src, ref.tag);
  return s.node(id, box, image);
};
const zone = (x: number, y: number, w: number, h: number, name: string, color = "#326ce5", dashed = true) => [
  rect(x, y, w, h, { stroke: color, dashed, width: 2, round: true }),
  text(x + 14, y + 10, name, { size: 15, stroke: color }),
];

function clusterAnatomy() {
  const s = new Sketch();
  s.add(...zone(0, 0, 1180, 640, "Kubernetes cluster", "#326ce5", false));
  s.add(...zone(30, 50, 1120, 170, "Control plane"));
  icon(s, "etcd", 60, 90, "etcd", k8s("infrastructure-etcd"));
  icon(s, "api", 300, 90, "API server", k8s("control-api"));
  icon(s, "sched", 540, 90, "Scheduler", k8s("control-sched"));
  icon(s, "cm", 780, 90, "Controller manager", k8s("control-c-m"));
  icon(s, "ccm", 1010, 90, "Cloud controller", k8s("control-c-c-m"));
  for (const [index, x] of [[1, 30], [2, 600]] as const) {
    s.add(...zone(x, 260, 550, 350, `Worker node ${index}`, "#2f9e44"));
    icon(s, `kubelet${index}`, x + 30, 300, "kubelet", k8s("control-kubelet"));
    icon(s, `proxy${index}`, x + 30, 460, "kube-proxy", k8s("control-k-proxy"));
    icon(s, `podA${index}`, x + 230, 300, "Pod", k8s("pod"));
    icon(s, `podB${index}`, x + 390, 300, "Pod", k8s("pod"));
    icon(s, `pv${index}`, x + 310, 460, "Volume", k8s("pv"));
    s.link(`kubelet${index}`, `podA${index}`, { dashed: true });
  }
  s.link("api", "etcd", { start: "arrow" }).link("sched", "api", { start: "arrow" }).link("api", "kubelet1", { side: "v" }).link("api", "kubelet2", { side: "v" });
  s.add(text(0, 660, "kubectl and controllers talk only to the API server; etcd holds cluster state.", { size: 14, stroke: MUTED }));
  return s.items;
}

function gitops() {
  const s = new Sketch();
  icon(s, "dev", 0, 150, "Developer", { src: "/icon-packs/generic/user.svg", tag: { packIcon: "generic:user" } });
  icon(s, "repo", 190, 150, "App repo", tech("github"));
  icon(s, "ci", 380, 150, "CI build", tech("githubactions"));
  icon(s, "registry", 570, 40, "Image registry", tech("harbor"));
  icon(s, "config", 570, 260, "Config repo (Helm)", tech("helm"));
  icon(s, "argo", 780, 260, "Argo CD", tech("argo"));
  s.add(...zone(960, 0, 400, 470, "Cluster"));
  icon(s, "deploy", 990, 60, "Deployment", k8s("deploy"));
  icon(s, "svc", 1200, 60, "Service", k8s("svc"));
  icon(s, "ing", 1200, 220, "Ingress", k8s("ing"));
  icon(s, "pods", 990, 220, "Pods", k8s("pod"));
  icon(s, "secret", 990, 360, "Sealed secret", k8s("secret"));
  s.link("dev", "repo", { label: "push" }).link("repo", "ci").link("ci", "registry", { label: "image" }).link("ci", "config", { label: "bump tag" })
    .link("argo", "config", { label: "watch", dashed: true }).link("argo", "deploy", { label: "sync" }).link("deploy", "pods", { side: "v" })
    .link("svc", "pods").link("ing", "svc", { side: "v" }).link("pods", "registry", { label: "pull", dashed: true });
  return s.items;
}

function serviceMesh() {
  const s = new Sketch();
  s.add(...zone(0, 0, 1160, 560, "Mesh (namespace: shop)"));
  icon(s, "gw", 30, 220, "Ingress gateway", tech("envoy"));
  const services: [string, string, number, number][] = [["web", "web", 280, 80], ["cart", "cart", 280, 360], ["orders", "orders", 620, 80], ["payments", "payments", 620, 360]];
  for (const [id, name, x, y] of services) {
    s.add(rect(x - 10, y - 10, 270, 130, { fill: FILL.grey, stroke: "#ced4da", width: 1, round: true }));
    icon(s, id, x, y, name, k8s("pod"));
    icon(s, `${id}-proxy`, x + 130, y, "Envoy sidecar", tech("envoy"));
  }
  s.add(rect(930, 190, 210, 170, { fill: FILL.violet, stroke: "#7048e8", width: 1, round: true }));
  icon(s, "istiod", 975, 200, "istiod", tech("istio"));
  s.add(text(944, 316, "config, certs, discovery", { size: 13, stroke: MUTED }));
  s.link("gw", "web-proxy", { label: "mTLS" }).link("web-proxy", "orders", { label: "mTLS", dashed: true }).link("web-proxy", "cart", { dashed: true, side: "v" })
    .link("orders-proxy", "payments", { dashed: true, side: "v" });
  s.add(text(0, 580, "Every call goes proxy to proxy with mutual TLS; istiod pushes routing rules and certificates to each sidecar.", { size: 14, stroke: MUTED }));
  return s.items;
}

function observability() {
  const s = new Sketch();
  s.add(...zone(0, 40, 220, 420, "Workloads", "#2f9e44"));
  icon(s, "app1", 50, 80, "Service A", k8s("pod"));
  icon(s, "app2", 50, 300, "Service B", k8s("pod"));
  icon(s, "otel", 330, 190, "OTel Collector", tech("opentelemetry"));
  icon(s, "prom", 600, 30, "Prometheus", tech("prometheus"));
  icon(s, "loki", 600, 190, "Loki", tech("grafanaloki"));
  icon(s, "jaeger", 600, 350, "Jaeger", tech("jaeger"));
  icon(s, "grafana", 880, 190, "Grafana", tech("grafana"));
  icon(s, "alert", 880, 30, "Alerting", { src: "/icon-packs/generic/bell.svg", tag: { packIcon: "generic:bell" } });
  s.link("app1", "otel", { label: "OTLP" }).link("app2", "otel", { label: "OTLP" })
    .link("otel", "prom", { label: "metrics" }).link("otel", "loki", { label: "logs" }).link("otel", "jaeger", { label: "traces" })
    .link("prom", "grafana").link("loki", "grafana").link("jaeger", "grafana").link("prom", "alert", { label: "rules" });
  s.add(text(0, 490, "Instrument once with OpenTelemetry; the collector fans out to each backend; Grafana correlates them.", { size: 14, stroke: MUTED }));
  return s.items;
}

export const PLATFORM_STARTERS: DiagramStarter[] = [
  { id: "pf-cluster", name: "Kubernetes cluster anatomy", kind: "Platform", keywords: "kubernetes k8s cluster control plane node kubelet etcd scheduler", description: "Control plane components, worker nodes, kubelets, and pods.", build: clusterAnatomy },
  { id: "pf-gitops", name: "GitOps delivery", kind: "Platform", keywords: "gitops argo cd ci cd helm registry deploy kubernetes", description: "Push, build, and bump the config repo; Argo CD syncs the cluster.", build: gitops },
  { id: "pf-mesh", name: "Service mesh", kind: "Platform", keywords: "service mesh istio envoy sidecar mtls kubernetes", description: "Services with Envoy sidecars, an ingress gateway, and the Istio control plane.", build: serviceMesh },
  { id: "pf-observability", name: "Observability stack", kind: "Platform", keywords: "observability opentelemetry prometheus grafana loki jaeger tracing logs metrics", description: "OpenTelemetry into Prometheus, Loki, and Jaeger, viewed in Grafana.", build: observability },
];
