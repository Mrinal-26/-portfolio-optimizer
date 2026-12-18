/**
 * Bellman-Ford single-source shortest paths + negative-cycle detection (Unit III).
 *
 * Currency arbitrage: put an edge i -> j with weight w = -ln(rate[i][j]).
 *   rate_1 * rate_2 * ... * rate_k > 1   <=>   sum(-ln rate) < 0
 * so a profitable trading loop is exactly a NEGATIVE-WEIGHT CYCLE.
 *
 * Complexity: O(V · E) time, O(V) space. Early exit when a pass changes nothing.
 */

export const EPS = 1e-12;

export interface Edge {
  from: number;
  to: number;
  weight: number;
}

export interface BellmanFordResult {
  dist: number[];
  pred: number[];
  /** Vertices of a negative cycle in forward (trading) order, or null if none. */
  negativeCycle: number[] | null;
  /** Number of passes over the edge list, including the final detection pass if it ran. */
  passes: number;
  /** Edge relaxation attempts (each "is dist[u] + w < dist[v]?" test). */
  relaxations: number;
  /** Successful relaxations (dist[v] actually decreased). */
  updates: number;
  /** updates per pass, for the step-by-step trace. */
  trace: number[];
  /** True if the algorithm stopped before V-1 passes because a pass changed nothing. */
  earlyExit: boolean;
  /** Every relaxation attempt, in order (only when options.recordSteps is set). */
  steps: RelaxStep[];
}

/** One edge relaxation, as replayed by the visualiser. */
export interface RelaxStep {
  pass: number;
  /** True for the extra V-th pass that only checks for a negative cycle. */
  detection: boolean;
  edge: number;
  from: number;
  to: number;
  weight: number;
  /** dist[from] (from the previous pass) + weight */
  candidate: number;
  /** dist[to] just before this test */
  previous: number;
  updated: boolean;
}

/**
 * Bellman-Ford on V vertices.
 * @param source a vertex index, or undefined for a virtual super-source:
 *        every dist starts at 0, equivalent to adding a vertex s with a 0-weight edge to every
 *        vertex and relaxing those edges first. This finds a negative cycle anywhere in the graph.
 */
export function bellmanFord(V: number, edges: Edge[], source?: number, options: { recordSteps?: boolean } = {}): BellmanFordResult {
  const dist = new Array<number>(V).fill(source === undefined ? 0 : Infinity);
  const pred = new Array<number>(V).fill(-1);
  if (source !== undefined) dist[source] = 0;

  let relaxations = 0;
  let updates = 0;
  const trace: number[] = [];
  const steps: RelaxStep[] = [];
  let passes = 0;
  let earlyExit = false;

  /**
   * One synchronous pass: relax every edge against the distances from the END of the previous
   * pass, so after pass k, dist[v] = weight of the best path with at most k edges (CLRS d^(k)).
   * This makes the trace and the reported cycle independent of edge order.
   * Returns the vertices whose distance decreased.
   */
  const relaxAll = (pass: number, detection: boolean): number[] => {
    passes++;
    const prev = dist.slice();
    const relaxed: number[] = [];
    edges.forEach((e, edge) => {
      relaxations++;
      const du = prev[e.from];
      if (du === Infinity) return;
      const candidate = du + e.weight;
      const previous = dist[e.to];
      const updated = candidate < previous - EPS;
      if (updated) {
        dist[e.to] = candidate;
        pred[e.to] = e.from;
        relaxed.push(e.to);
      }
      if (options.recordSteps) {
        steps.push({ pass, detection, edge, from: e.from, to: e.to, weight: e.weight, candidate, previous, updated });
      }
    });
    trace.push(relaxed.length);
    updates += relaxed.length;
    return relaxed;
  };

  // With a super-source, the graph conceptually has V+1 vertices; the s->v edges are already
  // "relaxed" by the 0 initialisation, so V-1 further passes suffice either way.
  for (let pass = 1; pass <= V - 1; pass++) {
    if (relaxAll(pass, false).length === 0) {
      earlyExit = pass < V - 1;
      return { dist, pred, negativeCycle: null, passes, relaxations, updates, trace, earlyExit, steps };
    }
  }

  // Extra (V-th) pass: any further improvement proves a reachable negative cycle.
  const relaxed = relaxAll(V, true);
  let negativeCycle: number[] | null = null;
  for (const v of relaxed) {
    negativeCycle = extractCycle(v, pred, V);
    if (negativeCycle) break;
  }

  return { dist, pred, negativeCycle, passes, relaxations, updates, trace, earlyExit, steps };
}

