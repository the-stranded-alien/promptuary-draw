// Bundled shapes for the Library panel (sections and names: libraryCatalog.ts).
// Shapes use only standard canvas element types (rectangle, ellipse, diamond,
// line, arrow, text) so they render without any custom element API.

let _c = 0;
const uid   = () => `lib-${(++_c).toString(36).padStart(5, "0")}`;
const vseed = () => (_c * 1_234_567 + 98_765) % 2_147_483_647;
const UPDATED = 1_700_000_000_000;

type Opts = Record<string, unknown>;

function base(type: string, x: number, y: number, w: number, h: number, opts: Opts = {}) {
  return {
    id: uid(), type, x, y, width: w, height: h,
    angle: 0,
    strokeColor:     "#1e1e1e",
    backgroundColor: "transparent",
    fillStyle:       "hachure",
    strokeWidth:     1,
    strokeStyle:     "solid",
    roughness:       1,
    opacity:         100,
    seed: vseed(), version: 1, versionNonce: vseed(),
    isDeleted: false, groupIds: [], frameId: null,
    boundElements: null, updated: UPDATED, link: null, locked: false,
    ...opts,
  };
}

const R = (x: number, y: number, w: number, h: number, o: Opts = {}) => base("rectangle", x, y, w, h, o);
const E = (x: number, y: number, w: number, h: number, o: Opts = {}) => base("ellipse",   x, y, w, h, o);
const D = (x: number, y: number, w: number, h: number, o: Opts = {}) => base("diamond",   x, y, w, h, o);

function L(pts: [number, number][], o: Opts = {}) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return {
    ...base("line", x, y, Math.max(...xs)-x||1, Math.max(...ys)-y||1, o),
    points: pts.map(([px,py]): [number,number] => [px-x, py-y]),
    startArrowhead: null, endArrowhead: null,
    startBinding: null,   endBinding: null,
    lastCommittedPoint: null, elbowed: false,
  };
}

function A(pts: [number, number][], o: Opts = {}) {
  return { ...L(pts, o), type: "arrow", endArrowhead: "arrow" };
}

function T(txt: string, x: number, y: number, w: number, h: number, o: Opts = {}) {
  const { fontSize = 14, textAlign = "center", ...rest } = o;
  return {
    ...base("text", x, y, w, h, { fillStyle: "none", backgroundColor: "transparent", ...rest }),
    text: txt, originalText: txt,
    fontSize, fontFamily: 1, textAlign, verticalAlign: "middle",
    lineHeight: 1.25, containerId: null, autoResize: true,
  };
}

function item(id: string, els: ReturnType<typeof base>[]) {
  return { id, status: "published" as const, elements: els };
}

// ── Palette ──────────────────────────────────────────────────────────────────
const BLUE   = "#a5d8ff";
const GREEN  = "#b2f2bb";
const RED    = "#ffc9c9";
const YELLOW = "#ffec99";
const PURPLE = "#d0bfff";
const GRAY   = "#ced4da";
const ORANGE = "#ffd8a8";
const TEAL   = "#96f2d7";
const S = "solid" as const;

// ── SHAPES ───────────────────────────────────────────────────────────────────

const cloud = item("shape-cloud", [
  E( 30, 30, 100, 65, { backgroundColor: BLUE, fillStyle: S }),
  E(  0, 40,  75, 55, { backgroundColor: BLUE, fillStyle: S }),
  E(100, 40,  75, 55, { backgroundColor: BLUE, fillStyle: S }),
  E( 20, 10,  80, 65, { backgroundColor: BLUE, fillStyle: S }),
  E( 82, 10,  80, 65, { backgroundColor: BLUE, fillStyle: S }),
]);

const cylinder = item("shape-cylinder", [
  R(0, 25, 120, 90, { backgroundColor: BLUE, fillStyle: S }),
  E(0,  0, 120, 50, { backgroundColor: BLUE, fillStyle: S }),
  E(0, 90, 120, 50, { backgroundColor: "transparent", fillStyle: "none" }),
]);

const actor = item("shape-actor", [
  E( 18, 0, 28, 28, { backgroundColor: GRAY, fillStyle: S }),
  L([[32, 28], [32, 75]]),
  L([[ 6, 52], [58, 52]]),
  L([[32, 75], [ 8, 110]]),
  L([[32, 75], [56, 110]]),
]);

// Server rack — three shelves
const serverRack = item("shape-server", [
  R(0, 0, 140, 120, { backgroundColor: PURPLE, fillStyle: S }),
  L([[0, 40], [140, 40]]),
  L([[0, 80], [140, 80]]),
  R(8, 8, 10, 24, { backgroundColor: GREEN,  fillStyle: S }),
  R(8, 48, 10, 24, { backgroundColor: YELLOW, fillStyle: S }),
  R(8, 88, 10, 24, { backgroundColor: GREEN,  fillStyle: S }),
  T("Web Server", 0, 0, 140, 40, { fontSize: 12 }),
]);

// ── SYSTEM DESIGN ─────────────────────────────────────────────────────────────

const client = item("sysdesign-client", [
  R(10, 0, 100, 70, { backgroundColor: BLUE, fillStyle: S }),
  R( 0, 70, 120, 10, { backgroundColor: GRAY, fillStyle: S }),
  L([[20, 80], [100, 80]]),
  T("Client", 10, 20, 100, 30, { fontSize: 15 }),
]);

const loadBalancer = item("sysdesign-lb", [
  D(0, 0, 150, 80, { backgroundColor: GREEN, fillStyle: S }),
  T("Load Balancer", 15, 20, 120, 40, { fontSize: 13 }),
]);

const appServer = item("sysdesign-app-server", [
  R(0, 0, 150, 80, { backgroundColor: PURPLE, fillStyle: S }),
  R(0, 0, 150, 26, { backgroundColor: "#b197fc", fillStyle: S }),
  T("App Server", 0, 0, 150, 26, { fontSize: 13 }),
]);

const dbPrimary = item("sysdesign-db-primary", [
  R(0, 28, 130, 88, { backgroundColor: BLUE, fillStyle: S }),
  E(0,  4, 130, 50, { backgroundColor: BLUE, fillStyle: S }),
  E(0, 90, 130, 50, { backgroundColor: "transparent", fillStyle: "none" }),
  T("DB (Primary)", 0, 48, 130, 30, { fontSize: 12 }),
]);

const dbReplica = item("sysdesign-db-replica", [
  R(0, 28, 130, 88, { backgroundColor: "#d0ebff", fillStyle: S }),
  E(0,  4, 130, 50, { backgroundColor: "#d0ebff", fillStyle: S }),
  E(0, 90, 130, 50, { backgroundColor: "transparent", fillStyle: "none" }),
  T("DB (Replica)", 0, 48, 130, 30, { fontSize: 12 }),
]);

const cache = item("sysdesign-cache", [
  R(0, 0, 150, 75, { backgroundColor: RED, fillStyle: S }),
  R(0, 0, 150, 26, { backgroundColor: "#ffa8a8", fillStyle: S }),
  T("Redis Cache", 0, 0, 150, 26, { fontSize: 13 }),
  T("in-memory store", 0, 36, 150, 30, { fontSize: 11, strokeColor: "#c92a2a" }),
]);

const messageQueue = item("sysdesign-queue", [
  R(0, 0, 220, 65, { backgroundColor: YELLOW, fillStyle: S }),
  L([[44, 0],  [44, 65]]),
  L([[88, 0],  [88, 65]]),
  L([[132, 0], [132, 65]]),
  L([[176, 0], [176, 65]]),
  T("Message Queue", 0, 20, 220, 25, { fontSize: 13 }),
]);

const cdn = item("sysdesign-cdn", [
  E( 30, 30, 100, 65, { backgroundColor: GREEN, fillStyle: S }),
  E(  0, 40,  75, 55, { backgroundColor: GREEN, fillStyle: S }),
  E(100, 40,  75, 55, { backgroundColor: GREEN, fillStyle: S }),
  E( 20, 10,  80, 65, { backgroundColor: GREEN, fillStyle: S }),
  E( 82, 10,  80, 65, { backgroundColor: GREEN, fillStyle: S }),
  T("CDN", 30, 35, 110, 40, { fontSize: 18 }),
]);

const apiGateway = item("sysdesign-api-gateway", [
  R(0, 0, 165, 75, { backgroundColor: ORANGE, fillStyle: S }),
  R(0, 0, 165, 26, { backgroundColor: "#ffc078", fillStyle: S }),
  T("API Gateway", 0, 0, 165, 26, { fontSize: 13 }),
  T("/api/v1/*", 0, 36, 165, 30, { fontSize: 11, strokeColor: "#e67700" }),
]);

