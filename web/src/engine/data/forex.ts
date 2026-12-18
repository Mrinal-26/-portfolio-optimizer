/**
 * SAMPLE exchange-rate data (not live quotes) for the arbitrage and Johnson's demos.
 *
 * Each currency has a sample USD value; the quoted rate for i -> j is
 *     rate[i][j] = value_i / value_j × (1 - spread_ij)
 * Because the value ratios cancel around any loop, a consistent ("fair") matrix can never
 * contain arbitrage: every cycle multiplies to Π(1 - spread) < 1.
 */
import { mulberry32 } from '../algorithms/prng.ts';

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CHF'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Sample value of one unit in USD. */
export const USD_VALUE: Record<Currency, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  INR: 0.0119,
  JPY: 0.0067,
  CHF: 1.13,
};

/**
 * Symmetric bid/ask spreads (as fractions):
 *  - majors vs USD: 0.05–0.10 %, crosses between majors: 0.10–0.20 %
 *  - USD/INR: 0.3 %
 *  - INR against everything else: 1.5–2.5 % (thin direct markets)
 * Converting INR -> JPY via USD (0.3 % + 0.07 %) therefore beats the direct 2.5 % quote,
 * which Johnson's algorithm discovers.
 */
const SPREAD: Record<string, number> = {
  'USD-EUR': 0.0005,
  'USD-GBP': 0.0008,
  'USD-JPY': 0.0007,
  'USD-CHF': 0.001,
  'EUR-GBP': 0.002,
  'EUR-JPY': 0.0012,
  'EUR-CHF': 0.001,
  'GBP-JPY': 0.0015,
  'GBP-CHF': 0.0018,
  'JPY-CHF': 0.002,
  'USD-INR': 0.003,
  'EUR-INR': 0.015,
  'GBP-INR': 0.02,
  'INR-JPY': 0.025,
  'INR-CHF': 0.022,
};

export function spread(a: Currency, b: Currency): number {
  if (a === b) return 0;
  return SPREAD[`${a}-${b}`] ?? SPREAD[`${b}-${a}`] ?? 0.002;
}

export function fairMarketRates(): number[][] {
  return CURRENCIES.map(a => CURRENCIES.map(b => (a === b ? 1 : (USD_VALUE[a] / USD_VALUE[b]) * (1 - spread(a, b)))));
}

/**
 * "Market glitch": a stale EUR/GBP quote — the EUR -> GBP price is 1.2 % too high (and, since
 * the whole pair is stale, GBP -> EUR is correspondingly 1.2 % too low, so EUR->GBP->EUR alone
 * is not a loop). USD -> EUR -> GBP -> USD then multiplies to ≈ 1.0087 (+0.87 %): a negative cycle.
 */
export function marketGlitchRates(): number[][] {
  const r = fairMarketRates();
  const eur = CURRENCIES.indexOf('EUR');
  const gbp = CURRENCIES.indexOf('GBP');
  r[eur][gbp] *= 1.012;
  r[gbp][eur] /= 1.012;
  return r;
}

/** "Random shock": every off-diagonal quote moves independently by up to ±0.6 %. */
export function randomShockRates(seed = Date.now()): number[][] {
  const rand = mulberry32(seed);
  return fairMarketRates().map((row, i) => row.map((v, j) => (i === j ? 1 : v * (1 + (rand() * 2 - 1) * 0.006))));
}

export type RatePreset = 'fair' | 'glitch' | 'shock';

export const RATE_PRESETS: { id: RatePreset; label: string; description: string }[] = [
  { id: 'fair', label: 'Fair market', description: 'Consistent sample rates with realistic spreads: no arbitrage exists.' },
  { id: 'glitch', label: 'Market glitch', description: 'A stale EUR→GBP quote 1.2% too high creates USD→EUR→GBP→USD.' },
  { id: 'shock', label: 'Random shock', description: 'Every quote is jolted by up to ±0.6%; arbitrage may or may not appear.' },
];

/** Random consistent ("fair") rate matrix of size n — used for the Unit I growth charts. */
export function randomFairRates(n: number, seed: number): number[][] {
  const rand = mulberry32(seed);
  const values = Array.from({ length: n }, () => 0.01 + rand() * 2);
  const spreads: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const s = 0.0005 + rand() * 0.02;
      spreads[i][j] = s;
      spreads[j][i] = s;
    }
  }
  return values.map((vi, i) => values.map((vj, j) => (i === j ? 1 : (vi / vj) * (1 - spreads[i][j]))));
}
