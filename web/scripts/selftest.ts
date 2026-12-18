/**
 * Engine self-test. Run from /web with:   npm test
 * (= node --experimental-strip-types scripts/selftest.ts)
 *
 * Checks:
 *  - knapsack never exceeds the budget or the risk limit, and matches brute force (2^n subsets)
 *  - Bellman-Ford finds the glitch cycle USD→EUR→GBP→USD and nothing on "Fair market"
 *  - Johnson's agrees with Bellman-Ford run from each source
 *  - Fibonacci heap extracts in sorted order under random decreaseKeys
 *  - naive / KMP / Rabin-Karp / finite automaton return identical matches
 *  - RSA sign/verify round-trips, plain == CRT signature, tampered message fails
 */
import { PortfolioOptimizerEngine } from '../src/engine/PortfolioOptimizer.ts';
import type { Asset } from '../src/engine/types.ts';
import { bellmanFord, detectArbitrage, rateMatrixToEdges } from '../src/engine/algorithms/bellmanFord.ts';
import { johnson, johnsonFromRates, reconstructPath } from '../src/engine/algorithms/johnson.ts';
import { FibonacciHeap } from '../src/engine/algorithms/fibonacciHeap.ts';
import type { FibNode } from '../src/engine/algorithms/fibonacciHeap.ts';
import { naiveMatch, kmpMatch, rabinKarpMatch, automatonMatch } from '../src/engine/algorithms/stringMatching.ts';
import {
  modPow, extendedGcd, millerRabin, generateKeys, generateKeysAsync, hashMessage, signPlain, signCRT, verify, benchmarkSigning,
} from '../src/engine/algorithms/rsa.ts';
import { lcsDiff } from '../src/engine/algorithms/lcsDiff.ts';
import { computePortfolioMetrics } from '../src/engine/portfolioMetrics.ts';
import type { KeySize } from '../src/engine/algorithms/rsa.ts';
import { mulberry32 } from '../src/engine/algorithms/prng.ts';
import { CURRENCIES, fairMarketRates, marketGlitchRates, randomShockRates, randomFairRates } from '../src/engine/data/forex.ts';
import { generatePriceSeries, encodeMoves, PATTERN_PRESETS } from '../src/engine/data/priceSeries.ts';
import { stringMatchingGrowth, bellmanFordGrowth, fibonacciHeapGrowth } from '../src/engine/algorithms/analysis.ts';

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}
function section(title: string): void {
  console.log(`\n▶ ${title}`);
}

// ── 1. Knapsack ──────────────────────────────────────────────
section('Knapsack DP (budget × risk)');
{
  const base = PortfolioOptimizerEngine.getInitialDataset();
  const datasets: Asset[][] = [base];
  const rand = mulberry32(99);
  for (let k = 0; k < 25; k++) {
    datasets.push(
      Array.from({ length: 4 + Math.floor(rand() * 7) }, (_, i) => ({
        name: `A${k}-${i}`,
        sector: ['Technology', 'Banking', 'Healthcare', 'Energy'][i % 4],
        cost: 1 + Math.floor(rand() * 40),
        historicalReturns: [0, 0, 0, 0, 0],
        expectedReturn: rand() * 0.6 - 0.1,
        risk: 1 + Math.floor(rand() * 9),
        liquidity: 1 + Math.floor(rand() * 10),
      })),
    );
  }
  let cases = 0;
  for (const ds of datasets) {
    for (const budget of [0, 10, 25, 50, 65, 80, 120]) {
      for (const riskLimit of [0, 3, 8, 10, 15, 25]) {
        for (const minLiq of [1, 6]) {
          cases++;
          const res = PortfolioOptimizerEngine.optimize(ds, budget, riskLimit, minLiq);
          const spent = res.selectedAssets.reduce((s, a) => s + a.cost, 0);
          const risk = res.selectedAssets.reduce((s, a) => s + a.risk, 0);
          check(`budget respected (${budget})`, spent <= budget, `spent ${spent}`);
          check(`risk respected (${riskLimit})`, risk <= riskLimit, `risk ${risk}`);
          check('isRiskCeilingExceeded false', !res.isRiskCeilingExceeded);
          check('liquidity filter', res.selectedAssets.every(a => a.liquidity >= minLiq));

          // Brute force over all subsets of the liquidity-filtered assets
          const f = ds.filter(a => a.liquidity >= minLiq);
          let best = 0;
          for (let mask = 0; mask < 1 << f.length; mask++) {
            let c = 0, r = 0, p = 0;
            for (let i = 0; i < f.length; i++) {
              if (mask & (1 << i)) {
                c += f[i].cost; r += f[i].risk; p += f[i].expectedReturn * f[i].cost;
              }
            }
            if (c <= budget && r <= riskLimit && p > best) best = p;
          }
          check('DP profit = brute-force optimum', Math.abs(res.totalExpectedReturnsSum - best) < 1e-9,
            `dp ${res.totalExpectedReturnsSum} vs bf ${best}`);
        }
      }
    }
  }
  // Fractional / NaN budgets must not crash
  check('fractional budget ok', PortfolioOptimizerEngine.optimize(base, 65.7, 15, 6).spentBudget <= 65);
  check('NaN budget ok', PortfolioOptimizerEngine.optimize(base, NaN, 15, 6).selectedAssets.length === 0);
  const def = PortfolioOptimizerEngine.optimize(base, 65, 15, 6);
  console.log(`  ${cases} constraint combinations checked against brute force.`);
  console.log(`  Default (B=65, R=15, L=6): ${def.selectedAssets.map(a => a.name.match(/\((\w+)\)/)?.[1]).join(', ')}` +
    ` | spent ${def.spentBudget} | risk ${def.totalRisk} | profit ${def.totalExpectedReturnsSum.toFixed(3)}`);
}

