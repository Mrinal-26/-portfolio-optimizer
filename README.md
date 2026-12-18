# Forex Arbitrage & Portfolio Engine

A Design & Analysis of Algorithms (DAA) course project.

## The real-life problem

A small fund faces four everyday problems. Each one is solved here by an algorithm from the syllabus, written by hand.

1. **Which assets to buy.** With a fixed budget and a fixed appetite for risk, pick the assets that earn the most.
   This is a **0/1 knapsack** with two capacities.
2. **Where currency quotes disagree.** If converting USD → EUR → GBP → USD returns more than you started with, the quotes contain free money, called arbitrage.
   That loop is a **negative cycle**, found by **Bellman-Ford**. The best rate between every pair of currencies comes from **Johnson's algorithm** with a **Fibonacci heap**.
3. **Whether a price pattern repeats.** Encode each day as U (up), D (down) or F (flat), and a chart shape such as "three up days" becomes a substring search.
   **Naive, KMP, Rabin-Karp and a finite automaton** all answer it.
4. **Whether an order was altered in transit.** Orders are signed with **RSA**: modular exponentiation, extended Euclid, Miller-Rabin and Chinese-Remainder signing.
   An **LCS diff** shows exactly which characters were tampered with.

All exchange rates and prices are **sample data**: fixed sample USD values with realistic spreads, and a seeded random walk. They are not live market quotes.

| Part | Where | What it is |
|---|---|---|
| Web app | `web/` | React + TypeScript + Vite, with a Node + SQLite sign-in server. The main deliverable. |
| C++ CLI | `portfolio_optimizer.cpp` | Console version: knapsack, Bellman-Ford arbitrage, KMP and Rabin-Karp. |
| Android | `app/` (Kotlin) | Mobile portfolio optimiser (the same knapsack DP). |

---

## Screenshots

Light theme (default) — the sun/moon button in the top bar switches to the dark theme and remembers it.

| Dashboard | Arbitrage Detector: Bellman-Ford replay |
|---|---|
| ![Dashboard with stat cards and sector donut](design-review/after/light/01-dashboard-1440.png) | ![Bellman-Ford replay: travelling dot, amber active node, dist table](design-review/after/light/06b-arbitrage-playing-1440.png) |

| Pattern Scanner | Secure Orders |
|---|---|
| ![Price chart with matched windows](design-review/after/light/07-patterns-1440.png) | ![Three-step stepper and RSA keys](design-review/after/light/08-orders-1440.png) |

| Algorithm Map | Dark theme |
|---|---|
| ![Operation-count charts](design-review/after/light/09b-map-charts-1440.png) | ![Dashboard in the dark theme](design-review/after/dark/01-dashboard-1440.png) |

Every page before and after the redesign, in both themes at 1440 px and 390 px: [`design-review/baseline/`](design-review/baseline/) and [`design-review/after/`](design-review/after/). The design decisions are logged in [`design-review/00-decisions.md`](design-review/00-decisions.md).

---|---|
| ![Bellman-Ford replay with the negative cycle lit up](docs/screenshots/arbitrage-1440.png) | ![Best-rate matrix; INR to JPY is cheaper via USD](docs/screenshots/johnson-1440.png) |

| Pattern Scanner: KMP step by step | Secure Orders: tampered order caught |
|---|---|
| ![KMP pointer sliding along the U/D/F string](docs/screenshots/pattern-scanner-1440.png) | ![TAMPERED verdict with the changed character highlighted](docs/screenshots/secure-orders-1440.png) |

| Algorithm Map: operation-count charts | Mobile (390 px) |
|---|---|
| ![Naive vs KMP, Bellman-Ford vs V·E, Fibonacci heap work per op](docs/screenshots/algorithm-map-charts-1440.png) | ![Bellman-Ford step player on a phone](docs/screenshots/arbitrage-player-390.png) |

More screenshots of every page at 1440 px and 390 px are in [`docs/screenshots/`](docs/screenshots/).

---

## Feature → algorithm → syllabus unit

