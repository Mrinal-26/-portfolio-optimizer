/**
 * Metrics computed from the seeded SAMPLE price series of the selected assets (a sample
 * backtest). They replace values that used to be hard-coded on the dashboard pages.
 */
import type { Asset } from './types';
import { generatePriceSeries, TRADING_DAYS_PER_YEAR } from './data/priceSeries.ts';

export interface PortfolioMetrics {
  /** Portfolio value per day, buy-and-hold, starting at the total cost ($M). */
  values: number[];
  dailyReturns: number[];
  /** Annualised mean return / annualised volatility (risk-free rate 0). */
  sharpe: number;
  annualVolatility: number;
  /** Worst peak-to-trough fall, as a positive fraction (0.18 = −18 %). */
  maxDrawdown: number;
  /** Mean pairwise correlation of the assets' daily returns (null for fewer than 2 assets). */
  avgCorrelation: number | null;
  sma50: number;
  ema200: number;
}

function mean(xs: number[]): number {
  return xs.reduce((s, x) => s + x, 0) / Math.max(xs.length, 1);
}

function stdev(xs: number[]): number {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(xs.length - 1, 1));
}

function correlation(a: number[], b: number[]): number {
  const ma = mean(a);
  const mb = mean(b);
  let cov = 0, va = 0, vb = 0;
  for (let i = 0; i < a.length; i++) {
    cov += (a[i] - ma) * (b[i] - mb);
    va += (a[i] - ma) ** 2;
    vb += (b[i] - mb) ** 2;
  }
  return va > 0 && vb > 0 ? cov / Math.sqrt(va * vb) : 0;
}

export function computePortfolioMetrics(selected: Asset[]): PortfolioMetrics | null {
  if (selected.length === 0) return null;
  const series = selected.map(a => generatePriceSeries(a));
  const days = series[0].prices.length;

  // Each holding starts at its cost and then moves with its own sample price path.
  const values: number[] = [];
  for (let t = 0; t < days; t++) {
    let v = 0;
    series.forEach((s, k) => { v += selected[k].cost * (s.prices[t] / s.prices[0]); });
    values.push(v);
  }
  const dailyReturns = values.slice(1).map((v, t) => v / values[t] - 1);
  const annualVolatility = stdev(dailyReturns) * Math.sqrt(TRADING_DAYS_PER_YEAR);
  const annualReturn = mean(dailyReturns) * TRADING_DAYS_PER_YEAR;
  const sharpe = annualVolatility > 0 ? annualReturn / annualVolatility : 0;

  let peak = values[0];
  let maxDrawdown = 0;
  for (const v of values) {
    peak = Math.max(peak, v);
    maxDrawdown = Math.max(maxDrawdown, (peak - v) / peak);
  }

  let avgCorrelation: number | null = null;
  if (series.length >= 2) {
    let sum = 0, pairs = 0;
    for (let i = 0; i < series.length; i++)
      for (let j = i + 1; j < series.length; j++) {
        sum += correlation(series[i].returns, series[j].returns);
        pairs++;
      }
    avgCorrelation = sum / pairs;
  }

  const sma50 = mean(values.slice(-50));
  const alpha = 2 / (200 + 1);
  let ema200 = values[0];
  for (const v of values) ema200 = alpha * v + (1 - alpha) * ema200;

  return { values, dailyReturns, sharpe, annualVolatility, maxDrawdown, avgCorrelation, sma50, ema200 };
}