// ── 2. Bellman-Ford arbitrage ────────────────────────────────
section('Bellman-Ford arbitrage detection');
{
  const fair = detectArbitrage(fairMarketRates());
  check('fair market: no cycle', fair.cycle === null);
  console.log(`  Fair market: no cycle, ${fair.passes} passes, ${fair.relaxations} relaxations, trace [${fair.trace.join(', ')}]`);

  const glitch = detectArbitrage(marketGlitchRates());
  const names = glitch.cycle?.map(i => CURRENCIES[i]).join('→');
  check('glitch: cycle found', glitch.cycle !== null);
  check('glitch: cycle is USD→EUR→GBP', names === 'USD→EUR→GBP', `got ${names}`);
  check('glitch: profit > 0', glitch.profit > 0);
  console.log(`  Glitch: ${names}→USD  profit ${(glitch.profit * 100).toFixed(4)}%  passes ${glitch.passes}  relaxations ${glitch.relaxations}`);

  for (let seed = 1; seed <= 200; seed++) {
    const rates = randomShockRates(seed);
    const r = detectArbitrage(rates);
    if (r.cycle) check(`shock ${seed}: reported cycle is profitable`, r.profit > 0, `${r.profit}`);
    // Brute-force: does any 2- or 3-cycle exist? If so BF must find some cycle.
    let any = false;
    const n = rates.length;
    for (let a = 0; a < n && !any; a++)
      for (let b = 0; b < n && !any; b++) {
        if (a === b) continue;
        if (rates[a][b] * rates[b][a] > 1 + 1e-12) any = true;
        for (let c = 0; c < n && !any; c++)
          if (c !== a && c !== b && rates[a][b] * rates[b][c] * rates[c][a] > 1 + 1e-12) any = true;
      }
    if (any) check(`shock ${seed}: short cycle exists ⇒ BF finds one`, r.cycle !== null);
  }
  for (let seed = 1; seed <= 30; seed++) {
    check(`random fair ${seed}: no cycle`, detectArbitrage(randomFairRates(5 + (seed % 36), seed)).cycle === null);
  }
}

