import { useMemo } from 'react';
import { stringMatchingGrowth, bellmanFordGrowth, fibonacciHeapGrowth } from '../engine/algorithms/analysis';
import { CardTitle, LineChart, PageHeader } from './algo/shared';

const ROWS: { feature: string; page: string; algorithm: string; unit: string; time: string; code: string }[] = [
  { feature: 'Portfolio optimisation', page: 'Portfolio Builder', algorithm: '0/1 Knapsack DP with 2 constraints (budget × risk)', unit: 'Unit II', time: 'O(n · B · R) time & space', code: 'engine/PortfolioOptimizer.ts · optimize()' },
  { feature: 'Tamper highlight', page: 'Secure Orders', algorithm: 'Longest common subsequence (character diff)', unit: 'Unit II', time: 'O(n · m)', code: 'engine/algorithms/lcsDiff.ts' },
  { feature: 'Investment ranking', page: 'Predictive Analytics', algorithm: 'Merge sort on smart score', unit: 'Unit II', time: 'O(n log n)', code: 'engine/PortfolioOptimizer.ts · rankInvestments()' },
  { feature: 'Arbitrage detection', page: 'Arbitrage Detector', algorithm: 'Bellman-Ford, −ln(rate) weights, virtual super-source', unit: 'Unit III', time: 'O(V · E)', code: 'engine/algorithms/bellmanFord.ts' },
  { feature: 'Best conversion rates', page: 'Arbitrage Detector', algorithm: "Johnson's all-pairs (Bellman-Ford + reweighting + V × Dijkstra)", unit: 'Unit III', time: 'O(V² log V + V · E)', code: 'engine/algorithms/johnson.ts' },
  { feature: 'Dijkstra priority queue', page: 'Arbitrage Detector', algorithm: 'Fibonacci heap (insert, extractMin, decreaseKey, cascading cut)', unit: 'Unit V (amortized: Unit I)', time: 'O(1) insert / decreaseKey, O(log n) extractMin, amortized', code: 'engine/algorithms/fibonacciHeap.ts' },
  { feature: 'Chart-pattern search', page: 'Pattern Scanner', algorithm: 'Naive string matching', unit: 'Unit IV', time: 'O((n − m + 1) · m)', code: 'engine/algorithms/stringMatching.ts · naiveMatch()' },
  { feature: 'Chart-pattern search', page: 'Pattern Scanner', algorithm: 'Knuth-Morris-Pratt (prefix function)', unit: 'Unit IV', time: 'O(n + m)', code: 'engine/algorithms/stringMatching.ts · kmpMatch()' },
  { feature: 'Chart-pattern search', page: 'Pattern Scanner', algorithm: 'Rabin-Karp (rolling hash mod prime)', unit: 'Unit IV', time: 'O(n + m) expected, O(n · m) worst', code: 'engine/algorithms/stringMatching.ts · rabinKarpMatch()' },
  { feature: 'Chart-pattern search', page: 'Pattern Scanner', algorithm: 'String matching with a finite automaton', unit: 'Unit IV', time: 'O(n) match + O(m · |Σ|) build', code: 'engine/algorithms/stringMatching.ts · automatonMatch()' },
  { feature: 'Signing trade orders', page: 'Secure Orders', algorithm: 'RSA: modular exponentiation (square-and-multiply)', unit: 'Unit IV', time: 'O(log e) multiplications', code: 'engine/algorithms/rsa.ts · modPow()' },
  { feature: 'Signing trade orders', page: 'Secure Orders', algorithm: 'Extended Euclid → modular inverse (d = e⁻¹ mod φ)', unit: 'Unit IV', time: 'O(log min(a, b))', code: 'engine/algorithms/rsa.ts · extendedGcd()' },
  { feature: 'Signing trade orders', page: 'Secure Orders', algorithm: 'Miller-Rabin primality + trial division', unit: 'Unit IV', time: 'O(k · log³ n)', code: 'engine/algorithms/rsa.ts · millerRabin()' },
  { feature: 'Fast signing', page: 'Secure Orders', algorithm: 'Chinese Remainder Theorem (Garner recombination)', unit: 'Unit IV', time: '≈ 1/4 of plain signing', code: 'engine/algorithms/rsa.ts · signCRT()' },
  { feature: 'Growth-rate analysis', page: 'Algorithm Map', algorithm: 'Operation counting, asymptotic bounds, amortized (potential) analysis', unit: 'Unit I', time: '—', code: 'engine/algorithms/analysis.ts' },
];

/** "Unit III" / "Unit V (amortized: Unit I)" → 3 / 5 (first unit named). */
const unitNumber = (u: string) => ({ I: 1, II: 2, III: 3, IV: 4, V: 5 } as Record<string, number>)[u.split(' (')[0].replace('Unit ', '')];