const microservice = item("sysdesign-microservice", [
  R(0, 0, 140, 75, { backgroundColor: TEAL, fillStyle: S }),
  R(0, 0, 140, 26, { backgroundColor: "#63e6be", fillStyle: S }),
  T("Microservice", 0, 0, 140, 26, { fontSize: 13 }),
  T("REST / gRPC", 0, 36, 140, 30, { fontSize: 11, strokeColor: "#087f5b" }),
]);

// ── DATA STRUCTURES ─────────────────────────────────────────────────────────

const array = item("ds-array", [
  R(  0, 0, 52, 52, { backgroundColor: BLUE,  fillStyle: S }),
  R( 52, 0, 52, 52, { backgroundColor: BLUE,  fillStyle: S }),
  R(104, 0, 52, 52, { backgroundColor: RED,   fillStyle: S }),
  R(156, 0, 52, 52, { backgroundColor: BLUE,  fillStyle: S }),
  R(208, 0, 52, 52, { backgroundColor: BLUE,  fillStyle: S }),
  T("12", 0,   0, 52, 52, { fontSize: 16 }),
  T("4",  52,  0, 52, 52, { fontSize: 16 }),
  T("7",  104, 0, 52, 52, { fontSize: 16, strokeColor: "#c92a2a" }),
  T("19", 156, 0, 52, 52, { fontSize: 16 }),
  T("3",  208, 0, 52, 52, { fontSize: 16 }),
  T("[0]", 0,   54, 52, 18, { fontSize: 9,  strokeColor: "#868e96" }),
  T("[1]", 52,  54, 52, 18, { fontSize: 9,  strokeColor: "#868e96" }),
  T("[2]", 104, 54, 52, 18, { fontSize: 9,  strokeColor: "#c92a2a" }),
  T("[3]", 156, 54, 52, 18, { fontSize: 9,  strokeColor: "#868e96" }),
  T("[4]", 208, 54, 52, 18, { fontSize: 9,  strokeColor: "#868e96" }),
]);

const linkedList = item("ds-linked-list", [
  // Node 1
  R(  0, 8, 90, 50, { backgroundColor: BLUE, fillStyle: S }),
  L([[62, 8], [62, 58]]),
  T("42",    0, 8, 62, 50, { fontSize: 15 }),
  T("next",  62, 8, 28, 50, { fontSize: 9, strokeColor: "#555" }),
  // Node 2
  A([[90, 33], [130, 33]]),
  R(130, 8, 90, 50, { backgroundColor: BLUE, fillStyle: S }),
  L([[192, 8], [192, 58]]),
  T("17",   130, 8, 62, 50, { fontSize: 15 }),
  T("next", 192, 8, 28, 50, { fontSize: 9, strokeColor: "#555" }),
  // Node 3
  A([[220, 33], [260, 33]]),
  R(260, 8, 90, 50, { backgroundColor: BLUE, fillStyle: S }),
  L([[322, 8], [322, 58]]),
  T("9",    260, 8, 62, 50, { fontSize: 15 }),
  T("null", 322, 8, 28, 50, { fontSize: 8, strokeColor: "#868e96" }),
  // Head label
  T("head", 15, 0, 60, 10, { fontSize: 9, strokeColor: "#2b8a3e" }),
]);

const binaryTree = item("ds-binary-tree", [
  // Root
  E(115, 0, 50, 42, { backgroundColor: RED,   fillStyle: S }),
  T("8", 115, 0, 50, 42, { fontSize: 18 }),
  // Level 2
  E( 40, 85, 50, 42, { backgroundColor: BLUE,  fillStyle: S }),
  T("3",  40, 85, 50, 42, { fontSize: 18 }),
  E(190, 85, 50, 42, { backgroundColor: BLUE,  fillStyle: S }),
  T("10", 190, 85, 50, 42, { fontSize: 18 }),
  // Level 3
  E(  5, 170, 50, 42, { backgroundColor: GREEN, fillStyle: S }),
  T("1",   5, 170, 50, 42, { fontSize: 18 }),
  E( 75, 170, 50, 42, { backgroundColor: GREEN, fillStyle: S }),
  T("6",  75, 170, 50, 42, { fontSize: 18 }),
  E(215, 170, 50, 42, { backgroundColor: GREEN, fillStyle: S }),
  T("14",215, 170, 50, 42, { fontSize: 18 }),
  // Edges
  L([[140, 42], [ 65, 85]]),
  L([[140, 42], [215, 85]]),
  L([[ 65, 127], [ 30, 170]]),
  L([[ 65, 127], [100, 170]]),
  L([[215, 127], [240, 170]]),
]);

const stack = item("ds-stack", [
  R(0,   0, 130, 44, { backgroundColor: RED,   fillStyle: S }),
  R(0,  44, 130, 44, { backgroundColor: BLUE,  fillStyle: S }),
  R(0,  88, 130, 44, { backgroundColor: BLUE,  fillStyle: S }),
  R(0, 132, 130, 44, { backgroundColor: GRAY,  fillStyle: S }),
  T("data ← top", 0,   0, 130, 44, { fontSize: 13 }),
  T("data",        0,  44, 130, 44, { fontSize: 13 }),
  T("data",        0,  88, 130, 44, { fontSize: 13 }),
  T("...",         0, 132, 130, 44, { fontSize: 15, strokeColor: "#868e96" }),
  A([[150, 20], [175, 20]]),
  T("push", 150,  0, 40, 20, { fontSize: 10, strokeColor: "#2b8a3e" }),
  A([[175, 44], [150, 44]]),
  T("pop",  150, 44, 40, 20, { fontSize: 10, strokeColor: "#c92a2a" }),
]);

const queue = item("ds-queue", [
  R(  0, 8, 55, 50, { backgroundColor: GREEN,  fillStyle: S }),
  R( 55, 8, 55, 50, { backgroundColor: BLUE,   fillStyle: S }),
  R(110, 8, 55, 50, { backgroundColor: BLUE,   fillStyle: S }),
  R(165, 8, 55, 50, { backgroundColor: BLUE,   fillStyle: S }),
  R(220, 8, 55, 50, { backgroundColor: RED,    fillStyle: S }),
  T("in",  0,   8, 55, 50, { fontSize: 12, strokeColor: "#2b8a3e" }),
  T("",    55,  8, 55, 50, { fontSize: 12 }),
  T("",   110,  8, 55, 50, { fontSize: 12 }),
  T("",   165,  8, 55, 50, { fontSize: 12 }),
  T("out",220,  8, 55, 50, { fontSize: 12, strokeColor: "#c92a2a" }),
  A([[-50, 33], [0, 33]]),
  T("enqueue", -65, 8, 70, 20, { fontSize: 9, strokeColor: "#2b8a3e" }),
  A([[275, 33], [320, 33]]),
  T("dequeue", 275, 8, 70, 20, { fontSize: 9, strokeColor: "#c92a2a" }),
]);

const hashMap = item("ds-hashmap", [
  // Bucket array
  R(0,  0,  90, 44), T("0 →", 0,  0,  90, 44, { fontSize: 12 }),
  R(0,  44, 90, 44), T("1 →", 0,  44, 90, 44, { fontSize: 12 }),
  R(0,  88, 90, 44, { backgroundColor: BLUE, fillStyle: S }), T("2 →", 0, 88, 90, 44, { fontSize: 12 }),
  R(0, 132, 90, 44), T("3 →", 0, 132, 90, 44, { fontSize: 12 }),
  R(0, 176, 90, 44, { backgroundColor: BLUE, fillStyle: S }), T("4 →", 0, 176, 90, 44, { fontSize: 12 }),
  // Chained nodes
  R(110, 88, 80, 44, { backgroundColor: BLUE, fillStyle: S }),  T("k:v", 110, 88, 80, 44, { fontSize: 13 }),
  R(110, 176, 80, 44, { backgroundColor: BLUE, fillStyle: S }), T("k:v", 110, 176, 80, 44, { fontSize: 13 }),
  R(210, 176, 80, 44, { backgroundColor: BLUE, fillStyle: S }), T("k:v", 210, 176, 80, 44, { fontSize: 13 }),
  A([[90, 110], [110, 110]]),
  A([[90, 198], [110, 198]]),
  A([[190, 198], [210, 198]]),
]);

// ── INTERVIEW TEMPLATES ───────────────────────────────────────────────────────