| Feature (page) | Algorithm | Unit | Time complexity | Code (`web/src/…`) |
|---|---|---|---|---|
| Portfolio selection (Portfolio Builder) | 0/1 knapsack DP over budget × risk | II | O(n · B · R) time and space | `engine/PortfolioOptimizer.ts` `optimize()` |
| Investment ranking (Predictive Analytics) | Merge sort | II | O(n log n) | `engine/PortfolioOptimizer.ts` `rankInvestments()` |
| Tamper highlight (Secure Orders) | Longest common subsequence (character diff) | II | O(n · m) | `engine/algorithms/lcsDiff.ts` |
| Arbitrage detection (Arbitrage Detector) | Bellman-Ford on −ln(rate), virtual super-source, cycle extraction | III | O(V · E) | `engine/algorithms/bellmanFord.ts` |
| Best conversion rates (Arbitrage Detector) | Johnson's all-pairs shortest paths | III | O(V² log V + V · E) | `engine/algorithms/johnson.ts` |
| Dijkstra's priority queue | Fibonacci heap: insert, extractMin + consolidate, decreaseKey + cut / cascading cut | V (amortized: I) | O(1) amortized insert and decreaseKey, O(log n) amortized extractMin | `engine/algorithms/fibonacciHeap.ts` |
| Chart-pattern search (Pattern Scanner) | Naive string matching | IV | O((n − m + 1) · m) | `engine/algorithms/stringMatching.ts` |
| | Knuth-Morris-Pratt (prefix function) | IV | O(n + m) | 〃 |
| | Rabin-Karp (rolling hash mod a prime) | IV | O(n + m) expected, O(n · m) worst | 〃 |
| | Finite automaton over {U, D, F} | IV | O(n) + O(m · \|Σ\|) to build | 〃 |
| Signing orders (Secure Orders) | RSA: square-and-multiply, extended Euclid, Miller-Rabin, CRT | IV | modPow O(log e) multiplications; Euclid O(log min(a, b)); Miller-Rabin O(k log³ n) | `engine/algorithms/rsa.ts` |
| Growth-rate charts (Algorithm Map) | Operation counting; potential-method amortized analysis | I | — | `engine/algorithms/analysis.ts` |

---

## Complexity analysis

### Knapsack with a risk dimension (Unit II)

```
dp[i][w][r] = maximum profit using the first i assets with total cost ≤ w and total risk ≤ r

dp[i][w][r] = max( dp[i−1][w][r],                                    skip asset i
                   dp[i−1][w − costᵢ][r − riskᵢ] + costᵢ · returnᵢ )  take asset i
```

The answer is `dp[n][B][R]`, and backtracking from `(n, B, R)` recovers the chosen set. There are (n+1)(B+1)(R+1) states, each filled in O(1), so the cost is **O(n · B · R) time and space**. The default run (8 assets, B = 65, R = 15) fills 9 × 66 × 16 = 9,504 cells.

**The bug fixed here.** The old DP maximised the sum of return *rates* but reported *profit*, and it checked the risk limit only after choosing. Profit is now the item value, and risk is a DP dimension, so a selection can never exceed the limit. The test suite checks this against a brute-force search over all 2ⁿ subsets.

### Bellman-Ford arbitrage (Unit III)

An edge i → j gets weight `−ln(rate)`, so `Π rates > 1 ⇔ Σ weights < 0`.

- **Passes.** V − 1 synchronous passes: pass k reads only pass k−1's distances, which equals the CLRS d⁽ᵏ⁾ recurrence. The algorithm exits early when a pass changes nothing.
- **Detection.** An extra V-th pass that still relaxes an edge proves a negative cycle. The cycle is recovered by walking `pred` V times and then once round the loop.
- **Cost.** O(V · E); for the 6-currency complete graph, V · E = 180. "Fair market" stops after 3 passes (90 relaxations). "Market glitch" uses all 6 and finds **USD → EUR → GBP → USD at +0.866 %**.

### Johnson's algorithm and the Fibonacci heap (Units III and V)

- **Potentials.** Bellman-Ford from an added vertex q gives h(v). If that run finds a negative cycle, Johnson's stops: shortest paths are undefined.
- **Reweighting.** `w′ = w + h(u) − h(v) ≥ 0`, then Dijkstra runs from each vertex: V × O(E + V log V), giving **O(V² log V + V·E)** in total.
- **Heap costs.** With the Fibonacci heap, decreaseKey is O(1) amortized and extractMin is O(log n) amortized. The potential is Φ = t(H) + 2·m(H), where t(H) is the number of trees and m(H) the number of marked nodes.
- **Measured.** The Algorithm Map runs a Dijkstra-like workload: total actual work divided by the number of operations stays below log₂ n for n = 16 … 4096.

### String matching (Unit IV)

| Algorithm | Preprocessing | Matching, worst case |
|---|---|---|
| Naive | — | O((n − m + 1) · m) |
| KMP | O(m), the prefix table π | O(n): the text pointer never moves back |
| Rabin-Karp | O(m) | O(n + m) expected; spurious hits are counted, and q = 13 makes them visible |
| Finite automaton | O(m · \|Σ\|) | exactly n transitions |

On the worst-case text `FFF…FU` (n = 1000) with pattern `FFFFU`, naive makes exactly (n − m + 1) · m = 4,980 comparisons. KMP makes 1,995, under the 2n bound.

### RSA (Unit IV)

- **modPow.** Square-and-multiply needs about log₂ e squarings plus one multiplication per set bit.
- **Extended Euclid.** O(log min(a, b)) steps; d = e⁻¹ mod φ(n).
- **Miller-Rabin.** 40 rounds, for an error of at most 4⁻⁴⁰.
- **CRT signing.** Two exponentiations with half-size moduli and exponents, about ¼ of the work.
  The measured speed-up grows with key size because per-call overhead matters less: about 1.7× at 256 bits, 2.4× at 512 and 3.1× at 1024 on the test machine. It varies run to run.