// ── 3. Fibonacci heap ────────────────────────────────────────
section('Fibonacci heap');
{
  for (let trial = 0; trial < 30; trial++) {
    const rand = mulberry32(1000 + trial);
    const heap = new FibonacciHeap<number>();
    const nodes: FibNode<number>[] = [];
    const keys = new Map<number, number>();
    const N = 50 + Math.floor(rand() * 400);
    for (let i = 0; i < N; i++) {
      const k = Math.floor(rand() * 10000);
      nodes.push(heap.insert(k, i));
      keys.set(i, k);
    }
    const extracted: number[] = [];
    let ok = true;
    while (!heap.isEmpty()) {
      const expectedMin = Math.min(...keys.values());
      const x = heap.extractMin()!;
      if (x.key !== expectedMin) ok = false;
      extracted.push(x.key);
      keys.delete(x.value);
      // random decreaseKeys on live nodes
      const live = [...keys.keys()];
      for (let k = 0; k < 4 && live.length; k++) {
        const id = live[Math.floor(rand() * live.length)];
        const nk = keys.get(id)! - Math.floor(rand() * 500);
        heap.decreaseKey(nodes[id], nk);
        keys.set(id, nk);
      }
    }
    check(`trial ${trial}: extractMin always returns the true minimum`, ok);
    check(`trial ${trial}: heap size bookkeeping`, extracted.length === N && heap.size === 0);
  }
  check('amortized: work per op stays below log2 n', fibonacciHeapGrowth().every(p => p.workPerOp < p.log2n));
  const g = fibonacciHeapGrowth([64, 1024]);
  console.log(`  work/op: n=64 → ${g[0].workPerOp.toFixed(2)} (log2 n = 6); n=1024 → ${g[1].workPerOp.toFixed(2)} (log2 n = 10)`);
}

// ── 4. Johnson vs Bellman-Ford ───────────────────────────────
section("Johnson's all-pairs shortest paths");
{
  const graphs: [string, number[][]][] = [['fair market', fairMarketRates()]];
  for (let s = 1; s <= 15; s++) graphs.push([`random fair ${s}`, randomFairRates(4 + s, s * 13)]);
  for (const [label, rates] of graphs) {
    const J = johnsonFromRates(rates);
    check(`${label}: Johnson ok`, J.ok);
    const n = rates.length;
    const edges = rateMatrixToEdges(rates);
    let maxErr = 0;
    for (let s = 0; s < n; s++) {
      const bf = bellmanFord(n, edges, s);
      for (let v = 0; v < n; v++) maxErr = Math.max(maxErr, Math.abs(bf.dist[v] - J.dist[s][v]));
    }
    check(`${label}: Johnson == Bellman-Ford from every source`, maxErr < 1e-9, `max err ${maxErr}`);
    // Every path reconstructs to the same product of rates
    for (let u = 0; u < n; u++)
      for (let v = 0; v < n; v++) {
        const path = reconstructPath(J.pred, u, v);
        let prod = 1;
        for (let k = 0; k + 1 < path.length; k++) prod *= rates[path[k]][path[k + 1]];
        if (Math.abs(prod - J.bestRate[u][v]) > 1e-9 * Math.max(1, J.bestRate[u][v])) {
          check(`${label}: path ${u}->${v} product`, false, `${prod} vs ${J.bestRate[u][v]}`);
        }
      }
  }
  const fair = johnsonFromRates(fairMarketRates());
  const inr = CURRENCIES.indexOf('INR');
  const jpy = CURRENCIES.indexOf('JPY');
  const path = reconstructPath(fair.pred, inr, jpy).map(i => CURRENCIES[i]).join('→');
  const direct = fairMarketRates()[inr][jpy];
  check('INR→JPY: indirect beats direct', fair.bestRate[inr][jpy] > direct);
  check('INR→JPY goes via USD', path === 'INR→USD→JPY', path);
  console.log(`  INR→JPY direct ${direct.toFixed(5)} vs best ${fair.bestRate[inr][jpy].toFixed(5)} via ${path}`);
  console.log(`  heap: ${fair.heapStats.inserts} inserts, ${fair.heapStats.extractMins} extractMins, ` +
    `${fair.heapStats.decreaseKeys} decreaseKeys, ${fair.heapStats.links} links, ${fair.heapStats.cuts} cuts, ` +
    `${fair.heapStats.cascadingCuts} cascading cuts`);

  const g = johnsonFromRates(marketGlitchRates());
  check('glitch: Johnson refuses', !g.ok && g.negativeCycle !== null);
  // generic graph with negative edges but no negative cycle
  const J2 = johnson(4, [
    { from: 0, to: 1, weight: 3 }, { from: 1, to: 2, weight: -2 }, { from: 0, to: 2, weight: 4 },
    { from: 2, to: 3, weight: 2 }, { from: 3, to: 1, weight: 1 },
  ]);
  check('negative edges, no cycle: d(0,3) = 3', J2.ok && Math.abs(J2.dist[0][3] - 3) < 1e-12);
}