const systemDesignTemplate = item("tpl-system-design", [
  // Outer border
  R(0, 0, 940, 600, { strokeStyle: "dashed", strokeColor: "#868e96", roughness: 0 }),
  // Title bar
  R(0, 0, 940, 48, { backgroundColor: "#f1f3f5", fillStyle: S, roughness: 0, strokeColor: "#dee2e6" }),
  T("System Design: ________________________", 0, 0, 940, 48, { fontSize: 18 }),
  // Zones (row 1)
  R(16,  60, 170, 110, { backgroundColor: "#e3fafc", fillStyle: S, roughness: 0, strokeColor: "#74c0fc" }),
  T("Clients",      16,  60, 170, 28, { fontSize: 12, strokeColor: "#1971c2" }),
  R(216, 60, 140, 110, { backgroundColor: "#ebfbee", fillStyle: S, roughness: 0, strokeColor: "#8ce99a" }),
  T("Load Balancer", 216, 60, 140, 28, { fontSize: 12, strokeColor: "#2b8a3e" }),
  R(386, 60, 210, 110, { backgroundColor: "#f3f0ff", fillStyle: S, roughness: 0, strokeColor: "#b197fc" }),
  T("App / Web Servers", 386, 60, 210, 28, { fontSize: 12, strokeColor: "#5f3dc4" }),
  R(626, 60, 298, 110, { backgroundColor: "#e3fafc", fillStyle: S, roughness: 0, strokeColor: "#74c0fc" }),
  T("Databases",     626, 60, 298, 28, { fontSize: 12, strokeColor: "#1971c2" }),
  // Arrows row 1
  A([[186, 115], [216, 115]]),
  A([[356, 115], [386, 115]]),
  A([[596, 115], [626, 115]]),
  // Zone row 2
  R(16,  196, 170, 80, { backgroundColor: "#ebfbee", fillStyle: S, roughness: 0, strokeColor: "#8ce99a" }),
  T("CDN",          16, 196, 170, 80, { fontSize: 16, strokeColor: "#2b8a3e" }),
  R(216, 196, 708, 80, { backgroundColor: "#fff9db", fillStyle: S, roughness: 0, strokeColor: "#ffd43b" }),
  T("Cache Layer  (Redis / Memcached)", 216, 196, 708, 80, { fontSize: 14, strokeColor: "#e67700" }),
  // Zone row 3
  R(16,  306, 430, 80, { backgroundColor: "#fff9db", fillStyle: S, roughness: 0, strokeColor: "#ffd43b" }),
  T("Message Queue  (Kafka / RabbitMQ)", 16, 306, 430, 80, { fontSize: 13, strokeColor: "#e67700" }),
  R(476, 306, 448, 80, { backgroundColor: "#e3fafc", fillStyle: S, roughness: 0, strokeColor: "#74c0fc" }),
  T("Object Storage  (S3 / GCS)", 476, 306, 448, 80, { fontSize: 14, strokeColor: "#1971c2" }),
  // Notes
  R(0, 414, 940, 186, { backgroundColor: "#f8f9fa", fillStyle: S, roughness: 0, strokeColor: "#dee2e6" }),
  T("Notes / Bottlenecks / Trade-offs", 0, 414, 940, 36, { fontSize: 13, strokeColor: "#868e96" }),
]);

const codingTemplate = item("tpl-coding", [
  R(0, 0, 720, 460, { strokeStyle: "dashed", strokeColor: "#868e96", roughness: 0 }),
  // Header
  R(0, 0, 720, 44, { backgroundColor: "#f1f3f5", fillStyle: S, roughness: 0, strokeColor: "#dee2e6" }),
  T("Problem: ________________________", 0, 0, 720, 44, { fontSize: 16 }),
  // Examples panel
  R(0, 52, 350, 170, { backgroundColor: "#fff9db", fillStyle: S, roughness: 0, strokeColor: "#ffd43b" }),
  T("Examples / Test Cases", 0, 52, 350, 28, { fontSize: 13, strokeColor: "#e67700" }),
  T("Input:     ___\nOutput:   ___\nEdge cases: ___", 12, 88, 326, 128, { fontSize: 12, strokeColor: "#555", textAlign: "left" }),
  // Approach panel
  R(370, 52, 350, 170, { backgroundColor: "#ebfbee", fillStyle: S, roughness: 0, strokeColor: "#8ce99a" }),
  T("Approach", 370, 52, 350, 28, { fontSize: 13, strokeColor: "#2b8a3e" }),
  T("Time: O(?)   Space: O(?)\n\n1. ___\n2. ___", 382, 88, 326, 128, { fontSize: 12, strokeColor: "#2b8a3e", textAlign: "left" }),
  // Whiteboard scratch
  R(0, 240, 720, 220, { backgroundColor: "#f8f9fa", fillStyle: S, roughness: 0, strokeColor: "#dee2e6" }),
  T("Scratch Space", 0, 240, 720, 28, { fontSize: 13, strokeColor: "#868e96" }),
]);

// ── EXTRA DSA SHAPES ─────────────────────────────────────────────────────────

// Undirected graph — 5 labelled nodes + 6 edges
const graph = item("ds-graph", [
  E(110,  0, 50, 40, { backgroundColor: RED,    fillStyle: S }), T("A", 110,  0, 50, 40, { fontSize: 16 }),
  E(  0, 80, 50, 40, { backgroundColor: BLUE,   fillStyle: S }), T("B",   0, 80, 50, 40, { fontSize: 16 }),
  E(220, 80, 50, 40, { backgroundColor: BLUE,   fillStyle: S }), T("C", 220, 80, 50, 40, { fontSize: 16 }),
  E( 50,180, 50, 40, { backgroundColor: GREEN,  fillStyle: S }), T("D",  50,180, 50, 40, { fontSize: 16 }),
  E(170,180, 50, 40, { backgroundColor: GREEN,  fillStyle: S }), T("E", 170,180, 50, 40, { fontSize: 16 }),
  // Edges
  L([[135, 40],  [ 25, 80]]),
  L([[135, 40],  [245, 80]]),
  L([[ 25,120],  [ 75,180]]),
  L([[245,120],  [195,180]]),
  L([[ 50,100],  [220,100]]),
  L([[100,200],  [170,200]]),
]);

// Two-pointer pattern — array with L/R cursors
const twoPointers = item("ds-two-pointers", [
  R(  0, 30, 52, 52, { backgroundColor: BLUE,   fillStyle: S }), T("2",   0, 30, 52, 52, { fontSize: 16 }),
  R( 52, 30, 52, 52, { backgroundColor: BLUE,   fillStyle: S }), T("7",  52, 30, 52, 52, { fontSize: 16 }),
  R(104, 30, 52, 52, { backgroundColor: BLUE,   fillStyle: S }), T("11",104, 30, 52, 52, { fontSize: 16 }),
  R(156, 30, 52, 52, { backgroundColor: BLUE,   fillStyle: S }), T("15",156, 30, 52, 52, { fontSize: 16 }),
  R(208, 30, 52, 52, { backgroundColor: BLUE,   fillStyle: S }), T("19",208, 30, 52, 52, { fontSize: 16 }),
  R(260, 30, 52, 52, { backgroundColor: BLUE,   fillStyle: S }), T("22",260, 30, 52, 52, { fontSize: 16 }),
  // L pointer
  T("L",   4, 0, 44, 28, { fontSize: 13, strokeColor: "#2b8a3e" }),
  A([[26, 28], [26, 30]]),
  // R pointer
  T("R", 264, 0, 44, 28, { fontSize: 13, strokeColor: "#c92a2a" }),
  A([[286, 28], [286, 30]]),
]);

// Sliding window — highlighted window cells
const slidingWindow = item("ds-sliding-window", [
  R(  0, 30, 52, 52, { backgroundColor: GRAY,   fillStyle: S }), T("1",   0, 30, 52, 52, { fontSize: 16 }),
  R( 52, 30, 52, 52, { backgroundColor: GRAY,   fillStyle: S }), T("3",  52, 30, 52, 52, { fontSize: 16 }),
  R(104, 30, 52, 52, { backgroundColor: YELLOW, fillStyle: S }), T("5", 104, 30, 52, 52, { fontSize: 16 }),
  R(156, 30, 52, 52, { backgroundColor: YELLOW, fillStyle: S }), T("2", 156, 30, 52, 52, { fontSize: 16 }),
  R(208, 30, 52, 52, { backgroundColor: YELLOW, fillStyle: S }), T("8", 208, 30, 52, 52, { fontSize: 16 }),
  R(260, 30, 52, 52, { backgroundColor: GRAY,   fillStyle: S }), T("4", 260, 30, 52, 52, { fontSize: 16 }),
  R(312, 30, 52, 52, { backgroundColor: GRAY,   fillStyle: S }), T("6", 312, 30, 52, 52, { fontSize: 16 }),
  T("window", 104, 0, 156, 28, { fontSize: 11, strokeColor: "#e67700" }),
  L([[104, 28], [104, 30]]), L([[260, 28], [260, 30]]),
]);

