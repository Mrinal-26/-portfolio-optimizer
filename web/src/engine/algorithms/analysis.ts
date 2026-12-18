/**
 * Unit I — empirical growth-rate analysis using OPERATION COUNTS (not wall-clock time),
 * so results are machine-independent and line up with the asymptotic bounds.
 */
import { naiveMatch, kmpMatch } from './stringMatching.ts';
import { bellmanFord, rateMatrixToEdges } from './bellmanFord.ts';
import { FibonacciHeap } from './fibonacciHeap.ts';
import type { FibNode } from './fibonacciHeap.ts';
import { mulberry32 } from './prng.ts';
import { randomFairRates } from '../data/forex.ts';

export interface StringGrowthPoint {
  n: number;
  naive: number;
  kmp: number;
  /** (n - m + 1) · m — naive worst-case bound */
  naiveBound: number;
  /** 2n — KMP bound on matching comparisons */
  kmpBound: number;
}

/** Worst case for naive matching: T = "FFF…FU", P = "FFFFU". Every shift compares m chars. */
export function stringMatchingGrowth(pattern = 'FFFFU', sizes = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]): StringGrowthPoint[] {
  const m = pattern.length;
  return sizes.map(n => {
    const T = 'F'.repeat(n - 1) + 'U';
    return {
      n,
      naive: naiveMatch(T, pattern).comparisons,
      kmp: kmpMatch(T, pattern).comparisons,
      naiveBound: (n - m + 1) * m,
      kmpBound: 2 * n,
    };
  });
}

export interface BellmanFordGrowthPoint {
  V: number;
  E: number;
  VE: number;
  relaxations: number;
  passes: number;
}

/** Bellman-Ford relaxations on random arbitrage-free rate graphs of 5–40 currencies. */
export function bellmanFordGrowth(sizes = [5, 10, 15, 20, 25, 30, 35, 40], seed = 7): BellmanFordGrowthPoint[] {
  return sizes.map((V, i) => {
    const edges = rateMatrixToEdges(randomFairRates(V, seed + i * 101));
    const r = bellmanFord(V, edges);
    return { V, E: edges.length, VE: V * edges.length, relaxations: r.relaxations, passes: r.passes };
  });
}

export interface FibGrowthPoint {
  n: number;
  operations: number;
  actualWork: number;
  workPerOp: number;
  log2n: number;
  links: number;
  cuts: number;
  cascadingCuts: number;
}

/**
 * Dijkstra-like workload on n keys: n inserts, then n extractMins, each followed by a few
 * decreaseKeys on random remaining nodes. Reports total actual work / number of operations.
 */
export function fibonacciHeapGrowth(sizes = [16, 32, 64, 128, 256, 512, 1024, 2048, 4096], seed = 11): FibGrowthPoint[] {
  return sizes.map(n => {
    const rand = mulberry32(seed + n);
    const heap = new FibonacciHeap<number>();
    const pool: FibNode<number>[] = [];
    const slot = new Map<FibNode<number>, number>();
    for (let i = 0; i < n; i++) {
      const node = heap.insert(1000 + rand() * 1000, i);
      slot.set(node, pool.length);
      pool.push(node);
    }
    while (!heap.isEmpty()) {
      const x = heap.extractMin()!;
      // O(1) swap-remove of x from the pool of live nodes
      const idx = slot.get(x)!;
      const last = pool.pop()!;
      if (last !== x) {
        pool[idx] = last;
        slot.set(last, idx);
      }
      slot.delete(x);
      for (let k = 0; k < 3 && pool.length > 0; k++) {
        const node = pool[Math.floor(rand() * pool.length)];
        heap.decreaseKey(node, node.key - rand() * 50);
      }
    }
    const s = heap.stats;
    const operations = s.inserts + s.extractMins + s.decreaseKeys;
    return {
      n,
      operations,
      actualWork: s.actualWork,
      workPerOp: s.actualWork / operations,
      log2n: Math.log2(n),
      links: s.links,
      cuts: s.cuts,
      cascadingCuts: s.cascadingCuts,
    };
  });
}
