import { distance, point, town, WIDTH, HEIGHT, type Region, type Point } from '../data/townMap';

function inside(p: Point, polygon: number[]) {
  let hit = false;
  for (let i = 0, j = polygon.length - 2; i < polygon.length; j = i, i += 2) {
    const x1 = polygon[i],
      y1 = polygon[i + 1],
      x2 = polygon[j],
      y2 = polygon[j + 1];
    if (y1 > p.y !== y2 > p.y && p.x < ((x2 - x1) * (p.y - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
}
export function walkable(region: Region, p: Point) {
  const area = town[region];
  return area.walk.some((poly) => inside(p, poly)) && !area.holes?.some((poly) => inside(p, poly));
}

const stride = 16;
const cols = Math.ceil(WIDTH / stride),
  rows = Math.ceil(HEIGHT / stride);
const cell = (i: number) => point((i % cols) * stride, Math.floor(i / cols) * stride);
const graphs = new Map<Region, number[][]>();
const offsets = [1, -1, cols, -cols, cols - 1, cols + 1, -cols + 1, -cols - 1];

export function clearWay(region: Region, a: Point, b: Point) {
  const steps = Math.ceil(distance(a, b) / 4);
  for (let i = 1; i < steps; i++) {
    if (!walkable(region, point(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps)))
      return false;
  }
  return walkable(region, b);
}

function streetGraph(region: Region) {
  const existing = graphs.get(region);
  if (existing) return existing;
  const cells = Array.from({ length: rows * cols }, (_, i) => walkable(region, cell(i)));
  const graph = cells.map((open, i) =>
    open ? offsets.map((diff) => i + diff).filter((n) => cells[n] && clearWay(region, cell(i), cell(n))) : [],
  );
  graphs.set(region, graph);
  return graph;
}

function closestCell(graph: number[][], target: Point) {
  let best = Infinity,
    index = -1;
  for (let i = 0; i < graph.length; i++) {
    if (!graph[i].length) continue;
    const v = cell(i);
    const d = (v.x - target.x) ** 2 + (v.y - target.y) ** 2;
    if (d < best) {
      index = i;
      best = d;
    }
  }
  return index;
}

/** Use a visibility shortcut on open ground. Pull the grid path taut around corners. */
export function route(region: Region, from: Point, target: Point): Point[] {
  if (clearWay(region, from, target)) return [target];
  const graph = streetGraph(region);
  const first = closestCell(graph, from),
    last = closestCell(graph, target);
  if (first < 0 || last < 0) return [];
  const previous = new Int32Array(graph.length).fill(-1);
  const queue = [first];
  previous[first] = first;
  for (let n = 0; n < queue.length && previous[last] < 0; n++) {
    const i = queue[n];
    for (const next of graph[i]) {
      if (previous[next] >= 0) continue;
      previous[next] = i;
      queue.push(next);
    }
  }
  if (previous[last] < 0) return [];
  const raw = clearWay(region, cell(last), target) ? [target] : [];
  for (let i = last; i !== first; i = previous[i]) raw.push(cell(i));
  raw.push(cell(first));
  const path: Point[] = [];
  let start = from;
  while (raw.length) {
    const index = raw.findIndex((p) => clearWay(region, start, p));
    if (index < 0) return [];
    start = raw[index];
    path.push(start);
    raw.length = index;
  }
  return path;
}

export function step(region: Region, p: Point, dx: number, dy: number) {
  const next = point(p.x + dx, p.y + dy);
  if (clearWay(region, p, next)) return next;
  // Slide along kerbs even if the stick is pushing into a diagonal wall.
  for (const a of [0.45, -0.45, 0.92, -0.92, 1.3, -1.3]) {
    const k = Math.cos(a),
      c = Math.sin(a);
    const edge = point(p.x + (dx * k - dy * c) * k, p.y + (dy * k + dx * c) * k);
    if (clearWay(region, p, edge)) return edge;
  }
  return p;
}