- **Key generation.** Generating 1024-bit keys yields to the browser every ~12 ms and reports progress, so the page never freezes.

---

## Visualisations

Every algorithm page follows the same layout: a header (the real-life problem, plus a "Unit · complexity" chip), one controls card with one primary action, then a large visualisation and the results.

- **Step player** (shared). Play/pause, step back and forward, reset, speed 0.5×, 1×, 2× or 4×, and a scrubber. Keyboard: Space plays or pauses, ← and → step, Home resets.
- **Bellman-Ford.** Every relaxation is replayed on an SVG currency graph next to a live dist/pred table. The current edge shows amber, then green if the distance improved, and the pred tree is drawn in. Afterwards the negative-cycle edges draw in sequence, in sync with the trade ledger.
- **KMP.** The pattern slides under the U/D/F text with i and j shown. Fallbacks through π highlight the prefix-table cell used, and matches are marked on the scrubber.
- **RSA.** A three-step flow (keys → sign → verify). Plain vs CRT timing is shown as bars. The received order verifies live, and **TAMPERED** highlights the changed characters.

Colours mean the same thing on every page: amber is the current step, green is profit, valid or improved, and red is a negative cycle or tampering. Under `prefers-reduced-motion` every transition is instant.

---

## How to run

### Web app

Requirements: Node.js 22.5 or newer (the sign-in server uses the built-in `node:sqlite`).

```bash
cd web
npm install
npm run dev:full            # API on :3001 + Vite dev server
# or: npm run build && npm start   # production build served on :4173
```

Sign in with the prefilled demo account (`alex@quantai.local` / `QuantAI2026`). The server creates it on startup unless `NODE_ENV=production`. You can also register your own account.

### Tests

```bash
cd web
npm test          # engine self-test: 20,133 checks, about 3 s
npm run build     # tsc -b (zero errors) + production build
npm run lint
```

`npm test` runs `web/scripts/selftest.ts`. It checks that:

- the knapsack never exceeds the budget or the risk limit, and equals a brute-force search over all subsets (2,184 cases);
- Bellman-Ford finds USD → EUR → GBP → USD on "Market glitch" and nothing on "Fair market". On 200 random shocks, any 2- or 3-currency arbitrage that exists is found;
- its step log replays to the same distances, with one step per relaxation;
- Johnson's distances equal Bellman-Ford run from every source, and every reconstructed path multiplies to the reported rate;
- the Fibonacci heap extracts the true minimum under random interleaved insert, decreaseKey and extractMin, and drains in sorted order;
- all four string matchers return identical matches on every asset, threshold and pattern, and on 400 random texts. KMP's step log is consistent with its counters;
- RSA sign/verify round-trips at 256, 512 and 1024 bits, plain and CRT signatures are equal, and a tampered or one-character-changed order fails. Async key generation works too;
- the LCS diff rebuilds both strings, and the sample-backtest metrics are finite and in range.

### C++ CLI

```bash
g++ -std=c++17 -Wall -O2 -o portfolio_optimizer portfolio_optimizer.cpp
./portfolio_optimizer
```

Menu options:

- **2**: knapsack optimiser (budget × risk)
- **8**: Bellman-Ford forex arbitrage (fair, glitch or a custom 6×6 matrix)
- **9**: KMP + Rabin-Karp pattern scanner on the same seeded price strings

### Android

Open the repository root in Android Studio and run `app`. The model is `app/src/main/java/com/example/PortfolioOptimizerModel.kt`.

---

## Project layout

```
web/src/engine/
  PortfolioOptimizer.ts      knapsack DP (budget × risk), merge-sort ranking, analytics
  portfolioMetrics.ts        Sharpe, drawdown, correlation, moving averages from the sample series
  algorithms/
    bellmanFord.ts           arbitrage detection, step log, cycle extraction, trade simulation
    johnson.ts               Johnson's APSP + Dijkstra on a Fibonacci heap
    fibonacciHeap.ts         Fibonacci heap with link / cut / cascading-cut counters
    stringMatching.ts        naive, KMP (with step log), Rabin-Karp, finite automaton
    rsa.ts                   BigInt RSA: modPow, ext. Euclid, Miller-Rabin, CRT, async keygen
    lcsDiff.ts               LCS character diff for the tamper highlight
    analysis.ts              Unit I operation-count experiments
    prng.ts                  mulberry32 seeded PRNG, Box-Muller
  data/forex.ts, data/priceSeries.ts   sample rates, spreads, presets; seeded random walk + U/D/F encoding
web/src/components/
  algo/shared.tsx            PageHeader, StepPlayer, GraphView, LineChart, LongNumber, …
  algo/useStepPlayer.ts      step-player state, rAF playback, keyboard controls
  ArbitragePage.tsx  PatternScannerPage.tsx  SecureOrdersPage.tsx  AlgorithmMapPage.tsx
web/scripts/selftest.ts      engine test suite (npm test)
docs/screenshots/            screenshots used above
```
