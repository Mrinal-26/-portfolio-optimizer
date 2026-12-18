import React, { useMemo } from 'react';
import type { OptimizationResult, HealthReportResult } from '../engine/types';
import { PortfolioOptimizerEngine } from '../engine/PortfolioOptimizer';
import { computePortfolioMetrics } from '../engine/portfolioMetrics';
import { sectorColor } from '../lib/sectors';
import type { ConnectionState, LiveQuote } from '../lib/useStockData';
import { StockTicker } from './StockTicker';
import { CountUp } from './ui/ui';

interface DashboardPageProps {
  optimizationResult: OptimizationResult;
  healthReport: HealthReportResult;
  budgetConstraint: number;
  onOpenBuilder: () => void;
  quotes: Record<string, LiveQuote>;
  connectionState: ConnectionState;
  lastUpdated: Date | null;
}


const HISTORY_DAYS = 250;
const FORECAST_DAYS = 252;

export function DashboardPage({
  optimizationResult,
  healthReport,
  budgetConstraint,
  onOpenBuilder,
  quotes,
  connectionState,
  lastUpdated,
}: DashboardPageProps) {
  const selected = optimizationResult.selectedAssets;
  const sectorData = useMemo(() => {
    const sectors = optimizationResult.sectorContributions;
    return Object.entries(sectors).map(([sector, data]) => ({
      sector,
      pct: Math.round(data.percentageOfSelected),
      isRisk: data.isConcentrationRisk,
    })).sort((a, b) => b.pct - a.pct);
  }, [optimizationResult]);

  const health = Math.round(healthReport.overallHealthScore);
  const returnPct = optimizationResult.averageWeightedReturn * 100; // stored as a fraction
  const efficiency = useMemo(
    () => PortfolioOptimizerEngine.calculateEfficiency(selected, budgetConstraint),
    [selected, budgetConstraint]
  );
  const metrics = useMemo(() => computePortfolioMetrics(selected), [selected]);
  const efficiencyColor = efficiency.grade === 'Excellent' || efficiency.grade === 'Good' ? 'var(--success-text)'
    : efficiency.grade === 'Average' ? 'var(--warning-text)' : 'var(--danger-text)';
  const efficiencyFill = efficiency.grade === 'Excellent' || efficiency.grade === 'Good' ? 'var(--success)'
    : efficiency.grade === 'Average' ? 'var(--warning)' : 'var(--danger)';
  const healthColor = health >= 75 ? 'var(--success-text)' : health >= 50 ? 'var(--warning-text)' : 'var(--danger-text)';
  const healthLabel = health >= 75 ? 'High Stability' : health >= 50 ? 'Moderate' : 'At Risk';

  // Donut from stroke-dasharray segments
  const PIE_R = 40;
  const PIE_C = 2 * Math.PI * PIE_R;
  const pieSegments = sectorData.reduce<Array<{ dash: number; gap: number; offset: number; color: string; sector: string }>>(
    (segments, s) => {
      const dash = (s.pct / 100) * PIE_C;
      const offset = -segments.reduce((sum, segment) => sum + segment.dash, 0);
      return [...segments, { dash, gap: PIE_C - dash, offset, color: sectorColor(s.sector), sector: s.sector }];
    },
    []
  );

  // Sample backtest (last 250 days) + 1-year projection at the portfolio's weighted expected return
  const chart = useMemo(() => {
    if (!metrics) return null;
    const hist = metrics.values.slice(-HISTORY_DAYS);
    const last = hist[hist.length - 1];
    const daily = Math.pow(1 + optimizationResult.averageWeightedReturn, 1 / FORECAST_DAYS);
    const proj = Array.from({ length: FORECAST_DAYS + 1 }, (_, t) => last * Math.pow(daily, t));
    const all = [...hist, ...proj];
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const total = hist.length + FORECAST_DAYS;
    const x = (t: number) => (t / (total - 1)) * 1000;
    const y = (v: number) => 190 - ((v - lo) / (hi - lo || 1)) * 170;
    const histPath = hist.map((v, t) => `${t ? 'L' : 'M'}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const projPath = proj.map((v, t) => `${t ? 'L' : 'M'}${x(hist.length - 1 + t).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const area = `${histPath} ${proj.map((v, t) => `L${x(hist.length - 1 + t).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} L1000,200 L0,200 Z`;
    return { histPath, projPath, area, todayX: x(hist.length - 1), todayY: y(last), endY: y(proj[proj.length - 1]), last, end: proj[proj.length - 1], lo, hi };
  }, [metrics, optimizationResult.averageWeightedReturn]);

  if (selected.length === 0) {
    return (
      <>
        <StockTicker quotes={quotes} connectionState={connectionState} lastUpdated={lastUpdated} />
        <div className="rsp-pad" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="glass-card" style={{ padding: 32, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 32, color: 'var(--primary)' }}>account_balance_wallet</span>
            <h1 className="section-headline">No portfolio fits these constraints</h1>
            <p style={{ fontSize: 14, color: 'var(--on-surface-variant)', maxWidth: '60ch' }}>
              The knapsack found no combination of assets within a ${budgetConstraint}M budget, the risk limit and the liquidity floor.
              Raise the budget or risk limit, lower the liquidity floor, or include more assets.
            </p>
            <button type="button" className="btn btn-primary" onClick={onOpenBuilder}>
              <span className="material-symbols-outlined" aria-hidden="true">tune</span>
              Adjust constraints
            </button>
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <StockTicker quotes={quotes} connectionState={connectionState} lastUpdated={lastUpdated} />
      <div className="rsp-pad" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Hero Header */}
      <section style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <p className="section-label" style={{ marginBottom: 6 }}>Strategic Analysis</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h1 className="display-lg">
              Portfolio Health:{' '}
              <span style={{ color: healthColor }}>{health}/100</span>
            </h1>
            <span className={`badge ${health >= 75 ? 'badge-green' : health >= 50 ? 'badge-gold' : 'badge-red'}`}>{healthLabel}</span>
          </div>
        </div>
        <span className="section-label">{selected.length} assets · knapsack DP</span>
      </section>

      {/* Summary KPI Cards */}
      <section className="rsp-grid-2 stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
        <div className="stat-card" style={{ '--accent': 'var(--success)' } as React.CSSProperties}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="stat-card-label">Expected Return</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--success-text)' }}>trending_up</span>
          </div>
          <div>
            <div className="stat-card-value"><CountUp value={returnPct} format={v => `${v.toFixed(1)}%`} /></div>
            <div className="stat-card-sub">+<CountUp value={optimizationResult.totalExpectedReturnsSum} format={v => `$${v.toFixed(2)}M`} /> expected profit</div>
          </div>
        </div>

        <div className="stat-card" style={{ '--accent': 'var(--warning)' } as React.CSSProperties}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="stat-card-label">Total Risk</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)' }}>shield</span>
          </div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--on-surface)', marginBottom: 4 }}>
              {optimizationResult.totalRisk <= 10 ? 'Low' : optimizationResult.totalRisk <= 20 ? 'Medium-Low' : 'Medium'}
              <span className="td-mono" style={{ fontSize: 13, color: 'var(--on-surface-variant)', marginLeft: 8 }}>{optimizationResult.totalRisk}</span>
            </div>
            <div style={{ display: 'flex', gap: 4 }} aria-hidden="true">
              {[1, 2, 3, 4].map(i => (
                <div key={i} style={{
                  width: 8, height: 16, borderRadius: 2,
                  background: i <= Math.ceil(optimizationResult.totalRisk / 8) ? 'var(--warning)' : 'var(--raised)'
                }} />
              ))}
            </div>
          </div>
        </div>

        <div className="stat-card" style={{ '--accent': 'var(--info)' } as React.CSSProperties}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="stat-card-label">Liquidity Score</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--info-text)' }}>water_drop</span>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
              <span className="stat-card-value"><CountUp value={Math.round(optimizationResult.averageLiquidity * 10)} format={v => String(Math.round(v))} /></span>
              <span style={{ fontSize: 10, color: 'var(--on-surface-variant)' }}>/ 100</span>
            </div>
          </div>
        </div>

        <div className="stat-card" style={{ '--accent': efficiencyFill } as React.CSSProperties}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="stat-card-label">Efficiency Rating</span>
            <span className="material-symbols-outlined" style={{ color: efficiencyColor }}>verified</span>
          </div>
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: efficiencyColor }}>{efficiency.grade}</div>
            <div className="stat-card-sub" style={{ color: 'var(--on-surface-variant)' }}>score {efficiency.score.toFixed(0)} / 100</div>
          </div>
        </div>
      </section>

      {/* Charts Row */}
      <section className="rsp-grid" style={{ display: 'grid', gridTemplateColumns: '5fr 7fr', gap: 20 }}>
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ marginBottom: 20 }}>
            <span className="section-label">Portfolio Allocation</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', minHeight: 220 }}>
            <svg key={sectorData.map(s => s.sector + s.pct).join()} width={200} height={200} viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }} role="img"
              aria-label={`Allocation by sector: ${sectorData.map(s => `${s.sector} ${s.pct}%`).join(', ')}`}>
              {pieSegments.map((seg, k) => (
                <circle key={seg.sector} className="donut-seg" cx="50" cy="50" r={PIE_R} fill="transparent" stroke={seg.color} strokeWidth="20"
                  strokeDasharray={`${Math.max(seg.dash - 0.8, 0)} ${seg.gap + 0.8}`} strokeDashoffset={seg.offset}
                  style={{ '--c': PIE_C, animationDelay: `${k * 80}ms` } as React.CSSProperties} />
              ))}
            </svg>
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none' }}>
              <div style={{ fontFamily: 'JetBrains Mono', fontSize: 16, fontWeight: 700, color: 'var(--on-surface)' }}>{sectorData[0]?.sector}</div>
              <div style={{ fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Largest sector</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 8, marginTop: 16 }}>
            {sectorData.map(s => (
              <div key={s.sector} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: sectorColor(s.sector), flexShrink: 0 }} />
                <span style={{ fontSize: 10, color: 'var(--on-surface-variant)', fontWeight: 500 }}>{s.sector.toUpperCase()} ({s.pct}%)</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
            <span className="section-label">Sector Exposure</span>
            {sectorData[0]?.isRisk && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 4,
                background: 'var(--danger-soft)', border: '1px solid color-mix(in srgb, var(--danger) 30%, transparent)'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 14, color: 'var(--error)' }}>warning</span>
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--error)', textTransform: 'uppercase' }}>
                  Diversification Warning: {sectorData[0].sector} Over 40% ({sectorData[0].pct}%)
                </span>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {sectorData.map(s => (
              <div key={s.sector}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.sector}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: s.isRisk ? 'var(--tertiary)' : 'var(--on-surface-variant)' }}>{s.pct}%</span>
                </div>
                <div className="progress-track" style={{ height: 8 }}>
                  <div className="progress-fill" style={{ transform: `scaleX(${s.pct / 100})`, background: sectorColor(s.sector) }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample backtest + 1-year projection */}
      {chart && metrics && (
        <section className="glass-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
            <div>
              <p className="section-label" style={{ marginBottom: 4 }}>Sample Backtest &amp; 1-Year Projection</p>
              <p style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>
                Last {HISTORY_DAYS} days of the seeded sample price series, then growth at the portfolio's expected return
                (${chart.last.toFixed(1)}M → ${chart.end.toFixed(1)}M).
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 12, height: 2, background: 'var(--primary)', display: 'inline-block' }} />
                <span style={{ fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Sample</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 12, height: 0, display: 'inline-block', borderTop: '2px dashed var(--tertiary)' }} />
                <span style={{ fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Projected</span>
              </div>
            </div>
          </div>

          <div style={{ height: 200, position: 'relative', width: '100%' }}>
            <svg width="100%" height="100%" viewBox="0 0 1000 200" preserveAspectRatio="none" role="img"
              aria-label={`Portfolio value: sample history then projection from $${chart.last.toFixed(1)}M to $${chart.end.toFixed(1)}M`}>
              <path d={chart.area} style={{ fill: 'var(--brand)', opacity: 0.08 }} />
              <path key={`h${chart.histPath.length}${chart.last}`} className="draw-in" pathLength={1} d={chart.histPath} fill="none" style={{ stroke: 'var(--brand)' }} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
              <path d={chart.projPath} fill="none" style={{ stroke: 'var(--warning)' }} strokeWidth="2" strokeDasharray="6,4" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          {/* Labels sit at their real x positions: today is after HISTORY_DAYS of HISTORY_DAYS + FORECAST_DAYS. */}
          <div style={{ position: 'relative', height: 16, marginTop: 8, fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>
            {[
              { at: 0, label: `−${HISTORY_DAYS} days`, proj: false },
              { at: (HISTORY_DAYS - 1) / (HISTORY_DAYS + FORECAST_DAYS - 1), label: 'Today', proj: false },
              { at: (HISTORY_DAYS - 1 + FORECAST_DAYS / 2) / (HISTORY_DAYS + FORECAST_DAYS - 1), label: '+6 mo', proj: true },
              { at: 1, label: '+12 mo', proj: true },
            ].map(l => (
              <span key={l.label} style={{
                position: 'absolute', left: `${l.at * 100}%`, whiteSpace: 'nowrap',
                transform: l.at === 0 ? 'none' : l.at === 1 ? 'translateX(-100%)' : 'translateX(-50%)',
                color: l.proj ? 'var(--tertiary)' : undefined,
              }}>{l.label}</span>
            ))}
          </div>

          <div className="rsp-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 24, marginTop: 24, paddingTop: 24, borderTop: '1px solid var(--outline-variant)' }}>
            {[
              { icon: 'rocket_launch', color: 'var(--primary)', bg: 'var(--brand-soft)', label: 'Sharpe Ratio', value: `${metrics.sharpe.toFixed(2)} (sample, rf = 0)` },
              { icon: 'bolt', color: 'var(--warning-text)', bg: 'var(--warning-soft)', label: 'Max Drawdown', value: `−${(metrics.maxDrawdown * 100).toFixed(1)}% (sample, 3 years)` },
              {
                icon: 'hub', color: 'var(--success-text)', bg: 'var(--success-soft)', label: 'Avg. Correlation',
                value: metrics.avgCorrelation === null ? 'n/a (one asset)' : `${metrics.avgCorrelation.toFixed(2)} between daily returns`,
              },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ padding: 8, background: item.bg, borderRadius: 8 }}>
                  <span className="material-symbols-outlined" style={{ color: item.color, fontSize: 20 }}>{item.icon}</span>
                </div>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--on-surface)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</p>
                  <p style={{ fontFamily: 'JetBrains Mono', fontSize: 14, color: 'var(--on-surface-variant)', marginTop: 2 }}>{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      </div>
    </>
  );
}
