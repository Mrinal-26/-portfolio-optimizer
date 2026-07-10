/**
 * Advanced Risk Engine — Type Definitions
 * Fully isolated from the main engine/types.ts
 */

/** Read-only view of an asset from the optimizer output */
export interface RiskAsset {
  readonly name: string;
  readonly sector: string;
  readonly cost: number;
  readonly expectedReturn: number;
  readonly risk: number;
  readonly historicalReturns: readonly number[];
}

/** Per-asset Euler risk decomposition result */
export interface AssetRiskContribution {
  name: string;
  sector: string;
  /** Capital weight (cost / totalCost) as a fraction [0,1] */
  weight: number;
  /** Marginal Contribution to Risk: (Σw)_i / σ_p */
  mcr: number;
  /** Percentage Contribution to Risk: w_i · MCR_i / σ_p — sums to 1.0 */
  pcr: number;
  /** Component VaR in dollar terms: z_α · PCR_i · σ_p · portfolioValue */
  componentVaR: number;
  /** Risk/Weight ratio: PCR / weight — >1 means disproportionate risk */
  riskWeightRatio: number;
}

/** Full Euler decomposition output */
export interface EulerDecomposition {
  /** Portfolio-level annualized volatility */
  portfolioVolatility: number;
  /** Portfolio-level VaR at the specified confidence */
  portfolioVaR: number;
  /** Portfolio-level CVaR (Expected Shortfall) */
  portfolioCVaR: number;
  /** Total portfolio value (sum of costs, treated as $M) */
  portfolioValue: number;
  /** Confidence level used (e.g. 0.95) */
  confidenceLevel: number;
  /** Per-asset decomposition */
  contributions: AssetRiskContribution[];
  /** Covariance matrix (for Monte Carlo downstream) */
  covarianceMatrix: number[][];
  /** Weight vector */
  weights: number[];
  /** Expected return vector */
  expectedReturns: number[];
}

/** A single time-step in the Monte Carlo percentile output */
export interface PercentileStep {
  /** Month index (0 = start) */
  month: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
}

/** Full Monte Carlo simulation result */
export interface MonteCarloResult {
  /** Percentile paths over time */
  percentiles: PercentileStep[];
  /** Starting portfolio value */
  initialValue: number;
  /** Horizon in months */
  horizonMonths: number;
  /** Number of simulation paths */
  numPaths: number;
}

/** Severity level for risk summary bullets */
export type BulletSeverity = 'info' | 'warning' | 'critical' | 'positive';

/** A single bullet point in the executive risk summary */
export interface RiskBullet {
  icon: string;
  title: string;
  body: string;
  severity: BulletSeverity;
}

/** Full AI-generated risk summary */
export interface RiskSummary {
  /** Overall risk assessment headline */
  headline: string;
  /** Individual insight bullets */
  bullets: RiskBullet[];
  /** Timestamp of generation */
  generatedAt: number;
}
