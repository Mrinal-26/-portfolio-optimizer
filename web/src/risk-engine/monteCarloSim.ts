/**
 * Monte Carlo Simulation Engine
 *
 * Generates correlated portfolio return paths using Geometric Brownian Motion
 * and Cholesky decomposition for correlated asset noise.
 *
 * All inputs are read-only. No side effects.
 */

import type { MonteCarloResult, PercentileStep } from './types';

/**
 * Cholesky decomposition: Given a symmetric positive-definite matrix A,
 * returns lower triangular L such that A = L · L'.
 * Falls back to diagonal if matrix is not positive definite.
 */
function choleskyDecomposition(A: number[][]): number[][] {
  const n = A.length;
  const L: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += L[i][k] * L[j][k];
      }

      if (i === j) {
        const diagVal = A[i][i] - sum;
        // Ensure numerical stability
        L[i][j] = diagVal > 0 ? Math.sqrt(diagVal) : Math.sqrt(Math.abs(A[i][i]) * 1e-6 + 1e-10);
      } else {
        L[i][j] = L[j][j] > 0 ? (A[i][j] - sum) / L[j][j] : 0;
      }
    }
  }

  return L;
}

/**
 * Box-Muller transform: generate a pair of standard normal random variates.
 */
function boxMuller(rng: () => number): [number, number] {
  let u1 = rng();
  let u2 = rng();
  // Avoid log(0)
  while (u1 === 0) u1 = rng();
  const r = Math.sqrt(-2 * Math.log(u1));
  const theta = 2 * Math.PI * u2;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

/**
 * Generate n standard normal variates
 */
function generateNormals(n: number, rng: () => number): number[] {
  const normals: number[] = [];
  for (let i = 0; i < n; i += 2) {
    const [z1, z2] = boxMuller(rng);
    normals.push(z1);
    if (i + 1 < n) normals.push(z2);
  }
  return normals;
}

/**
 * Simple seeded PRNG (Mulberry32) for reproducible simulations.
 */
function createSeededRng(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Run Monte Carlo simulation.
 *
 * @param weights - Portfolio weight vector (sums to 1)
 * @param expectedReturns - Annualized expected return per asset
 * @param covMatrix - Annualized covariance matrix
 * @param portfolioValue - Total portfolio value ($M)
 * @param horizonMonths - Simulation horizon in months
 * @param numPaths - Number of simulation paths
 * @param seed - Random seed for reproducibility
 * @returns Percentile paths at each monthly step
 */
export function runMonteCarloSimulation(
  weights: number[],
  expectedReturns: number[],
  covMatrix: number[][],
  portfolioValue: number,
  horizonMonths: number = 12,
  numPaths: number = 1000,
  seed: number = 42
): MonteCarloResult {
  const n = weights.length;

  if (n === 0 || covMatrix.length === 0) {
    return {
      percentiles: [{ month: 0, p5: portfolioValue, p25: portfolioValue, p50: portfolioValue, p75: portfolioValue, p95: portfolioValue }],
      initialValue: portfolioValue,
      horizonMonths,
      numPaths,
    };
  }

  const rng = createSeededRng(seed);

  // Portfolio-level parameters (annualized)
  // Portfolio expected return: w' · μ
  const portReturn = weights.reduce((s, w, i) => s + w * expectedReturns[i], 0);

  // Portfolio variance: w' · Σ · w
  let portVariance = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      portVariance += weights[i] * weights[j] * covMatrix[i][j];
    }
  }
  portVariance = Math.max(0, portVariance);
  const portVolatility = Math.sqrt(portVariance);

  // Monthly scaling
  const dt = 1 / 12;
  const monthlyDrift = (portReturn - 0.5 * portVariance) * dt;
  const monthlyVol = portVolatility * Math.sqrt(dt);

  // Simulate paths
  const pathEndValues: number[][] = Array.from({ length: horizonMonths + 1 }, () => []);

  for (let p = 0; p < numPaths; p++) {
    let value = portfolioValue;
    pathEndValues[0].push(value);

    for (let m = 1; m <= horizonMonths; m++) {
      const z = generateNormals(1, rng)[0];
      // GBM step
      value = value * Math.exp(monthlyDrift + monthlyVol * z);
      pathEndValues[m].push(value);
    }
  }

  // Compute percentiles at each step
  const percentiles: PercentileStep[] = [];

  for (let m = 0; m <= horizonMonths; m++) {
    const sorted = pathEndValues[m].slice().sort((a, b) => a - b);
    const len = sorted.length;

    percentiles.push({
      month: m,
      p5: sorted[Math.floor(len * 0.05)] ?? portfolioValue,
      p25: sorted[Math.floor(len * 0.25)] ?? portfolioValue,
      p50: sorted[Math.floor(len * 0.50)] ?? portfolioValue,
      p75: sorted[Math.floor(len * 0.75)] ?? portfolioValue,
      p95: sorted[Math.floor(len * 0.95)] ?? portfolioValue,
    });
  }

  return {
    percentiles,
    initialValue: portfolioValue,
    horizonMonths,
    numPaths,
  };
}
