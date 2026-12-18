/**
 * Johnson's all-pairs shortest paths (Unit III) on the -ln(rate) currency graph.
 *
 *  1. Add a new vertex q with a 0-weight edge q -> v for every v.
 *  2. Bellman-Ford from q gives potentials h(v) = δ(q, v). A negative cycle => stop:
 *     all-pairs shortest paths are undefined (you could loop forever and gain).
 *  3. Reweight: w'(u, v) = w(u, v) + h(u) - h(v) >= 0  (triangle inequality on h).
 *  4. Dijkstra from every vertex with a Fibonacci-heap priority queue (decreaseKey = O(1) amortized).
 *  5. Undo the reweighting: d(u, v) = d'(u, v) - h(u) + h(v); best rate = exp(-d(u, v)).
 *
 * Complexity: O(V·E) for Bellman-Ford + V × O(E + V log V) for Dijkstra = O(V² log V + V·E).
 */
import { bellmanFord, rateMatrixToEdges, EPS } from './bellmanFord.ts';
import type { Edge, BellmanFordResult } from './bellmanFord.ts';
import { FibonacciHeap } from './fibonacciHeap.ts';
import type { FibNode, FibHeapStats } from './fibonacciHeap.ts';

export interface DijkstraResult {
  dist: number[];
  pred: number[];
  relaxations: number;
}

/** Dijkstra from s on non-negative weights, using a Fibonacci heap (CLRS style: insert all). */
export function dijkstraFib(V: number, adj: Edge[][], s: number, heap: FibonacciHeap<number>): DijkstraResult {
  const dist = new Array<number>(V).fill(Infinity);
  const pred = new Array<number>(V).fill(-1);
  const done = new Array<boolean>(V).fill(false);
  const nodes: FibNode<number>[] = new Array(V);
  dist[s] = 0;
  for (let v = 0; v < V; v++) nodes[v] = heap.insert(dist[v], v);

  let relaxations = 0;
  while (!heap.isEmpty()) {
    const uNode = heap.extractMin()!;
    const u = uNode.value;
    if (dist[u] === Infinity) {
      // Remaining vertices are unreachable; drain the heap.
      while (!heap.isEmpty()) heap.extractMin();
      break;
    }
    done[u] = true;
    for (const e of adj[u]) {
      relaxations++;
      const v = e.to;
      if (done[v]) continue;
      const nd = dist[u] + e.weight;
      if (nd < dist[v] - EPS) {
        dist[v] = nd;
        pred[v] = u;
        heap.decreaseKey(nodes[v], nd);
      }
    }
  }
  return { dist, pred, relaxations };
}

export interface JohnsonResult {
  ok: boolean;
  /** Set when step 2 found a negative cycle (forward order). */
  negativeCycle: number[] | null;
  reason?: string;
  /** h(v) potentials from Bellman-Ford on the augmented graph. */
  h: number[];
  /** dist[u][v] = shortest -ln path weight. */
  dist: number[][];
  /** bestRate[u][v] = exp(-dist[u][v]) = best achievable conversion rate u -> v. */
  bestRate: number[][];
  /** pred[u][v] = predecessor of v on the best path from u. */
  pred: number[][];
  /** Reweighted edge list (w' >= 0). */
  reweighted: Edge[];
  clampedEdges: number;
  bellmanFord: BellmanFordResult;
  heapStats: FibHeapStats;
  dijkstraRelaxations: number;
}

export function johnsonFromRates(rates: number[][]): JohnsonResult {
  return johnson(rates.length, rateMatrixToEdges(rates));
}

export function johnson(V: number, edges: Edge[]): JohnsonResult {
  // Step 1 — augmented graph G' with vertex q = V.
  const q = V;
  const augmented: Edge[] = [...edges];
  for (let v = 0; v < V; v++) augmented.push({ from: q, to: v, weight: 0 });

  // Step 2 — Bellman-Ford from q.
  const bf = bellmanFord(V + 1, augmented, q);
  const emptyStats: FibHeapStats = {
    inserts: 0, extractMins: 0, decreaseKeys: 0, links: 0, cuts: 0, cascadingCuts: 0, actualWork: 0, maxRootListScanned: 0,
  };
  if (bf.negativeCycle) {
    return {
      ok: false,
      negativeCycle: bf.negativeCycle,
      reason:
        'The graph contains a negative-weight cycle (an arbitrage loop). Going round it again always lowers the path weight, ' +
        'so shortest paths have no minimum, and all-pairs shortest paths are undefined. Johnson\'s stops after Bellman-Ford.',
      h: bf.dist.slice(0, V),
      dist: [],
      bestRate: [],
      pred: [],
      reweighted: [],
      clampedEdges: 0,
      bellmanFord: bf,
      heapStats: emptyStats,
      dijkstraRelaxations: 0,
    };
  }
  const h = bf.dist.slice(0, V);

  // Step 3 — reweight to non-negative weights.
  let clampedEdges = 0;
  const reweighted: Edge[] = edges.map(e => {
    let w = e.weight + h[e.from] - h[e.to];
    if (w < 0) {
      // Only float noise can make this negative (h satisfies the triangle inequality).
      clampedEdges++;
      w = 0;
    }
    return { from: e.from, to: e.to, weight: w };
  });
  const adj: Edge[][] = Array.from({ length: V }, () => []);
  for (const e of reweighted) adj[e.from].push(e);

  // Step 4 — Dijkstra from every vertex; one heap instance so stats accumulate across all runs.
  const heap = new FibonacciHeap<number>();
  const dist: number[][] = [];
  const bestRate: number[][] = [];
  const pred: number[][] = [];
  let dijkstraRelaxations = 0;
  for (let u = 0; u < V; u++) {
    const d = dijkstraFib(V, adj, u, heap);
    dijkstraRelaxations += d.relaxations;
    // Step 5 — undo the reweighting.
    const row = d.dist.map((dp, v) => (dp === Infinity ? Infinity : dp - h[u] + h[v]));
    dist.push(row);
    bestRate.push(row.map(x => (x === Infinity ? 0 : Math.exp(-x))));
    pred.push(d.pred);
  }

  return {
    ok: true,
    negativeCycle: null,
    h,
    dist,
    bestRate,
    pred,
    reweighted,
    clampedEdges,
    bellmanFord: bf,
    heapStats: { ...heap.stats },
    dijkstraRelaxations,
  };
}

/** Reconstruct the vertex path u -> ... -> v from a Johnson pred matrix. */
export function reconstructPath(pred: number[][], u: number, v: number): number[] {
  if (u === v) return [u];
  const path: number[] = [];
  let x = v;
  let guard = 0;
  while (x !== -1 && x !== u && guard++ <= pred.length) {
    path.push(x);
    x = pred[u][x];
  }
  if (x !== u) return [];
  path.push(u);
  return path.reverse();
}