/**
 * Given a vertex relaxed in the extra pass, walk pred V times — that is guaranteed to land
 * on a vertex inside the cycle — then follow pred around the cycle once.
 * pred points backwards, so the collected list is reversed to get trading order.
 */
function extractCycle(witness: number, pred: number[], V: number): number[] | null {
  let x = witness;
  for (let i = 0; i < V; i++) {
    x = pred[x];
    if (x === -1) return null;
  }
  const cycle = [x];
  let y = pred[x];
  while (y !== x) {
    if (y === -1 || cycle.length > V) return null;
    cycle.push(y);
    y = pred[y];
  }
  cycle.reverse();
  return cycle;
}

/** Convert a rate matrix into -ln(rate) edges, skipping the diagonal and unusable quotes. */
export function rateMatrixToEdges(rates: number[][]): Edge[] {
  const edges: Edge[] = [];
  const n = rates.length;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const r = rates[i][j];
      if (!(r > 0) || !Number.isFinite(r)) continue;
      edges.push({ from: i, to: j, weight: -Math.log(r) });
    }
  }
  return edges;
}

export interface ArbitrageResult extends BellmanFordResult {
  /** Cycle in trading order starting at its lowest-index currency, or null. */
  cycle: number[] | null;
  /** product of rates around the cycle - 1 (e.g. 0.0087 = +0.87%). */
  profit: number;
  edges: Edge[];
  edgeCount: number;
}

/** Run Bellman-Ford from a virtual super-source on the -ln(rate) graph. */
export function detectArbitrage(rates: number[][]): ArbitrageResult {
  // Steps are recorded for the visualiser (step.edge indexes the returned edges array).
  const edges = rateMatrixToEdges(rates);
  const res = bellmanFord(rates.length, edges, undefined, { recordSteps: true });
  let cycle = res.negativeCycle;
  let profit = 0;
  if (cycle) {
    // Rotate so the loop starts from its lowest index (USD first when it is in the loop).
    let start = 0;
    for (let i = 1; i < cycle.length; i++) if (cycle[i] < cycle[start]) start = i;
    cycle = [...cycle.slice(start), ...cycle.slice(0, start)];
    profit = cycleProduct(rates, cycle) - 1;
  }
  return { ...res, cycle, profit, edges, edgeCount: edges.length };
}

export function cycleProduct(rates: number[][], cycle: number[]): number {
  let p = 1;
  for (let i = 0; i < cycle.length; i++) {
    p *= rates[cycle[i]][cycle[(i + 1) % cycle.length]];
  }
  return p;
}

export interface TradeStep {
  from: number;
  to: number;
  rate: number;
  amountIn: number;
  amountOut: number;
}

/** Simulate converting `startAmount` units around the cycle and back to the start currency. */
export function simulateCycle(rates: number[][], cycle: number[], startAmount: number): TradeStep[] {
  const steps: TradeStep[] = [];
  let amt = startAmount;
  for (let i = 0; i < cycle.length; i++) {
    const from = cycle[i];
    const to = cycle[(i + 1) % cycle.length];
    const rate = rates[from][to];
    steps.push({ from, to, rate, amountIn: amt, amountOut: amt * rate });
    amt *= rate;
  }
  return steps;
}
