/**
 * Checks the explanatory knapsack trace (UI only) against the engine's optimize(), which stays
 * the source of truth. Kept separate from selftest.ts so the main test output stays identical.
 * Run: node --experimental-strip-types --no-warnings scripts/knapsack-trace-check.ts
 */
import { PortfolioOptimizerEngine } from '../src/engine/PortfolioOptimizer.ts';
import { knapsackTrace } from '../src/engine/algorithms/knapsackTrace.ts';

const base = PortfolioOptimizerEngine.getInitialDataset();
let cases = 0;
let failed = 0;
for (const budget of [0, 10, 30, 65, 80, 120, 200]) {
  for (const risk of [0, 5, 10, 15, 25, 30]) {
    for (const liq of [1, 4, 6, 8]) {
      cases++;
      const opt = PortfolioOptimizerEngine.optimize(base, budget, risk, liq);
      const tr = knapsackTrace(base, budget, risk, liq);
      const optNames = opt.selectedAssets.map(a => a.name).join('|');
      const trNames = tr ? tr.chosen.join('|') : '';
      const topValue = tr ? tr.slice[tr.items.length][tr.B] : 0;
      if (optNames !== trNames || Math.abs(topValue - opt.totalExpectedReturnsSum) > 1e-9) {
        failed++;
        console.log(`FAIL B=${budget} R=${risk} L=${liq}: optimize=[${optNames}] trace=[${trNames}]`);
      }
    }
  }
}
console.log(`${failed === 0 ? '✔' : '✘'} knapsack trace matches optimize() in ${cases - failed}/${cases} cases`);
if (failed) process.exit(1);