// Min-Heap tree (7 nodes showing heap property)
const minHeap = item("ds-min-heap", [
  E(135,  0, 50, 40, { backgroundColor: RED,    fillStyle: S }), T("1",  135,  0, 50, 40, { fontSize: 18 }),
  E( 55, 80, 50, 40, { backgroundColor: YELLOW, fillStyle: S }), T("3",   55, 80, 50, 40, { fontSize: 18 }),
  E(215, 80, 50, 40, { backgroundColor: YELLOW, fillStyle: S }), T("2",  215, 80, 50, 40, { fontSize: 18 }),
  E( 10,160, 50, 40, { backgroundColor: GREEN,  fillStyle: S }), T("7",   10,160, 50, 40, { fontSize: 18 }),
  E( 90,160, 50, 40, { backgroundColor: GREEN,  fillStyle: S }), T("4",   90,160, 50, 40, { fontSize: 18 }),
  E(170,160, 50, 40, { backgroundColor: GREEN,  fillStyle: S }), T("6",  170,160, 50, 40, { fontSize: 18 }),
  E(250,160, 50, 40, { backgroundColor: GREEN,  fillStyle: S }), T("5",  250,160, 50, 40, { fontSize: 18 }),
  L([[160, 40],  [ 80, 80]]), L([[160, 40],  [240, 80]]),
  L([[ 80,120],  [ 35,160]]), L([[ 80,120],  [115,160]]),
  L([[240,120],  [195,160]]), L([[240,120],  [275,160]]),
  T("Min-Heap", 95, 210, 130, 24, { fontSize: 12, strokeColor: "#868e96" }),
]);

// DP table — 5×5 grid (2D DP template)
const dpTable = item("ds-dp-table", [
  // Column headers
  T("",  0,  0, 52, 36, { fontSize: 11, strokeColor: "#868e96" }),
  T("0", 52, 0, 52, 36, { fontSize: 12, strokeColor: "#1971c2" }),
  T("1",104, 0, 52, 36, { fontSize: 12, strokeColor: "#1971c2" }),
  T("2",156, 0, 52, 36, { fontSize: 12, strokeColor: "#1971c2" }),
  T("3",208, 0, 52, 36, { fontSize: 12, strokeColor: "#1971c2" }),
  T("4",260, 0, 52, 36, { fontSize: 12, strokeColor: "#1971c2" }),
  // Row headers + cells
  ...[0,1,2,3,4].flatMap(r => [
    T(String(r), 0, 36+r*44, 52, 44, { fontSize: 12, strokeColor: "#c92a2a" }),
    ...([0,1,2,3,4].map(c =>
      r===0 && c===0
        ? R(52+c*52, 36+r*44, 52, 44, { backgroundColor: "#a5d8ff", fillStyle: S })
        : R(52+c*52, 36+r*44, 52, 44)
    )),
  ]),
  T("dp[i][j]", 52, 260, 260, 26, { fontSize: 11, strokeColor: "#868e96" }),
]);

// Directed Acyclic Graph (DAG) — topological sort friendly
const dag = item("ds-dag", [
  R(  0, 60, 70, 40, { backgroundColor: RED,   fillStyle: S }), T("A",   0, 60, 70, 40, { fontSize: 15 }),
  R(120,  0, 70, 40, { backgroundColor: BLUE,  fillStyle: S }), T("B", 120,  0, 70, 40, { fontSize: 15 }),
  R(120,120, 70, 40, { backgroundColor: BLUE,  fillStyle: S }), T("C", 120,120, 70, 40, { fontSize: 15 }),
  R(250, 60, 70, 40, { backgroundColor: GREEN, fillStyle: S }), T("D", 250, 60, 70, 40, { fontSize: 15 }),
  R(380, 60, 70, 40, { backgroundColor: GRAY,  fillStyle: S }), T("E", 380, 60, 70, 40, { fontSize: 15 }),
  A([[ 70, 80], [120, 20]]),
  A([[ 70, 80], [120,140]]),
  A([[190, 20], [250, 80]]),
  A([[190,140], [250, 80]]),
  A([[320, 80], [380, 80]]),
]);

// ── EXTRA SYSTEM DESIGN ───────────────────────────────────────────────────────

// Kafka Topic with partitions
const kafkaTopic = item("sysdesign-kafka", [
  R(0, 0, 300, 140, { backgroundColor: "#fff9db", fillStyle: S }),
  R(0, 0, 300,  32, { backgroundColor: "#ffe066", fillStyle: S }),
  T("Kafka Topic", 0, 0, 300, 32, { fontSize: 14 }),
  R(10, 42, 280, 28, { backgroundColor: ORANGE, fillStyle: S }), T("Partition 0", 10, 42, 280, 28, { fontSize: 11 }),
  R(10, 76, 280, 28, { backgroundColor: ORANGE, fillStyle: S }), T("Partition 1", 10, 76, 280, 28, { fontSize: 11 }),
  R(10,110, 280, 28, { backgroundColor: ORANGE, fillStyle: S }), T("Partition 2", 10,110, 280, 28, { fontSize: 11 }),
]);

// Docker Container
const dockerContainer = item("sysdesign-docker", [
  R(0, 0, 160, 100, { strokeStyle: "dashed", strokeWidth: 2, roughness: 0 }),
  R(0, 0, 160,  30, { backgroundColor: "#a5d8ff", fillStyle: S, roughness: 0 }),
  T("Container", 0, 0, 160, 30, { fontSize: 13 }),
  T("image: nginx\nport: 8080", 8, 40, 144, 52, { fontSize: 11, strokeColor: "#555", textAlign: "left" }),
]);

// Kubernetes Pod
const k8sPod = item("sysdesign-k8s-pod", [
  R(0, 0, 260, 130, { strokeStyle: "dashed", roughness: 0, strokeColor: "#5c7adb" }),
  R(0, 0, 260, 28, { backgroundColor: "#bac8ff", fillStyle: S, roughness: 0 }),
  T("Pod", 0, 0, 260, 28, { fontSize: 13, strokeColor: "#364fc7" }),
  R(10, 38,  110, 80, { strokeStyle: "dashed", roughness: 0, strokeColor: "#888" }),
  T("Container 1", 10, 38, 110, 28, { fontSize: 10, strokeColor: "#555" }),
  R(140, 38, 110, 80, { strokeStyle: "dashed", roughness: 0, strokeColor: "#888" }),
  T("Container 2", 140, 38, 110, 28, { fontSize: 10, strokeColor: "#555" }),
]);

// Rate Limiter
const rateLimiter = item("sysdesign-rate-limiter", [
  R(0, 0, 170, 80, { backgroundColor: RED, fillStyle: S }),
  R(0, 0, 170, 28, { backgroundColor: "#ffa8a8", fillStyle: S }),
  T("Rate Limiter", 0, 0, 170, 28, { fontSize: 13 }),
  T("100 req/min", 0, 38, 170, 30, { fontSize: 11, strokeColor: "#c92a2a" }),
]);

// Search / Elasticsearch
const searchIndex = item("sysdesign-search", [
  R(0, 0, 180, 80, { backgroundColor: YELLOW, fillStyle: S }),
  R(0, 0, 180, 28, { backgroundColor: "#ffe066", fillStyle: S }),
  T("Search Index", 0, 0, 180, 28, { fontSize: 13 }),
  T("Elasticsearch / Solr", 0, 38, 180, 30, { fontSize: 10, strokeColor: "#e67700" }),
]);

// Object storage
const objectStorage = item("sysdesign-object-storage", [
  R(0, 0, 180, 80, { backgroundColor: TEAL, fillStyle: S }),
  R(0, 0, 180, 28, { backgroundColor: "#63e6be", fillStyle: S }),
  T("Object Storage", 0, 0, 180, 28, { fontSize: 13 }),
  T("S3 / GCS / Blob", 0, 38, 180, 30, { fontSize: 11, strokeColor: "#087f5b" }),
]);

