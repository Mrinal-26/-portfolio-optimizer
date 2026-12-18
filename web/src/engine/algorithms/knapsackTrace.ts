/**
 * Explanatory trace of the budget × risk knapsack (Unit II), for the "How the optimizer decided"
 * view. It fills the same recurrence as PortfolioOptimizerEngine.optimize() — which stays the
 * single source of the result — and additionally records:
 *   - the dp[i][w] slice at r = R (the chosen risk limit), for the heatmap, and
 *   - the backtracking path from dp[n][B][R] down to i = 0.
 *
 *   dp[i][w][r] = max(dp[i-1][w][r], dp[i-1][w - cost_i][r - risk_i] + cost_i · return_i)
 *
 * Complexity: O(n · B · R) time and space, like optimize().
 */
import type { Asset } from '../types';

export interface BacktrackStep {
  i: number;
  w: number;
  r: number;
  /** true when asset i is taken (dp value changed from the row above). */
  take: boolean;
  value: number;
}

export interface KnapsackTrace {
  /** Assets after the liquidity filter, in DP row order (row i = items[i-1]). */
  items: Asset[];
  B: number;
  R: number;
  /** slice[i][w] = dp[i][w][R], i = 0..n, w = 0..B */
  slice: number[][];
  maxValue: number;
  path: BacktrackStep[];
  chosen: string[];
  cells: number;
  /** The whole table, dp[i][w][r] at index i·(B+1)·(R+1) + w·(R+1) + r (for the 3D view). */
  dp: Float64Array;
  /** Largest value anywhere in the table (the 3D colour scale). */
  maxAll: number;
}

export function knapsackTrace(allAssets: Asset[], budget: number, riskLimit: number, minLiquidity: number): KnapsackTrace | null {
  const items = allAssets.filter(a => a.liquidity >= minLiquidity);
  const n = items.length;
  const B = Number.isFinite(budget) ? Math.floor(budget) : 0;
  const R = Number.isFinite(riskLimit) ? Math.floor(riskLimit) : 0;
  if (n === 0 || B <= 0 || R < 0) return null;

  const RR = R + 1;
  const layer = (B + 1) * RR;
  const dp = new Float64Array((n + 1) * layer);
  for (let i = 1; i <= n; i++) {
    const c = Math.round(items[i - 1].cost);
    const k = Math.round(items[i - 1].risk);
    const value = items[i - 1].expectedReturn * items[i - 1].cost;
    for (let w = 0; w <= B; w++) {
      for (let r = 0; r <= R; r++) {
        let best = dp[(i - 1) * layer + w * RR + r];
        if (c <= w && k <= r) {
          const take = dp[(i - 1) * layer + (w - c) * RR + (r - k)] + value;
          if (take > best) best = take;
        }
        dp[i * layer + w * RR + r] = best;
      }
    }
  }

  const slice: number[][] = [];
  let maxValue = 0;
  for (let i = 0; i <= n; i++) {
    const row: number[] = [];
    for (let w = 0; w <= B; w++) {
      const v = dp[i * layer + w * RR + R];
      row.push(v);
      if (v > maxValue) maxValue = v;
    }
    slice.push(row);
  }

  const path: BacktrackStep[] = [];
  const chosen: string[] = [];
  let w = B;
  let r = R;
  for (let i = n; i > 0; i--) {
    const here = dp[i * layer + w * RR + r];
    const take = here - dp[(i - 1) * layer + w * RR + r] > 1e-9;
    path.push({ i, w, r, take, value: here });
    if (take) {
      chosen.push(items[i - 1].name);
      w -= Math.round(items[i - 1].cost);
      r -= Math.round(items[i - 1].risk);
    }
  }
  path.push({ i: 0, w, r, take: false, value: 0 });
  chosen.reverse();

  let maxAll = 0;
  for (let x = 0; x < dp.length; x++) if (dp[x] > maxAll) maxAll = dp[x];

  return { items, B, R, slice, maxValue, path, chosen, cells: (n + 1) * (B + 1) * (R + 1), dp, maxAll };
}