export function AlgorithmMapPage() {
  const strings = useMemo(() => stringMatchingGrowth(), []);
  const bf = useMemo(() => bellmanFordGrowth(), []);
  const fib = useMemo(() => fibonacciHeapGrowth(), []);

  return (
    <div className="algo-page stagger">
      <PageHeader label="Algorithms · Syllabus" title="Algorithm Map" unit="Units I–V" complexity="operation counts">
        Every feature of the engine runs on an algorithm from the DAA syllabus, written by hand. The charts count operations instead of
        timing them, so the measured growth can be compared directly with each asymptotic bound.
      </PageHeader>

      <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr><th scope="col">Feature</th><th scope="col">Algorithm</th><th scope="col">Unit</th><th scope="col">Time complexity</th><th scope="col">Where in the code</th></tr>
          </thead>
          <tbody>
            {ROWS.map((r, k) => (
              <tr key={k}>
                <td>
                  <div style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="sector-dot" style={{ background: `var(--unit-${unitNumber(r.unit)})` }} aria-hidden="true" />
                    {r.feature}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>{r.page}</div>
                </td>
                <td style={{ fontSize: 13 }}>{r.algorithm}</td>
                <td><span className="unit-chip" data-unit={unitNumber(r.unit)}><b>{r.unit.split(' (')[0]}</b>{r.unit.includes('(') ? 'amortized: I' : null}</span></td>
                <td className="td-mono" style={{ fontSize: 12 }}>{r.time}</td>
                <td className="td-mono" style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>web/src/{r.code}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <h2 className="section-headline" style={{ marginTop: 8 }}>Growth measured from operation counts (Unit I)</h2>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 20 }}>
        <div className="card">
          <CardTitle title="Naive vs KMP comparisons" icon="match_case" />
          <LineChart title="Naive vs KMP comparisons"
            xLabel="text length n" yLabel="character comparisons"
            series={[
              { label: 'Naive (measured)', color: 'var(--danger)', points: strings.map(p => ({ x: p.n, y: p.naive })) },
              { label: 'KMP (measured)', color: 'var(--success)', points: strings.map(p => ({ x: p.n, y: p.kmp })) },
              { label: '2n bound', color: 'var(--ink-3)', dashed: true, points: strings.map(p => ({ x: p.n, y: p.kmpBound })) },
            ]}
          />
          <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', marginTop: 10, lineHeight: 1.6 }}>
            Worst-case text <span className="td-mono">FFF…FU</span>, pattern <span className="td-mono">FFFFU</span> (m = 5). Naive re-reads up to m characters at
            every shift: exactly (n − m + 1)·m = {strings[strings.length - 1].naive.toLocaleString('en-US')} comparisons at n = 1000, i.e. Θ(n·m).
            KMP never moves backwards in the text: {strings[strings.length - 1].kmp.toLocaleString('en-US')} comparisons, under 2n, i.e. Θ(n).
          </p>
        </div>

        <div className="card">
          <CardTitle title="Bellman-Ford relaxations vs V·E" icon="currency_exchange" />
          <LineChart title="Bellman-Ford relaxations"
            xLabel="currencies V (complete graph, E = V(V−1))" yLabel="edge relaxations"
            series={[
              { label: 'V·E (no early exit)', color: 'var(--ink-3)', dashed: true, points: bf.map(p => ({ x: p.V, y: p.VE })) },
              { label: 'Relaxations (measured)', color: 'var(--brand)', points: bf.map(p => ({ x: p.V, y: p.relaxations })) },
            ]}
          />
          <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', marginTop: 10, lineHeight: 1.6 }}>
            Random arbitrage-free rate graphs of 5–40 currencies. The worst case is O(V·E) = O(V³) here, but the early exit stops as
            soon as a pass changes nothing: only {bf.map(p => p.passes).join(', ')} passes were needed, because the best conversion path
            rarely uses more than a few hops. Relaxations = passes × E.
          </p>
        </div>

        <div className="card">
          <CardTitle title="Fibonacci heap: actual work per operation" icon="account_tree" />
          <LineChart title="Fibonacci heap work per operation"
            xLabel="heap size n" yLabel="work units"
            xTickFormat={x => `2^${x}`}
            series={[
              { label: 'log2 n', color: 'var(--ink-3)', dashed: true, points: fib.map(p => ({ x: p.log2n, y: p.log2n })) },
              { label: 'total actual work / operations', color: 'var(--brand)', points: fib.map(p => ({ x: p.log2n, y: p.workPerOp })) },
            ]}
          />
          <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', marginTop: 10, lineHeight: 1.6 }}>
            Dijkstra-like workload: n inserts, n extractMins and 3 decreaseKeys after each extract ({fib[fib.length - 1].operations.toLocaleString('en-US')} operations
            at n = 4096). A single extractMin can cost Θ(n) when n inserts have left n roots, but the potential Φ = t(H) + 2·m(H) pays for it:
            the average stays below log2 n. At n = 4096: {fib[fib.length - 1].links.toLocaleString('en-US')} links,{' '}
            {fib[fib.length - 1].cuts.toLocaleString('en-US')} cuts, {fib[fib.length - 1].cascadingCuts.toLocaleString('en-US')} cascading cuts.
          </p>
        </div>
      </section>
    </div>
  );
}