// ── INTERVIEW REFERENCE TOOLS ─────────────────────────────────────────────────

// Big-O complexity reference table
const bigOTable = item("interview-big-o", [
  // Header
  R(0,   0, 200, 34, { backgroundColor: "#1e1e1e", fillStyle: S, roughness: 0 }),
  R(200, 0, 200, 34, { backgroundColor: "#1e1e1e", fillStyle: S, roughness: 0 }),
  R(400, 0, 180, 34, { backgroundColor: "#1e1e1e", fillStyle: S, roughness: 0 }),
  T("Complexity",  0,   0, 200, 34, { fontSize: 13, strokeColor: "#fff" }),
  T("Name",       200,  0, 200, 34, { fontSize: 13, strokeColor: "#fff" }),
  T("Example",    400,  0, 180, 34, { fontSize: 13, strokeColor: "#fff" }),
  // Rows
  ...([
    ["O(1)",       "Constant",    "Hash lookup",      GREEN],
    ["O(log n)",   "Logarithmic", "Binary search",    GREEN],
    ["O(n)",       "Linear",      "Array scan",       YELLOW],
    ["O(n log n)", "Linearithmic","Merge sort",       YELLOW],
    ["O(n²)",      "Quadratic",   "Bubble sort",      ORANGE],
    ["O(2ⁿ)",      "Exponential", "Subsets",          RED],
  ] as [string,string,string,string][]).flatMap(([c,n,ex,col], i) => [
    R(  0, 34+i*34, 200, 34, { backgroundColor: col, fillStyle: S, roughness: 0 }),
    R(200, 34+i*34, 200, 34, { roughness: 0 }),
    R(400, 34+i*34, 180, 34, { roughness: 0 }),
    T(c,   0, 34+i*34, 200, 34, { fontSize: 12 }),
    T(n,  200,34+i*34, 200, 34, { fontSize: 12 }),
    T(ex, 400,34+i*34, 180, 34, { fontSize: 11, strokeColor: "#555" }),
  ]),
]);

// System Design checklist
const sdChecklist = item("interview-sd-checklist", [
  R(0, 0, 340, 400, { backgroundColor: "#f8f9fa", fillStyle: S, roughness: 0, strokeColor: "#dee2e6" }),
  R(0, 0, 340,  40, { backgroundColor: "#1e1e1e", fillStyle: S, roughness: 0 }),
  T("System Design Checklist", 0, 0, 340, 40, { fontSize: 14, strokeColor: "#fff" }),
  ...([
    "Clarify requirements & constraints",
    "Estimate scale (QPS, storage, bandwidth)",
    "Define API endpoints",
    "High-level architecture diagram",
    "Data model / schema",
    "Identify bottlenecks",
    "Deep-dive: DB choice (SQL vs NoSQL)",
    "Deep-dive: Caching strategy",
    "Deep-dive: Scaling (horizontal/vertical)",
    "Fault tolerance & replication",
  ]).flatMap((txt, i) => [
    R(10, 50+i*34, 20, 20, { roughness: 0, backgroundColor: "#fff" }),
    T(txt, 38, 50+i*34, 296, 34, { fontSize: 11, strokeColor: "#333", textAlign: "left" }),
  ]),
]);

// Algo interview approach template
const algoApproach = item("interview-algo-approach", [
  R(0, 0, 360, 300, { backgroundColor: "#f8f9fa", fillStyle: S, roughness: 0, strokeColor: "#dee2e6" }),
  R(0, 0, 360, 40, { backgroundColor: "#364fc7", fillStyle: S, roughness: 0 }),
  T("Algorithm Approach", 0, 0, 360, 40, { fontSize: 14, strokeColor: "#fff" }),
  R(10,  50, 340,  50, { backgroundColor: "#e3fafc", fillStyle: S, roughness: 0 }),
  T("1. Understand  →  Restate + edge cases", 18, 50, 330, 50, { fontSize: 11, textAlign: "left", strokeColor: "#1971c2" }),
  R(10, 110, 340, 50, { backgroundColor: "#ebfbee", fillStyle: S, roughness: 0 }),
  T("2. Brute force  →  Naive time/space", 18, 110, 330, 50, { fontSize: 11, textAlign: "left", strokeColor: "#2b8a3e" }),
  R(10, 170, 340, 50, { backgroundColor: "#fff9db", fillStyle: S, roughness: 0 }),
  T("3. Optimise  →  Data structure / pattern", 18, 170, 330, 50, { fontSize: 11, textAlign: "left", strokeColor: "#e67700" }),
  R(10, 230, 340, 50, { backgroundColor: "#f3f0ff", fillStyle: S, roughness: 0 }),
  T("4. Code  →  Clean, modular, named vars", 18, 230, 330, 50, { fontSize: 11, textAlign: "left", strokeColor: "#5f3dc4" }),
]);

// ── AWS & CLOUD SERVICES ──────────────────────────────────────────────────────
// Color palette per category (works in light + dark mode):
//   Compute   → warm orange  #ffd8a8 / header #ffa94d
//   Storage   → fresh green  #b2f2bb / header #69db7c
//   Database  → sky blue     #a5d8ff / header #4dabf7
//   Network   → soft purple  #d0bfff / header #9775fa
//   Messaging → warm yellow  #ffec99 / header #fcc419
//   Security  → light red    #ffc9c9 / header #ff6b6b
//   Monitor   → teal         #96f2d7 / header #38d9a9

function awsBox(id: string, label: string, sub: string, bg: string, hdr: string) {
  return item(id, [
    R(0, 0, 180, 80, { backgroundColor: bg,  fillStyle: S, roughness: 0 }),
    R(0, 0, 180, 28, { backgroundColor: hdr, fillStyle: S, roughness: 0 }),
    T(label, 0,   0, 180, 28, { fontSize: 13 }),
    T(sub,   0,  36, 180, 32, { fontSize: 10, strokeColor: "#555" }),
  ]);
}

// ── Compute ───────────────────────────────────────────────────────────────────
const ec2 = awsBox("aws-ec2",      "EC2",          "Virtual Machine",     "#ffd8a8", "#ffa94d");
const lambda = awsBox("aws-lambda","Lambda",        "Serverless Function", "#ffd8a8", "#ffa94d");
const ecs    = awsBox("aws-ecs",   "ECS",           "Container Service",   "#ffd8a8", "#ffa94d");
const eks    = awsBox("aws-eks",   "EKS",           "Kubernetes Service",  "#ffd8a8", "#ffa94d");
const fargate= awsBox("aws-fargate","Fargate",      "Serverless Containers","#ffd8a8","#ffa94d");

// ── Storage ───────────────────────────────────────────────────────────────────
const s3 = item("aws-s3", [
  R(0, 0, 180, 80, { backgroundColor: "#b2f2bb", fillStyle: S, roughness: 0 }),
  R(0, 0, 180, 28, { backgroundColor: "#69db7c", fillStyle: S, roughness: 0 }),
  T("S3 Bucket",       0,  0, 180, 28, { fontSize: 13 }),
  T("Object Storage",  0, 36, 180, 20, { fontSize: 10, strokeColor: "#2b8a3e" }),
  T("bucket-name/",    0, 54, 180, 20, { fontSize: 9,  strokeColor: "#868e96" }),
]);
const ebs  = awsBox("aws-ebs",  "EBS",  "Block Storage",   "#b2f2bb", "#69db7c");
const efs  = awsBox("aws-efs",  "EFS",  "Elastic File System","#b2f2bb","#69db7c");
const glacier = awsBox("aws-glacier","S3 Glacier","Cold Archive Storage","#b2f2bb","#69db7c");

