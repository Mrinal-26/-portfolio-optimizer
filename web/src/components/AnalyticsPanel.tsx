import React, { useMemo } from 'react';
import type { Asset, OptimizationResult, HealthReportResult, GrowthForecast, PortfolioEfficiency, StabilityIndex, RankedAsset } from '../engine/types';
import { PortfolioOptimizerEngine } from '../engine/PortfolioOptimizer';

interface AnalyticsPanelProps {
  optimizationResult: OptimizationResult;
  healthReport: HealthReportResult;
  budget: number;
  dataset: Asset[];
}

const SECTOR_COLORS: Record<string, string> = {
  'Technology': '#3b82f6',
  'Banking': '#10b981',
  'Healthcare': '#a855f7',
  'Energy': '#f59e0b',
};

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ optimizationResult, healthReport, budget, dataset }) => {
  const { selectedAssets, spentBudget, sectorContributions } = optimizationResult;

  const growthForecast = useMemo<GrowthForecast>(() =>
    PortfolioOptimizerEngine.forecastGrowth(selectedAssets), [selectedAssets]);

  const efficiency = useMemo<PortfolioEfficiency>(() =>
    PortfolioOptimizerEngine.calculateEfficiency(selectedAssets, budget), [selectedAssets, budget]);

  const stability = useMemo<StabilityIndex>(() =>
    PortfolioOptimizerEngine.calculateStabilityIndex(selectedAssets), [selectedAssets]);

  const rankings = useMemo<RankedAsset[]>(() =>
    PortfolioOptimizerEngine.rankInvestments(dataset), [dataset]);

  const boomResult = useMemo(() =>
    PortfolioOptimizerEngine.simulateBoom(selectedAssets), [selectedAssets]);

  const diversificationRecs = useMemo(() =>
    PortfolioOptimizerEngine.getDiversificationRecommendations(selectedAssets, dataset), [selectedAssets, dataset]);

  const alternativeSuggestions = useMemo(() =>
    PortfolioOptimizerEngine.getAlternativeSuggestions(selectedAssets, dataset), [selectedAssets, dataset]);

  // Pie chart calculations
  const sectorEntries = Object.entries(sectorContributions);
  let cumulativeAngle = 0;
  const pieSlices = sectorEntries.map(([sector, stats]) => {
    const angle = (stats.percentageOfSelected / 100) * 360;
    const startAngle = cumulativeAngle;
    cumulativeAngle += angle;
    return { sector, angle, startAngle, percentage: stats.percentageOfSelected, color: SECTOR_COLORS[sector] || '#64748b' };
  });

  const describeArc = (cx: number, cy: number, r: number, startAngle: number, endAngle: number): string => {
    const toRad = (deg: number) => (deg - 90) * Math.PI / 180;
    const x1 = cx + r * Math.cos(toRad(startAngle));
    const y1 = cy + r * Math.sin(toRad(startAngle));
    const x2 = cx + r * Math.cos(toRad(endAngle));
    const y2 = cy + r * Math.sin(toRad(endAngle));
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  };

  const gradeColor = (grade: string) => {
    if (grade === 'Excellent') return 'var(--brand-emerald)';
    if (grade === 'Good') return 'var(--brand-cyan)';
    if (grade === 'Average') return 'var(--brand-amber)';
    return 'var(--brand-red)';
  };

  if (selectedAssets.length === 0) {
    return (
      <div className="animate-fade" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
        <span className="font-mono">NO PORTFOLIO DATA — Adjust constraints to see analytics.</span>
      </div>
    );
  }

  return (
    <div className="animate-fade" style={{ height: '100%', overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* Top Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
        {/* Growth Forecast */}
        <div className="card" style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>1Y Growth Forecast</span>
          <div className="font-mono" style={{ fontSize: '24px', fontWeight: 900, color: 'var(--brand-emerald)', marginTop: '4px' }}>
            +{growthForecast.growthPercentage.toFixed(1)}%
          </div>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
            ${growthForecast.currentPortfolioValue.toFixed(0)} → ${growthForecast.expectedOneYearValue.toFixed(2)}
          </span>
        </div>

        {/* Efficiency Grade */}
        <div className="card" style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Efficiency Rating</span>
          <div className="font-mono" style={{ fontSize: '20px', fontWeight: 900, color: gradeColor(efficiency.grade), marginTop: '4px' }}>
            {efficiency.grade}
          </div>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
            Score: {efficiency.score.toFixed(1)} / 100
          </span>
        </div>

        {/* Stability Index */}
        <div className="card" style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Stability Index</span>
          <div className="font-mono" style={{ fontSize: '24px', fontWeight: 900, color: stability.index >= 70 ? 'var(--brand-emerald)' : stability.index >= 40 ? 'var(--brand-amber)' : 'var(--brand-red)', marginTop: '4px' }}>
            {stability.index.toFixed(0)}
          </div>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
            Vol: {(stability.volatility * 100).toFixed(1)}% | MDD: {stability.maxDrawdown.toFixed(1)}%
          </span>
        </div>

        {/* Boom Potential */}
        <div className="card" style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Bull Market Gain</span>
          <div className="font-mono" style={{ fontSize: '24px', fontWeight: 900, color: '#22d3ee', marginTop: '4px' }}>
            +{boomResult.netPercentageGain.toFixed(1)}%
          </div>
          <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
            +${boomResult.netGain.toFixed(2)} potential
          </span>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        {/* Pie Chart */}
        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px' }}>📊 Portfolio Allocation</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <svg width="140" height="140" viewBox="0 0 140 140">
              {pieSlices.length === 1 ? (
                <circle cx="70" cy="70" r="60" fill={pieSlices[0].color} />
              ) : (
                pieSlices.map((slice, i) => (
                  <path
                    key={i}
                    d={describeArc(70, 70, 60, slice.startAngle, slice.startAngle + slice.angle - 0.5)}
                    fill={slice.color}
                    stroke="var(--bg-slate-panel)"
                    strokeWidth="2"
                    style={{ transition: 'all 0.3s ease' }}
                  />
                ))
              )}
              <circle cx="70" cy="70" r="30" fill="var(--bg-slate-panel)" />
              <text x="70" y="66" textAnchor="middle" fill="white" fontSize="12" fontWeight="900" fontFamily="'JetBrains Mono', monospace">{selectedAssets.length}</text>
              <text x="70" y="80" textAnchor="middle" fill="var(--text-secondary)" fontSize="8" fontFamily="'Inter', sans-serif">assets</text>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
              {pieSlices.map((slice, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: slice.color, flexShrink: 0 }} />
                  <span style={{ fontSize: '11px', color: 'white', flex: 1 }}>{slice.sector}</span>
                  <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{slice.percentage.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Risk vs Return Scatter */}
        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px' }}>⚡ Risk vs Return (All Assets)</h3>
          <svg width="100%" height="160" viewBox="0 0 300 160" preserveAspectRatio="xMidYMid meet">
            {/* Grid lines */}
            <line x1="40" y1="10" x2="40" y2="140" stroke="var(--border-color)" strokeWidth="1" />
            <line x1="40" y1="140" x2="290" y2="140" stroke="var(--border-color)" strokeWidth="1" />
            {[0, 25, 50].map((val, i) => (
              <React.Fragment key={i}>
                <line x1="40" y1={140 - val * 2.4} x2="290" y2={140 - val * 2.4} stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="4" />
                <text x="35" y={144 - val * 2.4} textAnchor="end" fill="var(--text-secondary)" fontSize="8" fontFamily="'JetBrains Mono'">{val}%</text>
              </React.Fragment>
            ))}
            <text x="165" y="156" textAnchor="middle" fill="var(--text-secondary)" fontSize="8" fontFamily="'Inter'">Risk →</text>
            <text x="10" y="80" textAnchor="middle" fill="var(--text-secondary)" fontSize="8" fontFamily="'Inter'" transform="rotate(-90, 10, 80)">Return →</text>

            {dataset.map((asset, i) => {
              const x = 40 + (asset.risk / 10) * 240;
              const y = 140 - (asset.expectedReturn * 100) * 2.4;
              const isSelected = selectedAssets.some(a => a.name === asset.name);
              return (
                <g key={i}>
                  <circle cx={x} cy={Math.max(10, y)} r={isSelected ? 8 : 5}
                    fill={SECTOR_COLORS[asset.sector] || '#64748b'}
                    opacity={isSelected ? 1 : 0.4}
                    stroke={isSelected ? 'white' : 'none'}
                    strokeWidth={isSelected ? 2 : 0}
                    style={{ transition: 'all 0.3s ease' }}
                  />
                  {isSelected && (
                    <text x={x} y={Math.max(10, y) - 12} textAnchor="middle" fill="white" fontSize="7" fontFamily="'Inter'">{asset.name.split('(')[1]?.replace(')', '') || asset.name.slice(0, 4)}</text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Budget Utilization + Health Component Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        {/* Budget Utilization Meter */}
        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px' }}>💰 Budget Utilization</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <svg width="100" height="100" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="var(--bg-slate-dark)" strokeWidth="10" />
              <circle cx="50" cy="50" r="42" fill="none"
                stroke={efficiency.budgetUtilization > 90 ? 'var(--brand-emerald)' : efficiency.budgetUtilization > 60 ? 'var(--brand-cyan)' : 'var(--brand-amber)'}
                strokeWidth="10"
                strokeDasharray={`${2 * Math.PI * 42}`}
                strokeDashoffset={2 * Math.PI * 42 * (1 - efficiency.budgetUtilization / 100)}
                strokeLinecap="round"
                transform="rotate(-90 50 50)"
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
              <text x="50" y="47" textAnchor="middle" fill="white" fontSize="16" fontWeight="900" fontFamily="'JetBrains Mono'">{efficiency.budgetUtilization.toFixed(0)}%</text>
              <text x="50" y="62" textAnchor="middle" fill="var(--text-secondary)" fontSize="8" fontFamily="'Inter'">utilized</text>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Spent</span>
                <span className="font-mono" style={{ color: 'white', fontWeight: 700 }}>${spentBudget}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Remaining</span>
                <span className="font-mono" style={{ color: 'var(--brand-amber)', fontWeight: 700 }}>${budget - spentBudget}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Return/$</span>
                <span className="font-mono" style={{ color: 'var(--brand-emerald)', fontWeight: 700 }}>{(efficiency.returnPerDollar * 100).toFixed(2)}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Health Score Breakdown */}
        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px' }}>🏥 Health Component Breakdown</h3>
          {[
            { label: 'Return Score', value: healthReport.returnScore, weight: '40%', color: '#3b82f6' },
            { label: 'Diversification', value: healthReport.diversificationScore, weight: '30%', color: '#10b981' },
            { label: 'Liquidity', value: healthReport.liquidityScore, weight: '20%', color: '#a855f7' },
            { label: 'Stability', value: healthReport.stabilityScore, weight: '10%', color: '#f59e0b' },
          ].map((item, i) => (
            <div key={i} style={{ marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{item.label} ({item.weight})</span>
                <span className="font-mono" style={{ fontSize: '10px', color: 'white' }}>{item.value.toFixed(1)}/100</span>
              </div>
              <div style={{ height: '5px', background: 'var(--bg-slate-dark)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${item.value}%`, background: item.color, borderRadius: '3px', transition: 'width 0.3s ease' }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Investment Rankings Table */}
      <div className="card">
        <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px' }}>🏆 Investment Rankings (Merge Sort)</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 80px 60px 60px 60px 60px', gap: '4px 8px', fontSize: '11px' }}>
          <span style={{ color: 'var(--brand-cyan)', fontWeight: 700 }}>#</span>
          <span style={{ color: 'var(--brand-cyan)', fontWeight: 700 }}>Asset</span>
          <span style={{ color: 'var(--brand-cyan)', fontWeight: 700 }}>Sector</span>
          <span style={{ color: 'var(--brand-cyan)', fontWeight: 700, textAlign: 'right' }}>Smart</span>
          <span style={{ color: 'var(--brand-cyan)', fontWeight: 700, textAlign: 'right' }}>ESG</span>
          <span style={{ color: 'var(--brand-cyan)', fontWeight: 700, textAlign: 'right' }}>Risk</span>
          <span style={{ color: 'var(--brand-cyan)', fontWeight: 700, textAlign: 'right' }}>Return</span>

          {rankings.map(asset => {
            const isSelected = selectedAssets.some(a => a.name === asset.name);
            return (
              <React.Fragment key={asset.rank}>
                <span className="font-mono" style={{ color: asset.rank <= 3 ? 'var(--brand-emerald)' : 'var(--text-secondary)', fontWeight: 700 }}>
                  {asset.rank <= 3 ? ['🥇', '🥈', '🥉'][asset.rank - 1] : asset.rank}
                </span>
                <span style={{ color: isSelected ? 'white' : 'var(--text-secondary)', fontWeight: isSelected ? 700 : 400 }}>
                  {asset.name} {isSelected ? '✓' : ''}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>{asset.sector}</span>
                <span className="font-mono" style={{ textAlign: 'right', color: asset.compositeScore >= 60 ? 'var(--brand-emerald)' : 'var(--brand-amber)' }}>
                  {asset.compositeScore.toFixed(1)}
                </span>
                <span className="font-mono" style={{ textAlign: 'right', color: (asset.esgScore || 0) >= 70 ? '#4ade80' : '#fbbf24' }}>
                  {asset.esgScore || '-'}
                </span>
                <span className="font-mono" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>{asset.risk}/10</span>
                <span className="font-mono" style={{ textAlign: 'right', color: asset.expectedReturn > 0.1 ? 'var(--brand-emerald)' : 'white' }}>
                  {(asset.expectedReturn * 100).toFixed(1)}%
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Bottom Row: Diversification Recs + Alternative Suggestions */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px' }}>🎯 Diversification Recommendations</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {diversificationRecs.map((rec, i) => (
              <div key={i} style={{ padding: '8px', background: 'var(--bg-slate-dark)', borderRadius: '4px', fontSize: '11px', color: 'var(--text-secondary)', borderLeft: '3px solid var(--brand-cyan)' }}>
                {rec}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px' }}>🔄 Alternative Investment Suggestions</h3>
          {alternativeSuggestions.length === 0 ? (
            <div style={{ padding: '8px', background: 'var(--bg-slate-dark)', borderRadius: '4px', fontSize: '11px', color: 'var(--brand-emerald)', borderLeft: '3px solid var(--brand-emerald)' }}>
              All selected assets are optimal. No alternatives recommended.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {alternativeSuggestions.map((sug, i) => (
                <div key={i} style={{ padding: '8px', background: 'var(--bg-slate-dark)', borderRadius: '4px', fontSize: '11px', borderLeft: '3px solid var(--brand-amber)' }}>
                  <span style={{ color: 'var(--brand-red)' }}>{sug.original}</span>
                  <span style={{ color: 'var(--text-secondary)' }}> → </span>
                  <span style={{ color: 'var(--brand-emerald)' }}>{sug.alternative}</span>
                  <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>{sug.reason}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