// ── 5. String matching ───────────────────────────────────────
section('String matching (naive / KMP / Rabin-Karp / automaton)');
{
  const assets = PortfolioOptimizerEngine.getInitialDataset();
  const rand = mulberry32(5);
  const patterns = [...PATTERN_PRESETS.map(p => p.pattern), 'U', 'F', 'FFFFU', 'UDUDUD', 'DDDD'];
  for (let i = 0; i < 40; i++) {
    const len = 1 + Math.floor(rand() * 7);
    patterns.push(Array.from({ length: len }, () => 'UDF'[Math.floor(rand() * 3)]).join(''));
  }
  let runs = 0;
  let spurious = 0;
  for (const a of assets) {
    const series = generatePriceSeries(a);
    check(`${a.name}: 750 prices`, series.prices.length === 750);
    for (const thr of [0.001, 0.005, 0.01, 0.02]) {
      const T = encodeMoves(series.returns, thr);
      for (const P of patterns) {
        runs++;
        const nv = naiveMatch(T, P).positions.join(',');
        const kmp = kmpMatch(T, P).positions.join(',');
        const rk = rabinKarpMatch(T, P);
        const fa = automatonMatch(T, P).positions.join(',');
        spurious += rk.spuriousHits;
        check(`${P} @${thr}: KMP == naive`, kmp === nv);
        check(`${P} @${thr}: RK == naive`, rk.positions.join(',') === nv);
        check(`${P} @${thr}: FA == naive`, fa === nv);
        check(`${P}: RK q=1000003 == naive`, rabinKarpMatch(T, P, 1000003).positions.join(',') === nv);
      }
    }
  }
  check('worst case: naive is n·m-ish, KMP linear', (() => {
    const g = stringMatchingGrowth();
    const last = g[g.length - 1];
    return last.naive === last.naiveBound && last.kmp <= last.kmpBound;
  })());
  check('overlapping matches: "UU" in "UUUU" = 0,1,2', kmpMatch('UUUU', 'UU').positions.join(',') === '0,1,2');
  console.log(`  ${runs} (asset, threshold, pattern) runs agree; Rabin-Karp q=13 spurious hits total: ${spurious}`);
}

// ── 6. RSA ───────────────────────────────────────────────────
section('RSA signatures');
{
  check('modPow small', modPow(4n, 13n, 497n) === 445n);
  check('modPow vs naive', (() => {
    for (let b = 0n; b < 20n; b++) for (let e = 0n; e < 20n; e++) {
      let naive = 1n;
      for (let i = 0n; i < e; i++) naive = (naive * b) % 23n;
      if (modPow(b, e, 23n) !== naive) return false;
    }
    return true;
  })());
  const eg = extendedGcd(99n, 78n);
  check('extendedGcd(99,78) = 3 = 99·(-11) + 78·14', eg.d === 3n && eg.x === -11n && eg.y === 14n);
  check('Miller-Rabin: primes', [2n, 3n, 97n, 7919n, 2n ** 61n - 1n].every(p => millerRabin(p)));
  check('Miller-Rabin: composites/Carmichael', [1n, 4n, 561n, 1105n, 8911n, 2n ** 61n + 1n].every(c => !millerRabin(c)));

  const order = 'BUY 100 Apple Inc. (AAPL) @ 182.50';
  for (const bits of [256, 512, 1024] as KeySize[]) {
    const key = generateKeys(bits);
    check(`${bits}: n has ${bits} bits`, key.n.toString(2).length === bits);
    check(`${bits}: e·d ≡ 1 (mod φ)`, (key.e * key.d) % key.phi === 1n);
    check(`${bits}: q·qInv ≡ 1 (mod p)`, (key.q * key.qInv) % key.p === 1n);
    const h = await hashMessage(order, key.n);
    const s1 = signPlain(h, key);
    const s2 = signCRT(h, key);
    check(`${bits}: plain == CRT`, s1 === s2);
    check(`${bits}: verify ok`, verify(s1, h, key));
    const tampered = await hashMessage(order.replace('100', '900'), key.n);
    check(`${bits}: tampered fails`, !verify(s1, tampered, key));
    const oneChar = await hashMessage(order.slice(0, -1) + '1', key.n);
    check(`${bits}: single char change fails`, !verify(s1, oneChar, key));
    const runs = bits === 1024 ? 50 : 200;
    const b = benchmarkSigning(h, key, runs);
    console.log(`  ${bits}-bit: keygen ${key.generationMs.toFixed(0)} ms (${key.primeStats.candidates} candidates), ` +
      `sign ×${runs}: plain ${b.plainMs.toFixed(1)} ms, CRT ${b.crtMs.toFixed(1)} ms, speed-up ${b.speedup.toFixed(2)}×`);
  }
}