// ── Database ──────────────────────────────────────────────────────────────────
const rds = item("aws-rds", [
  R(0, 28, 180, 90, { backgroundColor: "#a5d8ff", fillStyle: S, roughness: 0 }),
  E(0,  4, 180, 50, { backgroundColor: "#a5d8ff", fillStyle: S, roughness: 0 }),
  E(0, 90, 180, 50, { backgroundColor: "transparent", fillStyle: "none", roughness: 0 }),
  T("RDS",          0, 48, 180, 28, { fontSize: 14 }),
  T("PostgreSQL / MySQL", 0, 78, 180, 22, { fontSize: 9, strokeColor: "#1971c2" }),
]);
const dynamodb = item("aws-dynamodb", [
  R(0, 0, 180, 80, { backgroundColor: "#a5d8ff", fillStyle: S, roughness: 0 }),
  R(0, 0, 180, 28, { backgroundColor: "#4dabf7", fillStyle: S, roughness: 0 }),
  T("DynamoDB",    0,  0, 180, 28, { fontSize: 13 }),
  T("NoSQL / Key-Value", 0, 36, 180, 20, { fontSize: 10, strokeColor: "#1971c2" }),
  T("On-demand   WCU/RCU", 0, 54, 180, 20, { fontSize: 9, strokeColor: "#868e96" }),
]);
const elasticache = item("aws-elasticache", [
  R(0, 0, 180, 80, { backgroundColor: "#ffc9c9", fillStyle: S, roughness: 0 }),
  R(0, 0, 180, 28, { backgroundColor: "#ff6b6b", fillStyle: S, roughness: 0 }),
  T("ElastiCache", 0,  0, 180, 28, { fontSize: 13 }),
  T("Redis / Memcached",  0, 36, 180, 20, { fontSize: 10, strokeColor: "#c92a2a" }),
  T("In-memory cache",    0, 54, 180, 20, { fontSize: 9,  strokeColor: "#868e96" }),
]);
const aurora    = awsBox("aws-aurora",   "Aurora",    "MySQL / Postgres",    "#a5d8ff", "#4dabf7");
const redshift  = awsBox("aws-redshift", "Redshift",  "Data Warehouse",      "#a5d8ff", "#4dabf7");
const documentdb= awsBox("aws-documentdb","DocumentDB","MongoDB-compatible",  "#a5d8ff", "#4dabf7");

// ── Networking ────────────────────────────────────────────────────────────────
const alb = item("aws-alb", [
  D(0, 0, 200, 80, { backgroundColor: "#d0bfff", fillStyle: S, roughness: 0 }),
  T("ALB",                    25, 15, 150, 22, { fontSize: 14 }),
  T("Application Load Balancer", 20, 38, 160, 20, { fontSize: 9, strokeColor: "#5f3dc4" }),
]);
const nlb = item("aws-nlb", [
  D(0, 0, 200, 80, { backgroundColor: "#e0cffc", fillStyle: S, roughness: 0 }),
  T("NLB",              25, 15, 150, 22, { fontSize: 14 }),
  T("Network Load Balancer", 20, 38, 160, 20, { fontSize: 9, strokeColor: "#5f3dc4" }),
]);
const apiGw = item("aws-api-gw", [
  R(0, 0, 190, 80, { backgroundColor: "#d0bfff", fillStyle: S, roughness: 0 }),
  R(0, 0, 190, 28, { backgroundColor: "#9775fa", fillStyle: S, roughness: 0 }),
  T("API Gateway",  0,  0, 190, 28, { fontSize: 13 }),
  T("REST / HTTP / WebSocket", 0, 36, 190, 20, { fontSize: 9, strokeColor: "#5f3dc4" }),
  T("Throttle  Auth  Transform",  0, 54, 190, 20, { fontSize: 9, strokeColor: "#868e96" }),
]);
const cloudfront = item("aws-cloudfront", [
  E( 30, 30, 100, 65, { backgroundColor: "#d0bfff", fillStyle: S }),
  E(  0, 40,  75, 55, { backgroundColor: "#d0bfff", fillStyle: S }),
  E(100, 40,  75, 55, { backgroundColor: "#d0bfff", fillStyle: S }),
  E( 20, 10,  80, 65, { backgroundColor: "#d0bfff", fillStyle: S }),
  E( 82, 10,  80, 65, { backgroundColor: "#d0bfff", fillStyle: S }),
  T("CloudFront", 25, 30, 120, 40, { fontSize: 14 }),
]);
const route53    = awsBox("aws-route53",    "Route 53",    "DNS / Health Checks",   "#d0bfff", "#9775fa");
const natGw      = awsBox("aws-nat-gw",     "NAT Gateway", "Outbound Internet",      "#d0bfff", "#9775fa");
const internetGw = awsBox("aws-internet-gw","Internet GW", "VPC Internet Access",    "#d0bfff", "#9775fa");
const vpc        = item("aws-vpc", [
  R(0, 0, 400, 260, { strokeStyle: "dashed", strokeColor: "#9775fa", roughness: 0 }),
  R(0, 0, 400,  36, { backgroundColor: "#d0bfff", fillStyle: S, roughness: 0 }),
  T("VPC  10.0.0.0/16", 0, 0, 400, 36, { fontSize: 14 }),
  // Public subnet
  R(16,  50, 170, 100, { strokeStyle: "dashed", strokeColor: "#69db7c", roughness: 0 }),
  T("Public Subnet",  16, 50, 170, 24, { fontSize: 11, strokeColor: "#2b8a3e" }),
  // Private subnet
  R(214, 50, 170, 100, { strokeStyle: "dashed", strokeColor: "#ff6b6b", roughness: 0 }),
  T("Private Subnet", 214, 50, 170, 24, { fontSize: 11, strokeColor: "#c92a2a" }),
  T("AZ us-east-1a", 0, 168, 400, 24, { fontSize: 10, strokeColor: "#868e96" }),
]);

// ── Messaging ─────────────────────────────────────────────────────────────────
const sqs = item("aws-sqs", [
  R(0, 0, 200, 70, { backgroundColor: "#ffec99", fillStyle: S, roughness: 0 }),
  R(0, 0, 200, 28, { backgroundColor: "#fcc419", fillStyle: S, roughness: 0 }),
  T("SQS Queue",   0,  0, 200, 28, { fontSize: 13 }),
  L([[40, 28], [40, 70]]), L([[80, 28], [80, 70]]),
  L([[120,28], [120,70]]),L([[160,28], [160,70]]),
  T("FIFO / Standard",0, 38, 200, 26, { fontSize: 10, strokeColor: "#e67700" }),
]);
const sns = item("aws-sns", [
  R(0, 0, 190, 70, { backgroundColor: "#ffec99", fillStyle: S, roughness: 0 }),
  R(0, 0, 190, 28, { backgroundColor: "#fcc419", fillStyle: S, roughness: 0 }),
  T("SNS Topic",         0,  0, 190, 28, { fontSize: 13 }),
  T("Pub/Sub Fan-out",   0, 36, 190, 28, { fontSize: 10, strokeColor: "#e67700" }),
  // Fan-out arrows
  A([[95, 70], [40, 110]]), A([[95, 70], [95, 110]]), A([[95, 70], [150, 110]]),
]);
const eventbridge = awsBox("aws-eventbridge","EventBridge","Event Bus / Rules",     "#ffec99","#fcc419");
const kinesis     = awsBox("aws-kinesis",    "Kinesis",   "Real-time Streams",      "#ffec99","#fcc419");

// ── Security ──────────────────────────────────────────────────────────────────
const iam         = awsBox("aws-iam",        "IAM",       "Identity & Access",      "#ffc9c9","#ff6b6b");
const cognito     = awsBox("aws-cognito",    "Cognito",   "User Pools / Auth",      "#ffc9c9","#ff6b6b");
const secretsMgr  = awsBox("aws-secrets",    "Secrets Mgr","Credentials Store",     "#ffc9c9","#ff6b6b");
const waf         = awsBox("aws-waf",        "WAF",       "Web Application Firewall","#ffc9c9","#ff6b6b");

// ── Monitoring / DevOps ───────────────────────────────────────────────────────
const cloudwatch = awsBox("aws-cloudwatch","CloudWatch","Metrics / Logs / Alarms","#96f2d7","#38d9a9");
const xray       = awsBox("aws-xray",      "X-Ray",     "Distributed Tracing",    "#96f2d7","#38d9a9");
const codecommit = awsBox("aws-codecommit","CodeCommit","Git Repository",          "#96f2d7","#38d9a9");
const codepipeline=awsBox("aws-codepipeline","CodePipeline","CI/CD Pipeline",      "#96f2d7","#38d9a9");

