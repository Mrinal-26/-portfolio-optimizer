/**
 * AI Risk Summary — Rule-Based Natural Language Generation
 *
 * Analyzes Euler decomposition + Monte Carlo outputs to generate
 * plain-English executive summary bullets. No external API needed.
 */

import type { EulerDecomposition, MonteCarloResult, RiskSummary, RiskBullet } from './types';

/**
 * Compute the Herfindahl-Hirschman Index of risk contributions.
 * HHI = Σ(PCR_i²). Lower = more diversified.
 * For n equal-weighted contributions: HHI = 1/n
 */
function riskHHI(pcrs: number[]): number {
  return pcrs.reduce((sum, p) => sum + p * p, 0);
}

/**
 * Format a dollar amount with appropriate suffix.
 */
function formatDollar(value: number): string {
  if (Math.abs(value) >= 1) {
    return `$${value.toFixed(1)}M`;
  }
  return `$${(value * 1000).toFixed(0)}K`;
}

/**
 * Generate the executive risk summary from decomposition and simulation data.
 */
export function generateRiskSummary(
  decomposition: EulerDecomposition,
  monteCarlo: MonteCarloResult
): RiskSummary {
  const bullets: RiskBullet[] = [];
  const { contributions, portfolioVaR, portfolioCVaR, portfolioVolatility, confidenceLevel, portfolioValue } = decomposition;

  if (contributions.length === 0) {
    return {
      headline: 'No assets selected — add assets to generate risk analysis.',
      bullets: [{
        icon: 'info',
        title: 'Empty Portfolio',
        body: 'Select assets in the Portfolio Builder to begin risk analysis.',
        severity: 'info',
      }],
      generatedAt: Date.now(),
    };
  }

  // ── 1. Primary Risk Driver ──────────────────────────────────
  const sorted = [...contributions].sort((a, b) => b.pcr - a.pcr);
  const topRiskAsset = sorted[0];
  const topRiskPct = (topRiskAsset.pcr * 100).toFixed(1);
  const topWeightPct = (topRiskAsset.weight * 100).toFixed(1);

  const riskDominance = topRiskAsset.pcr / topRiskAsset.weight;
  const driverSeverity = riskDominance > 2.0 ? 'critical' : riskDominance > 1.3 ? 'warning' : 'info';

  bullets.push({
    icon: 'trending_up',
    title: 'Primary Risk Driver',
    body: `${topRiskAsset.name} contributes ${topRiskPct}% of total portfolio risk while holding only ${topWeightPct}% of capital. ` +
      (riskDominance > 1.5
        ? `Its risk-to-weight ratio of ${riskDominance.toFixed(1)}× indicates outsized risk concentration.`
        : `Its risk contribution is roughly proportional to its allocation.`),
    severity: driverSeverity,
  });

  // ── 2. Tail Risk Warning ────────────────────────────────────
  const confPct = Math.round(confidenceLevel * 100);
  const lossProb = Math.round((1 - confidenceLevel) * 100);

  bullets.push({
    icon: 'warning',
    title: 'Tail Risk Assessment',
    body: `In a severe market downturn, your portfolio has a ${lossProb}% probability of losing more than ${formatDollar(portfolioVaR)} over the next year ` +
      `(${confPct}% VaR). In the worst-case scenarios beyond this threshold, average losses could reach ${formatDollar(portfolioCVaR)} (CVaR/Expected Shortfall). ` +
      `Annualized portfolio volatility is ${(portfolioVolatility * 100).toFixed(1)}%.`,
    severity: portfolioVaR > portfolioValue * 0.15 ? 'critical' : portfolioVaR > portfolioValue * 0.08 ? 'warning' : 'info',
  });

  // ── 3. Diversification Efficiency ───────────────────────────
  const pcrs = contributions.map(c => c.pcr);
  const hhi = riskHHI(pcrs);
  const n = contributions.length;
  const equalHHI = 1 / n;
  const diversificationRatio = equalHHI / hhi; // 1.0 = perfectly diversified

  let divBody: string;
  let divSeverity: RiskBullet['severity'];

  if (diversificationRatio > 0.75) {
    divBody = `Risk is well-distributed across ${n} assets (diversification efficiency: ${(diversificationRatio * 100).toFixed(0)}%). ` +
      `The portfolio's correlation structure is providing effective diversification.`;
    divSeverity = 'positive';
  } else if (diversificationRatio > 0.45) {
    divBody = `Moderate risk concentration detected (diversification efficiency: ${(diversificationRatio * 100).toFixed(0)}%). ` +
      `The top ${Math.min(3, n)} assets account for ${(sorted.slice(0, 3).reduce((s, c) => s + c.pcr, 0) * 100).toFixed(0)}% of total risk. ` +
      `Consider rebalancing toward risk parity.`;
    divSeverity = 'warning';
  } else {
    divBody = `High risk concentration (diversification efficiency: ${(diversificationRatio * 100).toFixed(0)}%). ` +
      `Risk is heavily concentrated in ${topRiskAsset.name}` +
      (sorted.length > 1 ? ` and ${sorted[1].name}` : '') +
      `. This undermines the benefit of holding ${n} assets.`;
    divSeverity = 'critical';
  }

  bullets.push({
    icon: 'donut_small',
    title: 'Diversification Efficiency',
    body: divBody,
    severity: divSeverity,
  });

  // ── 4. Correlation / Sector Concentration Alert ─────────────
  const sectorRiskMap = new Map<string, number>();
  for (const c of contributions) {
    sectorRiskMap.set(c.sector, (sectorRiskMap.get(c.sector) ?? 0) + c.pcr);
  }

  const sectorEntries = [...sectorRiskMap.entries()].sort((a, b) => b[1] - a[1]);
  const topSector = sectorEntries[0];

  if (topSector && topSector[1] > 0.5) {
    bullets.push({
      icon: 'link',
      title: 'Sector Correlation Alert',
      body: `${(topSector[1] * 100).toFixed(0)}% of portfolio risk is concentrated in the ${topSector[0]} sector. ` +
        `Assets within the same sector tend to be highly correlated — a sector-wide shock would impact the majority of your risk exposure. ` +
        `Consider adding uncorrelated sectors to hedge this concentration.`,
      severity: 'warning',
    });
  } else if (topSector) {
    bullets.push({
      icon: 'check_circle',
      title: 'Sector Exposure',
      body: `No single sector exceeds 50% of total risk contribution. ` +
        `The largest sector exposure is ${topSector[0]} at ${(topSector[1] * 100).toFixed(0)}%.`,
      severity: 'positive',
    });
  }

  // ── 5. Monte Carlo Projection Insight ───────────────────────
  const finalStep = monteCarlo.percentiles[monteCarlo.percentiles.length - 1];
  if (finalStep) {
    const medianReturn = ((finalStep.p50 / monteCarlo.initialValue - 1) * 100).toFixed(1);
    const worstCase = ((finalStep.p5 / monteCarlo.initialValue - 1) * 100).toFixed(1);
    const bestCase = ((finalStep.p95 / monteCarlo.initialValue - 1) * 100).toFixed(1);

    bullets.push({
      icon: 'ssid_chart',
      title: `${monteCarlo.horizonMonths}-Month Projection`,
      body: `Based on ${monteCarlo.numPaths.toLocaleString()} simulated paths: median outcome is ${medianReturn}% return, ` +
        `with a 90% confidence band of ${worstCase}% to +${bestCase}%. ` +
        `Worst 5% of scenarios project a portfolio value of ${formatDollar(finalStep.p5)}.`,
      severity: Number(worstCase) < -20 ? 'critical' : Number(worstCase) < -10 ? 'warning' : 'info',
    });
  }

  // ── Generate headline ───────────────────────────────────────
  const criticalCount = bullets.filter(b => b.severity === 'critical').length;
  const warningCount = bullets.filter(b => b.severity === 'warning').length;

  let headline: string;
  if (criticalCount > 0) {
    headline = `⚠ ${criticalCount} critical risk ${criticalCount === 1 ? 'finding' : 'findings'} detected — review recommended`;
  } else if (warningCount > 0) {
    headline = `${warningCount} risk ${warningCount === 1 ? 'consideration' : 'considerations'} identified — portfolio is moderately positioned`;
  } else {
    headline = 'Portfolio risk profile is well-balanced — no critical findings';
  }

  return {
    headline,
    bullets,
    generatedAt: Date.now(),
  };
}
