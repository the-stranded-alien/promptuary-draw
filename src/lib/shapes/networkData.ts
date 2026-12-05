import { arrow, cloudPoints, cylinder, ellipse, FILL, labelBox, path, polygon, rect, shape } from "./kit";

const N = "Network" as const;
const D = "Data" as const;
const below = (width: number, y: number, value: string) => labelBox(-10, y + 4, width + 20, 28, value, { fontSize: 15 });

export const NETWORK = [
  shape({ id: "net-router", name: "Router", section: N, keywords: "router gateway routing layer 3", width: 110, height: 136,
    build: () => [ellipse(5, 0, 100, 100, { fill: FILL.blue }), arrow(55, 50, 55, 14), arrow(55, 50, 55, 86), arrow(55, 50, 91, 50), arrow(55, 50, 19, 50), below(110, 102, "Router")] }),
  shape({ id: "net-switch", name: "Switch", section: N, keywords: "switch layer 2 lan ethernet", width: 150, height: 96,
    build: () => [rect(0, 0, 150, 60, { fill: FILL.blue }), arrow(20, 20, 130, 20), arrow(130, 40, 20, 40), below(150, 62, "Switch")] }),
  shape({ id: "net-firewall", name: "Network firewall", section: N, keywords: "firewall ngfw security perimeter", width: 110, height: 136,
    build: () => [rect(5, 0, 100, 100, { fill: FILL.red, round: true }), polygon([[55, 18], [80, 30], [76, 66], [55, 82], [34, 66], [30, 30]], { fill: FILL.white }), below(110, 102, "Firewall")] }),
  shape({ id: "net-vpn", name: "VPN gateway", section: N, keywords: "vpn ipsec tunnel gateway lock", width: 120, height: 132,
    build: () => [rect(10, 36, 100, 64, { fill: FILL.violet, round: true }), path([[36, 36], [36, 20], [44, 8], [76, 8], [84, 20], [84, 36]]), ellipse(52, 56, 16, 16, { fill: "#1e1e1e" }), below(120, 100, "VPN gateway")] }),
  shape({ id: "net-datacenter", name: "On-premises datacenter", section: N, keywords: "datacenter on-prem dc building colo", width: 130, height: 136,
    build: () => [rect(0, 10, 130, 92, { fill: FILL.grey }), polygon([[0, 10], [65, 0], [130, 10]], { fill: FILL.grey }),
      ...[[14, 26], [52, 26], [90, 26], [14, 60], [52, 60], [90, 60]].map(([x, y]) => rect(x, y, 26, 22, { fill: FILL.white, width: 1 })), below(130, 104, "Datacenter")] }),
  shape({ id: "net-office", name: "Office / branch", section: N, keywords: "office branch site building house remote", width: 120, height: 132,
    build: () => [polygon([[0, 44], [60, 0], [120, 44]], { fill: FILL.amber }), rect(12, 44, 96, 56, { fill: FILL.white }), rect(48, 66, 24, 34, { fill: FILL.amber, width: 1 }), below(120, 100, "Office")] }),
  shape({ id: "net-internet", name: "Internet", section: N, keywords: "internet web public world wan", width: 180, height: 110,
    build: () => [polygon(cloudPoints(0, 0, 180, 110), { fill: FILL.teal }), labelBox(30, 25, 120, 60, "Internet")] }),
  shape({ id: "net-cloud", name: "Cloud", section: N, keywords: "cloud provider generic hosted", width: 180, height: 110,
    build: () => [polygon(cloudPoints(0, 0, 180, 110), { fill: FILL.blue }), labelBox(30, 25, 120, 60, "Cloud")] }),
];

export const DATA = [
  shape({ id: "data-table", name: "Table", section: D, keywords: "table rows columns grid entity", width: 200, height: 128,
    build: () => [rect(0, 0, 200, 32, { fill: FILL.indigo, label: "table_name", fontSize: 15 }), rect(0, 32, 200, 96, { fill: FILL.white, label: "id\nname\ncreated_at", fontSize: 14, align: "left", valign: "top" })] }),
  shape({ id: "data-columnar", name: "Column store", section: D, keywords: "columnar parquet analytics olap bars", width: 120, height: 124,
    build: () => [rect(0, 0, 120, 90, { fill: FILL.white }), ...[12, 40, 68, 96].map((x, i) => rect(x, 90 - [40, 70, 55, 80][i] - 6, 16, [40, 70, 55, 80][i], { fill: FILL.violet, width: 1 })), below(120, 92, "Column store")] }),
  shape({ id: "data-stream", name: "Stream", section: D, keywords: "stream kinesis kafka events flow real-time", width: 200, height: 60,
    build: () => [polygon([[0, 0], [176, 0], [200, 30], [176, 60], [0, 60], [24, 30]], { fill: FILL.teal }), labelBox(24, 0, 152, 60, "Event stream")] }),
  shape({ id: "data-stage", name: "Pipeline stage", section: D, keywords: "etl transform step pipeline chevron", width: 170, height: 70,
    build: () => [polygon([[0, 0], [140, 0], [170, 35], [140, 70], [0, 70], [30, 35]], { fill: FILL.amber }), labelBox(30, 0, 110, 70, "Transform")] }),
  shape({ id: "data-warehouse", name: "Data warehouse", section: D, keywords: "warehouse bigquery redshift snowflake analytics", width: 150, height: 134,
    build: () => [...cylinder(0, 0, 150, 100, { fill: FILL.violet }), path([[0, 40], [150, 40]], { width: 1 }), path([[0, 64], [150, 64]], { width: 1 }), below(150, 102, "Warehouse")] }),
  shape({ id: "data-lake", name: "Data lake", section: D, keywords: "lake raw storage lakehouse", width: 170, height: 110,
    build: () => [ellipse(0, 20, 170, 70, { fill: FILL.blue }), path([[30, 56], [50, 48], [70, 56], [90, 48], [110, 56], [130, 48]], { width: 1.5 }), labelBox(0, 86, 170, 24, "Data lake", { fontSize: 15 })] }),
  shape({ id: "data-model", name: "ML model", section: D, keywords: "machine learning model ai neural network inference", width: 150, height: 120,
    build: () => {
      const nodes = [[20, 20], [20, 60], [75, 10], [75, 40], [75, 70], [130, 40]];
      const links: [number, number][] = [[0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 5], [3, 5], [4, 5]];
      return [rect(0, 0, 150, 90, { fill: FILL.pink, round: true }),
        ...links.map(([a, b]) => path([[nodes[a][0], nodes[a][1] + 6], [nodes[b][0], nodes[b][1] + 6]], { width: 1 })),
        ...nodes.map(([x, y]) => ellipse(x - 6, y, 12, 12, { fill: FILL.white, width: 1.5 })), labelBox(0, 92, 150, 26, "Model", { fontSize: 15 })];
    } }),
];