// ── Generic Cloud ─────────────────────────────────────────────────────────────
const reverseProxy = item("cloud-reverse-proxy", [
  R(0, 0, 170, 80, { backgroundColor: "#d0bfff", fillStyle: S, roughness: 0 }),
  R(0, 0, 170, 28, { backgroundColor: "#9775fa", fillStyle: S, roughness: 0 }),
  T("Reverse Proxy",  0,  0, 170, 28, { fontSize: 13 }),
  T("Nginx / HAProxy",0, 36, 170, 28, { fontSize: 11, strokeColor: "#5f3dc4" }),
]);
const nosqlDb = item("cloud-nosql", [
  R(0, 28, 160, 90, { backgroundColor: "#a5d8ff", fillStyle: S, roughness: 0 }),
  E(0,  4, 160, 50, { backgroundColor: "#a5d8ff", fillStyle: S, roughness: 0 }),
  E(0, 90, 160, 50, { backgroundColor: "transparent", fillStyle: "none", roughness: 0 }),
  T("NoSQL DB",        0, 48, 160, 28, { fontSize: 14 }),
  T("MongoDB / Cassandra", 0, 78, 160, 22, { fontSize: 9, strokeColor: "#1971c2" }),
]);
const graphDb = item("cloud-graph-db", [
  R(0, 0, 170, 80, { backgroundColor: "#b2f2bb", fillStyle: S, roughness: 0 }),
  R(0, 0, 170, 28, { backgroundColor: "#69db7c", fillStyle: S, roughness: 0 }),
  T("Graph DB",       0,  0, 170, 28, { fontSize: 13 }),
  T("Neo4j / Neptune",0, 36, 170, 28, { fontSize: 11, strokeColor: "#2b8a3e" }),
]);
const timeseries = item("cloud-timeseries", [
  R(0, 0, 190, 80, { backgroundColor: "#96f2d7", fillStyle: S, roughness: 0 }),
  R(0, 0, 190, 28, { backgroundColor: "#38d9a9", fillStyle: S, roughness: 0 }),
  T("Time Series DB", 0,  0, 190, 28, { fontSize: 13 }),
  T("InfluxDB / Prometheus",0,36,190, 28, { fontSize: 10, strokeColor: "#087f5b" }),
]);

// ── Expanded engineering packs ────────────────────────────────────────────────
// Clean, editable service cards intentionally use neutral geometry rather than
// vendor artwork, so these packs remain easy to customize and redistribute.
function serviceCard(id: string, title: string, subtitle: string, color: string, accent: string) {
  return item(id, [
    R(0, 0, 190, 82, { backgroundColor: color, fillStyle: S, roughness: 0, strokeColor: accent, strokeWidth: 1.5 }),
    R(0, 0, 190, 28, { backgroundColor: accent, fillStyle: S, roughness: 0, strokeColor: accent }),
    T(title, 4, 0, 182, 28, { fontSize: 13 }),
    T(subtitle, 6, 36, 178, 34, { fontSize: 10, strokeColor: accent }),
  ]);
}

const awsMore = [
  serviceCard("AWS • Step Functions", "Step Functions", "Workflow orchestration", "#f3e8ff", "#9333ea"),
  serviceCard("AWS • ECR", "ECR", "Container image registry", "#ede9fe", "#7c3aed"),
  serviceCard("AWS • App Runner", "App Runner", "Managed web applications", "#ede9fe", "#7c3aed"),
  serviceCard("AWS • Batch", "AWS Batch", "Batch job scheduling", "#ede9fe", "#7c3aed"),
  serviceCard("AWS • Transfer Family", "Transfer Family", "SFTP / FTPS / FTP", "#dbeafe", "#2563eb"),
  serviceCard("AWS • Backup", "AWS Backup", "Centralized data protection", "#dbeafe", "#2563eb"),
  serviceCard("AWS • Lake Formation", "Lake Formation", "Data lake governance", "#dbeafe", "#2563eb"),
  serviceCard("AWS • Glue", "Glue", "ETL and data catalog", "#dbeafe", "#2563eb"),
  serviceCard("AWS • Athena", "Athena", "SQL on object storage", "#dbeafe", "#2563eb"),
  serviceCard("AWS • MSK", "Amazon MSK", "Managed Kafka", "#fef3c7", "#d97706"),
  serviceCard("AWS • SES", "SES", "Email delivery", "#fef3c7", "#d97706"),
  serviceCard("AWS • CloudTrail", "CloudTrail", "Audit and API history", "#dcfce7", "#16a34a"),
  serviceCard("AWS • Config", "AWS Config", "Resource inventory / rules", "#dcfce7", "#16a34a"),
  serviceCard("AWS • KMS", "KMS", "Key management", "#fee2e2", "#dc2626"),
  serviceCard("AWS • GuardDuty", "GuardDuty", "Threat detection", "#fee2e2", "#dc2626"),
  serviceCard("AWS • Organizations", "Organizations", "Multi-account governance", "#fee2e2", "#dc2626"),
  serviceCard("AWS • Transit Gateway", "Transit Gateway", "Hub-and-spoke routing", "#ede9fe", "#7c3aed"),
  serviceCard("AWS • PrivateLink", "PrivateLink", "Private service access", "#ede9fe", "#7c3aed"),
  serviceCard("AWS • Direct Connect", "Direct Connect", "Dedicated network link", "#ede9fe", "#7c3aed"),
  serviceCard("AWS • CloudFormation", "CloudFormation", "Infrastructure as code", "#dcfce7", "#16a34a"),
  serviceCard("AWS • CodeBuild", "CodeBuild", "Managed build service", "#dcfce7", "#16a34a"),
  serviceCard("AWS • CodeDeploy", "CodeDeploy", "Automated deployments", "#dcfce7", "#16a34a"),
  serviceCard("AWS • Control Tower", "Control Tower", "Landing zone governance", "#fee2e2", "#dc2626"),
];

const azurePack = [
  serviceCard("Azure • Virtual Network", "Virtual Network", "Subnets / peering", "#dbeafe", "#2563eb"),
  serviceCard("Azure • App Service", "App Service", "Web apps / APIs", "#dbeafe", "#2563eb"),
  serviceCard("Azure • Functions", "Azure Functions", "Serverless compute", "#dbeafe", "#2563eb"),
  serviceCard("Azure • AKS", "AKS", "Managed Kubernetes", "#dbeafe", "#2563eb"),
  serviceCard("Azure • Blob Storage", "Blob Storage", "Object storage", "#dbeafe", "#2563eb"),
  serviceCard("Azure • SQL Database", "Azure SQL", "Managed relational DB", "#dbeafe", "#2563eb"),
  serviceCard("Azure • Cosmos DB", "Cosmos DB", "Globally distributed NoSQL", "#dbeafe", "#2563eb"),
  serviceCard("Azure • Service Bus", "Service Bus", "Queues / topics", "#dbeafe", "#2563eb"),
  serviceCard("Azure • Event Grid", "Event Grid", "Event routing", "#dbeafe", "#2563eb"),
  serviceCard("Azure • Front Door", "Front Door", "Global edge / WAF", "#dbeafe", "#2563eb"),
  serviceCard("Azure • Key Vault", "Key Vault", "Secrets / keys / certs", "#fee2e2", "#dc2626"),
  serviceCard("Azure • Monitor", "Azure Monitor", "Metrics / logs / alerts", "#dcfce7", "#16a34a"),
];

const gcpPack = [
  serviceCard("GCP • VPC", "VPC Network", "Subnets / routes / firewall", "#dcfce7", "#16a34a"),
  serviceCard("GCP • Cloud Run", "Cloud Run", "Serverless containers", "#dcfce7", "#16a34a"),
  serviceCard("GCP • GKE", "GKE", "Managed Kubernetes", "#dcfce7", "#16a34a"),
  serviceCard("GCP • Cloud Functions", "Cloud Functions", "Event-driven compute", "#dcfce7", "#16a34a"),
  serviceCard("GCP • Cloud Storage", "Cloud Storage", "Object storage", "#dcfce7", "#16a34a"),
  serviceCard("GCP • Cloud SQL", "Cloud SQL", "Managed relational DB", "#dcfce7", "#16a34a"),
  serviceCard("GCP • BigQuery", "BigQuery", "Analytics warehouse", "#dcfce7", "#16a34a"),
  serviceCard("GCP • Pub/Sub", "Pub/Sub", "Messaging and events", "#dcfce7", "#16a34a"),
  serviceCard("GCP • Load Balancing", "Cloud Load Balancing", "Global traffic distribution", "#dcfce7", "#16a34a"),
  serviceCard("GCP • Secret Manager", "Secret Manager", "Secrets and credentials", "#fee2e2", "#dc2626"),
  serviceCard("GCP • Cloud Armor", "Cloud Armor", "DDoS / WAF protection", "#fee2e2", "#dc2626"),
  serviceCard("GCP • Cloud Monitoring", "Cloud Monitoring", "Metrics / logs / alerts", "#dcfce7", "#16a34a"),
];