// ── 7. Analysis series sanity ───────────────────────────────
section('Unit I analysis series');
{
  const bf = bellmanFordGrowth();
  check('BF relaxations <= V·E', bf.every(p => p.relaxations <= p.VE));
  console.log('  ' + bf.map(p => `V=${p.V}: ${p.relaxations}/${p.VE} (${p.passes} passes)`).join(' | '));
}

// ── 8. Step logs, random texts, interleaved heap ops, LCS diff, async keygen, metrics ──
section('Step logs and extra coverage');
{
  // Bellman-Ford step log replays to the same distances and counts.
  for (const [label, rates] of [['fair', fairMarketRates()], ['glitch', marketGlitchRates()]] as const) {
    const r = detectArbitrage(rates);
    check(`${label}: one step per relaxation`, r.steps.length === r.relaxations);
    check(`${label}: updated steps = updates`, r.steps.filter(s => s.updated).length === r.updates);
    const dist = new Array(rates.length).fill(0);
    for (const s of r.steps) if (s.updated) dist[s.to] = s.candidate;
    check(`${label}: replayed dist == final dist`, dist.every((d, v) => Math.abs(d - r.dist[v]) < 1e-15));
    check(`${label}: detection steps only in the last pass`, r.steps.every(s => s.detection === (s.pass === rates.length)));
    check(`${label}: step.edge indexes edges`, r.steps.every(s => r.edges[s.edge].from === s.from && r.edges[s.edge].to === s.to));
  }

  // All four matchers on purely random texts; KMP step log is consistent with its counters.
  const rand = mulberry32(77);
  const rstr = (len: number) => Array.from({ length: len }, () => 'UDF'[Math.floor(rand() * 3)]).join('');
  let runs = 0;
  for (let k = 0; k < 400; k++) {
    const T = rstr(Math.floor(rand() * 300));
    const P = rstr(1 + Math.floor(rand() * 6));
    runs++;
    const nv = naiveMatch(T, P).positions.join(',');
    const kmp = kmpMatch(T, P, { recordSteps: true });
    check(`random ${k}: KMP == naive`, kmp.positions.join(',') === nv);
    check(`random ${k}: RK == naive`, rabinKarpMatch(T, P).positions.join(',') === nv);
    check(`random ${k}: FA == naive`, automatonMatch(T, P).positions.join(',') === nv);
    check(`random ${k}: KMP compare steps == comparisons`, kmp.steps.filter(s => s.kind === 'compare').length === kmp.comparisons);
    check(`random ${k}: KMP found steps == matches`, kmp.steps.filter(s => s.kind === 'found').map(s => s.i - P.length + 1).join(',') === nv);
  }
  check('empty pattern: no matches anywhere', [naiveMatch('UDF', ''), kmpMatch('UDF', ''), rabinKarpMatch('UDF', ''), automatonMatch('UDF', '')].every(r => r.positions.length === 0));
  check('pattern longer than text: no matches', [naiveMatch('UD', 'UDF'), kmpMatch('UD', 'UDF'), rabinKarpMatch('UD', 'UDF'), automatonMatch('UD', 'UDF')].every(r => r.positions.length === 0));
  console.log(`  ${runs} random texts: all four matchers agree; KMP step logs consistent`);

  // Fibonacci heap with interleaved insert / decreaseKey / extractMin, checked against a plain array.
  for (let trial = 0; trial < 40; trial++) {
    const r2 = mulberry32(5000 + trial);
    const heap = new FibonacciHeap<number>();
    const live = new Map<number, FibNode<number>>();
    let id = 0;
    let ok = true;
    for (let op = 0; op < 3000; op++) {
      const x = r2();
      if (x < 0.45 || live.size === 0) {
        live.set(id, heap.insert(Math.floor(r2() * 1e6), id));
        id++;
      } else if (x < 0.75) {
        const keys = [...live.keys()];
        const node = live.get(keys[Math.floor(r2() * keys.length)])!;
        heap.decreaseKey(node, node.key - Math.floor(r2() * 1e5));
      } else {
        const trueMin = Math.min(...[...live.values()].map(nd => nd.key));
        const out = heap.extractMin()!;
        if (out.key !== trueMin) ok = false;
        live.delete(out.value);
      }
    }
    // Drain: must come out in sorted order.
    let prev = -Infinity;
    let sorted = true;
    while (!heap.isEmpty()) {
      const out = heap.extractMin()!;
      if (out.key < prev) sorted = false;
      prev = out.key;
    }
    check(`heap trial ${trial}: every extractMin is the true minimum`, ok);
    check(`heap trial ${trial}: drains in sorted order`, sorted);
  }

  // LCS diff: parts rebuild both strings; LCS length is correct on a known pair.
  const d1 = lcsDiff('BUY 100 x AAPL', 'BUY 900 x AAPL');
  check('diff: known LCS length', d1.lcsLength === 13 && d1.changed === 1);
  for (let k = 0; k < 200; k++) {
    const a = rstr(Math.floor(rand() * 40));
    const b = rstr(Math.floor(rand() * 40));
    const d = lcsDiff(a, b);
    const ra = d.parts.filter(p => p.kind !== 'added').map(p => p.text).join('');
    const rb = d.parts.filter(p => p.kind !== 'removed').map(p => p.text).join('');
    check(`diff ${k}: rebuilds a and b`, ra === a && rb === b);
    check(`diff ${k}: same-chars = LCS length`, d.parts.filter(p => p.kind === 'same').reduce((s, p) => s + p.text.length, 0) === d.lcsLength);
  }
  check('diff: identical strings have no changes', lcsDiff('SELL 5', 'SELL 5').changed === 0);

  // Async key generation reports progress and produces a working key.
  let progressCalls = 0;
  const key = await generateKeysAsync(512, () => { progressCalls++; });
  const h = await hashMessage('SELL 5 x NVIDIA Corp (NVDA) @ 120.00 USD', key.n);
  check('async keygen: 512-bit modulus', key.n.toString(2).length === 512);
  check('async keygen: CRT = plain and verifies', signCRT(h, key) === signPlain(h, key) && verify(signCRT(h, key), h, key));
  console.log(`  async 512-bit keygen: ${key.primeStats.candidates} candidates, ${progressCalls} progress reports`);

  // Sample-backtest metrics are finite and sane.
  const sel = PortfolioOptimizerEngine.optimize(PortfolioOptimizerEngine.getInitialDataset(), 65, 15, 6).selectedAssets;
  const m = computePortfolioMetrics(sel)!;
  check('metrics: values length 750', m.values.length === 750);
  check('metrics: finite', [m.sharpe, m.annualVolatility, m.maxDrawdown, m.sma50, m.ema200].every(Number.isFinite));
  check('metrics: drawdown in [0, 1)', m.maxDrawdown >= 0 && m.maxDrawdown < 1);
  check('metrics: correlation in [-1, 1]', m.avgCorrelation !== null && Math.abs(m.avgCorrelation) <= 1);
  check('metrics: empty portfolio → null', computePortfolioMetrics([]) === null);
}

console.log(`\n${failed === 0 ? '✔' : '✘'} ${passed} checks passed, ${failed} failed`);
if (failed > 0) process.exit(1);
