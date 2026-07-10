/**
 * Euler Risk Decomposition Engine
 *
 * Implements the marginal contribution to risk framework based on
 * Euler's homogeneous function theorem:
 *   σ_p = Σ_i w_i · MCR_i
 *
 * where MCR_i = (Σ · w)_i / σ_p
 *
 * All inputs are read-only. No side effects.
 */

import type { RiskAsset, EulerDecomposition, AssetRiskContribution } from './types';

/** Standard normal z-scores for common confidence levels */
const Z_SCORES: Record<number, number> = {
  0.90: 1.2816,
  0.95: 1.6449,
  0.99: 2.3263,
};

/** Standard normal PDF at z */
function normalPdf(z: number): number {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}

/**
 * Compute the sample covariance matrix from historical return vectors.
 * Each asset's historicalReturns is treated as a time series.
 * Uses sample covariance (n-1 denominator) for unbiased estimation.
 */
export function computeCovarianceMatrix(assets: readonly RiskAsset[]): number[][] {
  const n = assets.length;
  const T = assets[0]?.historicalReturns.length ?? 0;

  if (n === 0 || T < 2) {
    return [];
  }

  // Compute means
  const means = assets.map(a => {
    const sum = a.historicalReturns.reduce((acc, r) => acc + r, 0);
    return sum / T;
  });

  // Compute covariance matrix
  const cov: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let sum = 0;
      for (let t = 0; t < T; t++) {
        sum += (assets[i].historicalReturns[t] - means[i]) *
               (assets[j].historicalReturns[t] - means[j]);
      }
      const covVal = sum / (T - 1); // unbiased sample covariance
      cov[i][j] = covVal;
      cov[j][i] = covVal;
    }
  }

  return cov;
}

/**
 * Matrix-vector multiply: result = M · v
 */
function matVecMultiply(M: number[][], v: number[]): number[] {
  const n = M.length;
  const result = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      result[i] += M[i][j] * v[j];
    }
  }
  return result;
}

/**
 * Perform the full Euler risk decomposition.
 *
 * @param assets - Read-only array of selected portfolio assets
 * @param confidenceLevel - VaR confidence level (0.90, 0.95, or 0.99)
 * @returns Complete decomposition with per-asset contributions
 */
export function computeEulerDecomposition(
  assets: readonly RiskAsset[],
  confidenceLevel: number = 0.95
): EulerDecomposition {
  const n = assets.length;

  // Edge case: empty portfolio
  if (n === 0) {
    return {
      portfolioVolatility: 0,
      portfolioVaR: 0,
      portfolioCVaR: 0,
      portfolioValue: 0,
      confidenceLevel,
      contributions: [],
      covarianceMatrix: [],
      weights: [],
      expectedReturns: [],
    };
  }

  // 1. Compute capital weights
  const totalCost = assets.reduce((s, a) => s + a.cost, 0);
  const weights = assets.map(a => a.cost / totalCost);
  const expectedReturns = assets.map(a => a.expectedReturn);

  // 2. Covariance matrix from historical returns
  const cov = computeCovarianceMatrix(assets);

  // 3. Portfolio variance: w' · Σ · w
  const sigmaW = matVecMultiply(cov, weights); // Σ · w
  let portfolioVariance = 0;
  for (let i = 0; i < n; i++) {
    portfolioVariance += weights[i] * sigmaW[i];
  }

  // Ensure non-negative (numerical safety)
  portfolioVariance = Math.max(0, portfolioVariance);
  const portfolioVolatility = Math.sqrt(portfolioVariance);

  // 4. VaR and CVaR
  const z = Z_SCORES[confidenceLevel] ?? Z_SCORES[0.95];
  const portfolioValue = totalCost; // treated as $M
  const portfolioExpReturn = weights.reduce((s, w, i) => s + w * expectedReturns[i], 0);
  const portfolioVaR = (z * portfolioVolatility - portfolioExpReturn) * portfolioValue;
  // CVaR (Expected Shortfall) for normal distribution:
  // ES_α = (φ(z_α) / (1-α)) · σ - μ
  const esPhi = normalPdf(z) / (1 - confidenceLevel);
  const portfolioCVaR = (esPhi * portfolioVolatility - portfolioExpReturn) * portfolioValue;

  // 5. Per-asset Euler decomposition
  const contributions: AssetRiskContribution[] = assets.map((asset, i) => {
    // MCR_i = (Σw)_i / σ_p
    const mcr = portfolioVolatility > 0 ? sigmaW[i] / portfolioVolatility : 0;

    // PCR_i = w_i · MCR_i / σ_p  (fraction, sums to 1.0)
    const pcr = portfolioVolatility > 0 ? (weights[i] * sigmaW[i]) / portfolioVariance : 0;

    // Component VaR = PCR_i · Portfolio VaR
    const componentVaR = pcr * Math.max(0, portfolioVaR);

    // Risk/Weight ratio
    const riskWeightRatio = weights[i] > 0 ? pcr / weights[i] : 0;

    return {
      name: asset.name,
      sector: asset.sector,
      weight: weights[i],
      mcr,
      pcr,
      componentVaR,
      riskWeightRatio,
    };
  });

  return {
    portfolioVolatility,
    portfolioVaR: Math.max(0, portfolioVaR),
    portfolioCVaR: Math.max(0, portfolioCVaR),
    portfolioValue,
    confidenceLevel,
    contributions,
    covarianceMatrix: cov,
    weights,
    expectedReturns,
  };
}