const platformPack = [
  serviceCard("Kubernetes • Namespace", "Namespace", "Workload boundary", "#dbeafe", "#2563eb"),
  serviceCard("Kubernetes • Ingress", "Ingress", "HTTP routing / TLS", "#dbeafe", "#2563eb"),
  serviceCard("Kubernetes • Service", "Service", "ClusterIP / NodePort / LB", "#dbeafe", "#2563eb"),
  serviceCard("Kubernetes • Deployment", "Deployment", "Replicas / rolling updates", "#dbeafe", "#2563eb"),
  serviceCard("Kubernetes • StatefulSet", "StatefulSet", "Stable identity / storage", "#dbeafe", "#2563eb"),
  serviceCard("Kubernetes • ConfigMap", "ConfigMap", "Non-secret configuration", "#dbeafe", "#2563eb"),
  serviceCard("Kubernetes • Secret", "Secret", "Credentials / certificates", "#fee2e2", "#dc2626"),
  serviceCard("Kubernetes • Persistent Volume", "Persistent Volume", "Durable storage", "#dbeafe", "#2563eb"),
  serviceCard("Platform • PostgreSQL", "PostgreSQL", "Relational database", "#dbeafe", "#2563eb"),
  serviceCard("Platform • Redis", "Redis", "Cache / streams", "#fee2e2", "#dc2626"),
  serviceCard("Platform • Kafka", "Kafka", "Topics / partitions / brokers", "#fef3c7", "#d97706"),
  serviceCard("Platform • Prometheus", "Prometheus", "Metrics collection", "#fee2e2", "#dc2626"),
  serviceCard("Platform • Grafana", "Grafana", "Dashboards / alerting", "#fef3c7", "#d97706"),
  serviceCard("Platform • GitHub Actions", "CI Pipeline", "Build / test / deploy", "#e5e7eb", "#4b5563"),
  serviceCard("Platform • Terraform", "Terraform", "Infrastructure as code", "#ede9fe", "#7c3aed"),
  serviceCard("Network • Firewall", "Firewall", "Policy enforcement", "#fee2e2", "#dc2626"),
  serviceCard("Network • VPN", "VPN Gateway", "Encrypted remote access", "#ede9fe", "#7c3aed"),
  serviceCard("Network • DNS", "DNS", "Name resolution", "#dbeafe", "#2563eb"),
  serviceCard("Security • Identity Provider", "Identity Provider", "OIDC / SAML / SSO", "#fee2e2", "#dc2626"),
  serviceCard("Security • Policy Engine", "Policy Engine", "Authorization / policy", "#fee2e2", "#dc2626"),
];

const starterArchitectures = [
  item("STARTER • Highly available web app", [
    T("HIGHLY AVAILABLE WEB APP", 0, 0, 600, 36, { fontSize: 18, textAlign: "left" }),
    R(0, 55, 600, 300, { strokeStyle: "dashed", strokeColor: "#9775fa", roughness: 0 }),
    T("CLOUD VPC  •  2 AVAILABILITY ZONES", 0, 55, 600, 28, { fontSize: 12, strokeColor: "#6741d9" }),
    R(20, 100, 260, 215, { strokeStyle: "dashed", strokeColor: "#69db7c", roughness: 0 }),
    T("PUBLIC SUBNET  •  AZ A", 20, 100, 260, 24, { fontSize: 10, strokeColor: "#2b8a3e" }),
    R(320, 100, 260, 215, { strokeStyle: "dashed", strokeColor: "#69db7c", roughness: 0 }),
    T("PUBLIC SUBNET  •  AZ B", 320, 100, 260, 24, { fontSize: 10, strokeColor: "#2b8a3e" }),
    serviceCard("starter-web-cdn", "CDN + WAF", "TLS / edge cache", "#ede9fe", "#7c3aed").elements.map((e) => ({ ...e, x: e.x + 205, y: e.y + 115 })),
    // Add service blocks as single geometries within the layout.
    R(190, 390, 220, 70, { backgroundColor: "#ede9fe", fillStyle: S, roughness: 0 }),
    T("Managed Database  •  Multi-AZ", 190, 390, 220, 35, { fontSize: 12 }),
    A([[300, 315], [300, 390]]), A([[160, 160], [220, 190]]), A([[440, 160], [380, 190]]),
  ].flat()),
  item("STARTER • Event-driven processing", [
    T("EVENT-DRIVEN PROCESSING", 0, 0, 600, 36, { fontSize: 18, textAlign: "left" }),
    serviceCard("starter-producer", "API / Producer", "Accepts work", "#dbeafe", "#2563eb").elements.map((e) => ({ ...e, y: e.y + 80 })),
    serviceCard("starter-event-bus", "Event Bus", "Routes by event rules", "#fef3c7", "#d97706").elements.map((e) => ({ ...e, x: e.x + 240, y: e.y + 80 })),
    serviceCard("starter-worker", "Worker Pool", "Idempotent consumers", "#dcfce7", "#16a34a").elements.map((e) => ({ ...e, x: e.x + 490, y: e.y + 80 })),
    serviceCard("starter-dlq", "Dead Letter Queue", "Retry / replay", "#fee2e2", "#dc2626").elements.map((e) => ({ ...e, x: e.x + 240, y: e.y + 260 })),
    A([[190, 120], [240, 120]]), A([[430, 120], [490, 120]]), A([[335, 162], [335, 260]]),
  ].flat()),
  item("STARTER • Kubernetes platform", [
    T("KUBERNETES APPLICATION PLATFORM", 0, 0, 650, 36, { fontSize: 18, textAlign: "left" }),
    R(0, 55, 650, 260, { strokeStyle: "dashed", strokeColor: "#2563eb", roughness: 0 }),
    T("CLUSTER", 0, 55, 650, 26, { fontSize: 12, strokeColor: "#2563eb" }),
    R(20, 95, 290, 190, { strokeStyle: "dashed", strokeColor: "#4dabf7", roughness: 0 }),
    T("NAMESPACE: FRONTEND", 20, 95, 290, 24, { fontSize: 10, strokeColor: "#1971c2" }),
    R(340, 95, 290, 190, { strokeStyle: "dashed", strokeColor: "#4dabf7", roughness: 0 }),
    T("NAMESPACE: BACKEND", 340, 95, 290, 24, { fontSize: 10, strokeColor: "#1971c2" }),
    serviceCard("starter-ingress", "Ingress", "TLS / routes", "#dbeafe", "#2563eb").elements.map((e) => ({ ...e, x: e.x + 230, y: e.y + 72 })),
    serviceCard("starter-web", "Web Deployment", "3 replicas", "#dcfce7", "#16a34a").elements.map((e) => ({ ...e, x: e.x + 50, y: e.y + 125 })),
    serviceCard("starter-api", "API Deployment", "3 replicas", "#dcfce7", "#16a34a").elements.map((e) => ({ ...e, x: e.x + 370, y: e.y + 125 })),
    serviceCard("starter-data", "Managed Data", "DB + cache", "#ede9fe", "#7c3aed").elements.map((e) => ({ ...e, x: e.x + 230, y: e.y + 350 })),
    A([[190, 40], [240, 40]]), A([[240, 82], [190, 115]]), A([[430, 157], [530, 157]]),
  ].flat()),
];

// ── Export ────────────────────────────────────────────────────────────────────

export const LIBRARY_ITEMS = [
  // Shapes
  cloud, cylinder, actor, serverRack,
  // System design — generic
  client, loadBalancer, appServer,
  dbPrimary, dbReplica, cache, messageQueue, cdn, apiGateway, microservice,
  kafkaTopic, dockerContainer, k8sPod, rateLimiter, searchIndex, objectStorage,
  // Generic cloud
  reverseProxy, nosqlDb, graphDb, timeseries,
  // AWS — Compute
  ec2, lambda, ecs, eks, fargate,
  // AWS — Storage
  s3, ebs, efs, glacier,
  // AWS — Database
  rds, dynamodb, elasticache, aurora, redshift, documentdb,
  // AWS — Networking
  alb, nlb, apiGw, cloudfront, route53, natGw, internetGw, vpc,
  // AWS — Messaging
  sqs, sns, eventbridge, kinesis,
  // AWS — Security
  iam, cognito, secretsMgr, waf,
  // AWS — Monitoring / DevOps
  cloudwatch, xray, codecommit, codepipeline,
  // Expanded provider packs
  ...awsMore, ...azurePack, ...gcpPack, ...platformPack,
  // Data structures
  array, linkedList, binaryTree, stack, queue, hashMap,
  graph, dag, twoPointers, slidingWindow, minHeap, dpTable,
  // Interview tools
  bigOTable, sdChecklist, algoApproach,
  // Templates
  systemDesignTemplate, codingTemplate, ...starterArchitectures,
];
