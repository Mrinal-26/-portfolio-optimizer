/**
 * Seeded SAMPLE daily price series for the 8 dataset assets (geometric random walk) and the
 * U / D / F encoding used by the Pattern Scanner.
 */
import type { Asset } from '../types';
import { mulberry32, gaussian, hashString } from '../algorithms/prng.ts';

export const SERIES_DAYS = 750;
export const TRADING_DAYS_PER_YEAR = 252;

export interface PriceSeries {
  asset: string;
  prices: number[];
  /** Simple daily returns; returns[i] is the move from prices[i] to prices[i + 1]. */
  returns: number[];
}

/** Seed 347 was chosen so every asset's realised 3-year drift lies within 1σ of its expectedReturn. */
export const DEFAULT_SEED = 347;

/**
 * Geometric Brownian motion: P_{t+1} = P_t · exp((μ - σ²/2) + σ·Z)
 *  μ (daily drift) = ln(1 + expectedReturn) / 252
 *  σ (daily vol)   = (0.05 + 0.035 · risk) / √252      — riskier assets swing harder
 */
export function generatePriceSeries(asset: Asset, days = SERIES_DAYS, seed = DEFAULT_SEED): PriceSeries {
  const rand = mulberry32(seed ^ hashString(asset.name));
  const mu = Math.log(1 + Math.max(asset.expectedReturn, -0.9)) / TRADING_DAYS_PER_YEAR;
  const sigma = (0.05 + 0.035 * asset.risk) / Math.sqrt(TRADING_DAYS_PER_YEAR);
  const prices = [asset.cost * 5];
  const returns: number[] = [];
  for (let t = 1; t < days; t++) {
    const logRet = mu - (sigma * sigma) / 2 + sigma * gaussian(rand);
    const next = prices[t - 1] * Math.exp(logRet);
    returns.push(next / prices[t - 1] - 1);
    prices.push(next);
  }
  return { asset: asset.name, prices, returns };
}

/** Encode each daily move: U if r > +threshold, D if r < -threshold, else F. */
export function encodeMoves(returns: number[], threshold: number): string {
  let s = '';
  for (const r of returns) s += r > threshold ? 'U' : r < -threshold ? 'D' : 'F';
  return s;
}

export const PATTERN_PRESETS: { pattern: string; label: string }[] = [
  { pattern: 'UUU', label: 'Momentum' },
  { pattern: 'DDDUUU', label: 'V-recovery' },
  { pattern: 'DUDU', label: 'Choppy' },
];
