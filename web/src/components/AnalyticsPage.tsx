import { useMemo, useState } from 'react';
import type { Asset, OptimizationResult, HealthReportResult } from '../engine/types';
import { PortfolioOptimizerEngine } from '../engine/PortfolioOptimizer';
import { computePortfolioMetrics } from '../engine/portfolioMetrics';

interface AnalyticsPageProps {
  dataset: Asset[];
  optimizationResult: OptimizationResult;
  healthReport: HealthReportResult;
}

const HORIZONS = [12, 18, 24, 36] as const;

const ICON_MAP: Record<string, string> = {
  Technology: 'database',
  Healthcare: 'biotech',
  Energy: 'bolt',
  Banking: 'account_balance',
};

const card = {
  background: 'var(--surface-container)',
  border: '1px solid var(--outline-variant)',
  borderRadius: 12,
} as const;

export function AnalyticsPage({ dataset, optimizationResult }: AnalyticsPageProps) {
  const [maxRisk, setMaxRisk] = useState(10);
  const [horizon, setHorizon] = useState<(typeof HORIZONS)[number]>(18);
  const selected = optimizationResult.selectedAssets;

  // Ranking: the engine's merge sort (O(n log n)) on smart score, filtered by the risk tolerance.
  const ranked = useMemo(() => PortfolioOptimizerEngine.rankInvestments(dataset).filter(a => a.risk <= maxRisk).slice(0, 5), [dataset, maxRisk]);
  const metrics = useMemo(() => computePortfolioMetrics(selected), [selected]);

  const expectedProfit = optimizationResult.totalExpectedReturnsSum; // $M per year
  const r = optimizationResult.averageWeightedReturn; // fraction per year
  const start = optimizationResult.spentBudget;
  const years = horizon / 12;
  const profitOverHorizon = start * (Math.pow(1 + r, years) - 1);

  // Expected path and 95% band from the sample annual volatility: V·exp(μt ± 1.96σ√t)
  const forecast = useMemo(() => {
    if (!metrics || start <= 0) return null;
    const sigma = metrics.annualVolatility;
    const mu = Math.log(1 + r);
    const pts = Array.from({ length: 25 }, (_, k) => {
      const t = (k / 24) * years;
      return {
        t,
        mid: start * Math.exp(mu * t),
        lo: start * Math.exp(mu * t - 1.96 * sigma * Math.sqrt(t)),
        hi: start * Math.exp(mu * t + 1.96 * sigma * Math.sqrt(t)),
      };
    });
    const lo = Math.min(...pts.map(p => p.lo));
    const hi = Math.max(...pts.map(p => p.hi));
    const x = (k: number) => (k / 24) * 600;
    const y = (v: number) => 240 - ((v - lo) / (hi - lo || 1)) * 225;
    const mid = pts.map((p, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(p.mid).toFixed(1)}`).join(' ');
    const band = `${pts.map((p, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(p.hi).toFixed(1)}`).join(' ')} ${[...pts].reverse().map((p, k) => `L${x(24 - k).toFixed(1)},${y(p.lo).toFixed(1)}`).join(' ')} Z`;
    return { mid, band, end: pts[24], sigma };
  }, [metrics, start, r, years]);

  const trend = metrics ? (metrics.sma50 >= metrics.ema200 ? 'Bullish' : 'Bearish') : '—';
  const maxProfit = Math.max(...selected.map(a => a.expectedReturn * a.cost), 1e-9);

  return (
    <div className="rsp-pad" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Top Row */}
      <div className="rsp-grid" style={{ display: 'grid', gridTemplateColumns: '4fr 8fr', gap: 20 }}>

        {/* Parameter Tuning */}
        <div style={{ ...card, padding: 16, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="section-label">Predictive Parameter Tuning</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 18 }}>settings_input_component</span>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 11, fontWeight: 500, color: 'var(--on-surface-variant)' }}>
              <label htmlFor="an-risk">MAX ASSET RISK (RANKING FILTER)</label>
              <span style={{ fontFamily: 'JetBrains Mono', color: 'var(--primary)' }}>
                {maxRisk <= 3 ? 'Conservative' : maxRisk <= 6 ? 'Moderate' : 'Aggressive'} (≤ {maxRisk})
              </span>
            </div>
            <input id="an-risk" type="range" min={1} max={10} value={maxRisk} onChange={e => setMaxRisk(Number(e.target.value))} />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 11, fontWeight: 500, color: 'var(--on-surface-variant)' }}>
              <span>TIME HORIZON</span>
              <span style={{ fontFamily: 'JetBrains Mono', color: 'var(--primary)' }}>{horizon} Months</span>
            </div>
            <div style={{ display: 'flex', gap: 4 }} role="group" aria-label="Time horizon">
              {HORIZONS.map(t => (
                <button key={t} type="button" className="focus-ring" aria-pressed={t === horizon} onClick={() => setHorizon(t)} style={{
                  flex: 1, padding: '6px 0', fontSize: 10, fontWeight: 700,
                  border: '1px solid var(--outline-variant)', borderRadius: 4, cursor: 'pointer',
                  background: t === horizon ? 'var(--surface-high)' : 'transparent',
                  color: t === horizon ? 'var(--on-surface)' : 'var(--on-surface-variant)'
                }}>{t}M</button>
              ))}
            </div>
          </div>

          <p style={{ fontSize: 11, color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>
            The forecast compounds the portfolio's expected return over the horizon; the band uses the volatility of the seeded sample price series.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="rsp-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={{ ...card, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <p className="section-label">Expected Profit ({horizon}M)</p>
                <h4 style={{ fontFamily: 'JetBrains Mono', fontSize: 32, fontWeight: 700, color: 'var(--on-surface)', marginTop: 8, lineHeight: 1 }}>
                  ${profitOverHorizon.toFixed(2)}M
                </h4>
              </div>
              <div style={{
                padding: '2px 8px', background: 'var(--success-soft)', border: '1px solid transparent', borderRadius: 999,
                display: 'flex', alignItems: 'center', gap: 4
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 12, color: 'var(--success-text)' }}>trending_up</span>
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--success-text)' }}>+{(r * 100).toFixed(1)}%/yr</span>
              </div>
            </div>
            {/* Profit contribution per selected asset */}
            <div style={{ height: 60, display: 'flex', alignItems: 'flex-end', gap: 3, marginTop: 12 }} role="img"
              aria-label={`Annual profit by asset, $${expectedProfit.toFixed(2)}M in total`}>
              {selected.map(a => (
                <div key={a.name} className="grow-y" title={`${a.name}: +$${(a.expectedReturn * a.cost).toFixed(2)}M/yr`} style={{
                  flex: 1, height: `${Math.max(4, ((a.expectedReturn * a.cost) / maxProfit) * 100)}%`, borderRadius: 4, background: 'var(--success)'
                }} />
              ))}
            </div>
            <p style={{ fontSize: 10, color: 'var(--on-surface-variant)', marginTop: 6 }}>Bars: annual profit per selected asset</p>
          </div>

          <div style={{ ...card, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p className="section-label">Moving Average Trend</p>
                <h4 style={{ fontSize: 32, fontWeight: 700, color: 'var(--on-surface)', marginTop: 8 }}>{trend}</h4>
              </div>
              <span className="material-symbols-outlined" style={{ color: 'var(--on-surface-variant)' }}>timeline</span>
            </div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {metrics ? [
                { label: 'SMA (50D)', val: `$${metrics.sma50.toFixed(2)}M` },
                { label: 'EMA (200D)', val: `$${metrics.ema200.toFixed(2)}M` },
              ].map(m => (
                <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--on-surface-variant)' }}>{m.label}</span>
                  <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--on-surface)' }}>{m.val}</span>
                </div>
              )) : <span style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>No assets selected.</span>}
              <p style={{ fontSize: 10, color: 'var(--on-surface-variant)' }}>Of the portfolio's sample value series; bullish when SMA-50 ≥ EMA-200.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Row: Forecast + Ranking */}
      <div className="rsp-grid" style={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 20 }}>
        <div style={{ ...card, overflow: 'hidden' }}>
          <div style={{
            padding: '10px 16px', background: 'var(--surface-high)', borderBottom: '1px solid var(--outline-variant)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap'
          }}>
            <span className="section-label">{horizon}-Month Projection &amp; 95% Interval</span>
            <div style={{ display: 'flex', gap: 12 }}>
              {[['var(--brand)', 'Expected'], ['color-mix(in srgb, var(--brand) 25%, transparent)', '95% Interval']].map(([c, l]) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
                  <span style={{ fontSize: 10, color: 'var(--on-surface-variant)' }}>{l}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ padding: 16, position: 'relative' }}>
            {forecast ? (
              <>
                <svg width="100%" height="200" viewBox="0 0 600 250" preserveAspectRatio="none" role="img"
                  aria-label={`Projected value after ${horizon} months: $${forecast.end.mid.toFixed(1)}M, 95% interval $${forecast.end.lo.toFixed(1)}M to $${forecast.end.hi.toFixed(1)}M`}>
                  <path d={forecast.band} style={{ fill: 'var(--brand)', opacity: 0.12 }} />
                  <path key={forecast.mid} className="draw-in" pathLength={1} d={forecast.mid} fill="none" style={{ stroke: 'var(--brand)' }} strokeWidth="3" vectorEffect="non-scaling-stroke" />
                </svg>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--on-surface-variant)', paddingTop: 4 }}>
                  {[0, 0.25, 0.5, 0.75, 1].map(f => <span key={f}>{f === 0 ? 'Now' : `+${Math.round(horizon * f)}M`}</span>)}
                </div>
                <div style={{
                  position: 'absolute', top: 12, right: 12, background: 'var(--card-bg)',
                  border: '1px solid var(--outline-variant)', borderRadius: 12, padding: 14, boxShadow: 'var(--shadow-pop)'
                }}>
                  <p style={{ fontSize: 11, color: 'var(--on-surface-variant)', marginBottom: 4 }}>
                    In {horizon}M: <span style={{ color: 'var(--on-surface)', fontWeight: 700 }}>${forecast.end.mid.toFixed(1)}M</span>
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--on-surface-variant)', marginBottom: 4 }}>
                    95%: <span style={{ color: 'var(--on-surface)', fontWeight: 700 }}>${forecast.end.lo.toFixed(1)}M – ${forecast.end.hi.toFixed(1)}M</span>
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>
                    Volatility: <span style={{ color: 'var(--on-surface)', fontWeight: 700 }}>{(forecast.sigma * 100).toFixed(1)}%/yr</span>
                  </p>
                </div>
              </>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--on-surface-variant)', padding: 24 }}>No assets are selected, so there is nothing to project.</p>
            )}
          </div>
        </div>

        <div style={{ ...card, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{
            padding: '10px 16px', background: 'var(--surface-high)', borderBottom: '1px solid var(--outline-variant)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <span className="section-label">Top Investment Opportunities</span>
            <span style={{ fontSize: 10, color: 'var(--on-surface-variant)' }}>merge sort · risk ≤ {maxRisk}</span>
          </div>
          <div style={{ flex: 1, overflowX: 'auto' }}>
            {ranked.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--on-surface-variant)', padding: 16 }}>No asset has a risk score of {maxRisk} or less.</p>
            ) : (
              <table className="data-table" style={{ minWidth: 260 }}>
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Risk</th>
                    <th style={{ textAlign: 'right' }}>Smart Score</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.map((a, i) => (
                    <tr key={a.name}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--surface-highest)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>{ICON_MAP[a.sector] ?? 'trending_up'}</span>
                          </div>
                          <div>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--on-surface)' }}>{a.name}</p>
                            <p style={{ fontSize: 10, color: 'var(--on-surface-variant)' }}>{a.sector}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td-mono">{a.risk}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span className="td-mono" style={{ color: i < 2 ? 'var(--success-text)' : 'var(--on-surface)' }}>{a.compositeScore.toFixed(1)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
