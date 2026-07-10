/**
 * AdvancedRiskDashboard
 *
 * Top-level orchestrator for the Advanced Risk Engine plug-in.
 * Consumes the optimizer's output read-only and renders:
 * - Executive AI Briefing
 * - Interactive controls (horizon, confidence)
 * - Monte Carlo fan chart
 * - Weight vs Risk contribution chart
 * - Risk contribution detail table
 */

import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import type { OptimizationResult } from '../../engine/types';
import type { RiskAsset } from '../../risk-engine/types';
import { computeEulerDecomposition } from '../../risk-engine/eulerDecomposition';
import { runMonteCarloSimulation } from '../../risk-engine/monteCarloSim';
import { generateRiskSummary } from '../../risk-engine/riskSummaryAI';
import { ExecutiveBriefing } from './ExecutiveBriefing';
import { PercentileFanChart } from './PercentileFanChart';
import { WeightVsRiskChart } from './WeightVsRiskChart';
import { RiskContributionTable } from './RiskContributionTable';

interface AdvancedRiskDashboardProps {
  optimizationResult: OptimizationResult;
}

type ConfidenceLevel = 0.90 | 0.95 | 0.99;

/** Adapter: map optimizer Asset → read-only RiskAsset */
function toRiskAssets(result: OptimizationResult): RiskAsset[] {
  return result.selectedAssets.map(a => ({
    name: a.name,
    sector: a.sector,
    cost: a.cost,
    expectedReturn: a.expectedReturn,
    risk: a.risk,
    historicalReturns: a.historicalReturns,
  }));
}

export function AdvancedRiskDashboard({ optimizationResult }: AdvancedRiskDashboardProps) {
  // ── Local interactive state ──────────────────────────
  const [horizonMonths, setHorizonMonths] = useState(12);
  const [confidenceLevel, setConfidenceLevel] = useState<ConfidenceLevel>(0.95);
  const [numPaths, setNumPaths] = useState(1000);

  // ── Debounce mechanism for slider changes ────────────
  const [debouncedHorizon, setDebouncedHorizon] = useState(horizonMonths);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleHorizonChange = useCallback((value: number) => {
    setHorizonMonths(value);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => setDebouncedHorizon(value), 100);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, []);

  // ── Adapt optimizer output (read-only) ───────────────
  const riskAssets = useMemo(() => toRiskAssets(optimizationResult), [optimizationResult]);

  // ── Euler Risk Decomposition ─────────────────────────
  const decomposition = useMemo(
    () => computeEulerDecomposition(riskAssets, confidenceLevel),
    [riskAssets, confidenceLevel]
  );

  // ── Monte Carlo Simulation ───────────────────────────
  const monteCarloResult = useMemo(
    () => runMonteCarloSimulation(
      decomposition.weights,
      decomposition.expectedReturns,
      decomposition.covarianceMatrix,
      decomposition.portfolioValue,
      debouncedHorizon,
      numPaths
    ),
    [decomposition, debouncedHorizon, numPaths]
  );

  // ── AI Risk Summary ──────────────────────────────────
  const riskSummary = useMemo(
    () => generateRiskSummary(decomposition, monteCarloResult),
    [decomposition, monteCarloResult]
  );

  const confOptions: { value: ConfidenceLevel; label: string }[] = [
    { value: 0.90, label: '90%' },
    { value: 0.95, label: '95%' },
    { value: 0.99, label: '99%' },
  ];

  const pathOptions = [500, 1000, 2500, 5000];

  if (riskAssets.length === 0) {
    return (
      <div className="adv-risk-dashboard">
        <div className="adv-risk-empty">
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--outline)', marginBottom: 12 }}>
            monitoring
          </span>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: 14 }}>
            Select assets in the Portfolio Builder to activate the Advanced Risk Engine.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="adv-risk-dashboard">
      {/* ── Section Header ─────────────────────────── */}
      <div className="adv-risk-section-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--tertiary)' }}>
            precision_manufacturing
          </span>
          <div>
            <div className="section-label" style={{ marginBottom: 2 }}>Advanced Risk Engine</div>
            <div className="section-headline">Quantitative Risk Decomposition</div>
          </div>
        </div>
        <div className="adv-risk-engine-badge">
          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>bolt</span>
          EULER / MONTE CARLO
        </div>
      </div>

      {/* ── Executive Briefing ─────────────────────── */}
      <ExecutiveBriefing summary={riskSummary} />

      {/* ── Interactive Controls ───────────────────── */}
      <div className="adv-risk-controls">
        {/* Horizon slider */}
        <div className="adv-risk-control-group">
          <label className="adv-risk-control-label">
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>calendar_month</span>
            Horizon
          </label>
          <div className="adv-risk-control-value">{horizonMonths} months</div>
          <input
            type="range"
            min="3"
            max="36"
            step="3"
            value={horizonMonths}
            onChange={e => handleHorizonChange(Number(e.target.value))}
            className="adv-risk-slider"
          />
        </div>

        {/* Confidence Level */}
        <div className="adv-risk-control-group">
          <label className="adv-risk-control-label">
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>shield</span>
            VaR Confidence
          </label>
          <div className="adv-risk-toggle-group">
            {confOptions.map(opt => (
              <button
                key={opt.value}
                className={`adv-risk-toggle-btn ${confidenceLevel === opt.value ? 'active' : ''}`}
                onClick={() => setConfidenceLevel(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Simulation Paths */}
        <div className="adv-risk-control-group">
          <label className="adv-risk-control-label">
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>ssid_chart</span>
            Sim Paths
          </label>
          <div className="adv-risk-toggle-group">
            {pathOptions.map(p => (
              <button
                key={p}
                className={`adv-risk-toggle-btn ${numPaths === p ? 'active' : ''}`}
                onClick={() => setNumPaths(p)}
              >
                {p >= 1000 ? `${p / 1000}K` : p}
              </button>
            ))}
          </div>
        </div>

        {/* Summary stats */}
        <div className="adv-risk-control-group adv-risk-stats-row">
          <div className="adv-risk-stat-chip">
            <span className="adv-risk-stat-chip-label">Portfolio σ</span>
            <span className="adv-risk-stat-chip-value">{(decomposition.portfolioVolatility * 100).toFixed(1)}%</span>
          </div>
          <div className="adv-risk-stat-chip">
            <span className="adv-risk-stat-chip-label">VaR ({Math.round(confidenceLevel * 100)}%)</span>
            <span className="adv-risk-stat-chip-value" style={{ color: '#ffb4ab' }}>
              ${decomposition.portfolioVaR.toFixed(1)}M
            </span>
          </div>
          <div className="adv-risk-stat-chip">
            <span className="adv-risk-stat-chip-label">CVaR</span>
            <span className="adv-risk-stat-chip-value" style={{ color: '#ffb95f' }}>
              ${decomposition.portfolioCVaR.toFixed(1)}M
            </span>
          </div>
        </div>
      </div>

      {/* ── Charts ─────────────────────────────────── */}
      <div className="adv-risk-charts-grid">
        <PercentileFanChart result={monteCarloResult} />
        <WeightVsRiskChart contributions={decomposition.contributions} />
      </div>

      {/* ── Detail Table ───────────────────────────── */}
      <RiskContributionTable
        contributions={decomposition.contributions}
        portfolioVaR={decomposition.portfolioVaR}
        portfolioVolatility={decomposition.portfolioVolatility}
      />
    </div>
  );
}
