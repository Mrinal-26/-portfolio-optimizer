import { useMemo } from 'react';
import type { Asset, OptimizationResult, HealthReportResult } from '../engine/types';
import { PortfolioOptimizerEngine } from '../engine/PortfolioOptimizer';
import { computePortfolioMetrics } from '../engine/portfolioMetrics';

interface ESGPageProps {
  dataset: Asset[];
  optimizationResult: OptimizationResult;
  healthReport: HealthReportResult;
}

function esgColor(score: number) {
  return score >= 75 ? 'var(--success-text)' : score >= 55 ? 'var(--brand-text)' : 'var(--warning-text)';
}

export function ESGPage({ dataset, optimizationResult, healthReport }: ESGPageProps) {
  const selected = optimizationResult.selectedAssets;
  const metrics = useMemo(() => computePortfolioMetrics(selected), [selected]);
  const hs = healthReport.overallHealthScore;
  const healthGrade = hs >= 80 ? 'Excellent' : hs >= 60 ? 'Good' : hs >= 40 ? 'Average' : 'Poor';

  // Cost-weighted ESG of the holdings, plus the best and worst holding.
  const esg = useMemo(() => {
    if (selected.length === 0) return null;
    const total = selected.reduce((s, a) => s + a.cost, 0);
    const weighted = selected.reduce((s, a) => s + (a.esgScore ?? 50) * a.cost, 0) / total;
    const sorted = [...selected].sort((a, b) => (b.esgScore ?? 50) - (a.esgScore ?? 50));
    return { weighted, best: sorted[0], worst: sorted[sorted.length - 1] };
  }, [selected]);

  const suggestions = useMemo(() => {
    const short = (name: string) => name.replace(/ \(.*\)$/, '');
    const rebal = (optimizationResult.rebalancingSuggestions ?? [])
      .map(s => ({ title: `${s.action} ${short(s.assetName)}`, msg: s.reason, tone: s.action === 'Buy' ? 'buy' : 'sell' }));
    const swaps = PortfolioOptimizerEngine.getAlternativeSuggestions(selected, dataset)
      .map(s => ({ title: `Swap ${short(s.original)} → ${short(s.alternative)}`, msg: s.reason, tone: 'info' }));
    const diversify = PortfolioOptimizerEngine.getDiversificationRecommendations(selected, dataset)
      .map(text => ({ title: 'Diversification', msg: text, tone: 'info' }));
    return [...rebal, ...swaps, ...diversify].slice(0, 5);
  }, [selected, dataset, optimizationResult.rebalancingSuggestions]);

  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const cards = esg ? [
    { key: 'Portfolio ESG', score: esg.weighted, icon: 'eco', desc: 'Cost-weighted average of the holdings’ ESG ratings.' },
    { key: 'Best holding', score: esg.best.esgScore ?? 50, icon: 'workspace_premium', desc: esg.best.name },
    { key: 'Weakest holding', score: esg.worst.esgScore ?? 50, icon: 'report', desc: esg.worst.name },
  ] : [];
  const sectionHead = { fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-2)', marginBottom: 10 } as const;

  return (
    <div className="rsp-pad" style={{ padding: 24, overflow: 'auto' }}>
      <div className="rsp-grid" style={{ display: 'grid', gridTemplateColumns: '8fr 4fr', gap: 20, maxWidth: 1440 }}>

        {/* ── Left: ESG Audit ─── */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 24, fontWeight: 600, color: 'var(--on-surface)', letterSpacing: '-0.01em' }}>ESG Portfolio Audit</h2>
            {esg && (
              <span className={`badge ${esg.weighted >= 75 ? 'badge-green' : esg.weighted >= 55 ? 'badge-blue' : 'badge-gold'}`}>
                {esg.weighted >= 75 ? 'Strong ESG profile' : esg.weighted >= 55 ? 'Moderate ESG profile' : 'Weak ESG profile'}
              </span>
            )}
          </div>

          {!esg ? (
            <p style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>No assets are selected, so there is nothing to audit. Adjust the constraints in the Portfolio Builder.</p>
          ) : (
            <div className="rsp-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
              {cards.map(c => (
                <div key={c.key} style={{
                  background: 'var(--surface-container)', border: '1px solid var(--outline-variant)', borderRadius: 8, padding: 16,
                  display: 'flex', flexDirection: 'column', gap: 10
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span className="section-label">{c.key}</span>
                    <span className="material-symbols-outlined" style={{ color: esgColor(c.score), fontSize: 20 }}>{c.icon}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4 }}>
                    <span style={{ fontSize: 48, fontWeight: 700, color: 'var(--on-surface)', lineHeight: 1 }}>{Math.round(c.score)}</span>
                    <span style={{ fontSize: 14, color: esgColor(c.score), paddingBottom: 6 }}>/ 100</span>
                  </div>
                  <div className="progress-track" style={{ height: 4 }}>
                    <div style={{ height: '100%', borderRadius: 999, background: esgColor(c.score), width: `${c.score}%` }} />
                  </div>
                  <p style={{ fontSize: 14, color: 'var(--on-surface-variant)', marginTop: 2 }}>{c.desc}</p>
                </div>
              ))}
            </div>
          )}

          {esg && (
            <div className="rsp-pad" style={{ background: 'var(--card-bg)', color: 'var(--ink)', borderRadius: 16, padding: 40, boxShadow: 'var(--shadow-card)', border: 'var(--card-border)' }}>
              <div style={{ borderBottom: '2px solid var(--border)', paddingBottom: 16, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
                <div>
                  <h3 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.01em' }}>ESG &amp; Portfolio Report</h3>
                  <p style={{ color: 'var(--ink-2)', fontWeight: 500, marginTop: 4 }}>Generated {today} · {selected.length} holdings · sample data</p>
                </div>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span className="material-symbols-outlined" style={{ color: 'var(--on-brand)', fontSize: 24 }}>analytics</span>
                </div>
              </div>

              <div className="rsp-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
                <div>
                  <h4 style={{ ...sectionHead, marginBottom: 12 }}>Selected Investments</h4>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {selected.map(a => (
                      <li key={a.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                        <span style={{ fontWeight: 600 }}>{a.name}</span>
                        <span style={{ fontFamily: 'JetBrains Mono', color: 'var(--ink-2)', whiteSpace: 'nowrap' }}>
                          {Math.round((a.cost / optimizationResult.spentBudget) * 100)}% · ESG {a.esgScore ?? '—'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <h4 style={sectionHead}>Risk-Return Ratio</h4>
                    <div style={{ background: 'var(--raised)', borderRadius: 12, padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                        <span style={{ fontSize: 28, fontWeight: 700 }}>{metrics ? metrics.sharpe.toFixed(2) : '—'}</span>
                        <span style={{ color: 'var(--ink-2)', fontSize: 11, fontWeight: 600 }}>Sharpe ratio (sample)</span>
                      </div>
                      {metrics && (
                        <p style={{ fontSize: 11, color: 'var(--ink-2)', marginTop: 4, fontWeight: 500 }}>
                          Annual volatility {(metrics.annualVolatility * 100).toFixed(1)}%, max drawdown −{(metrics.maxDrawdown * 100).toFixed(1)}%
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <h4 style={sectionHead}>Health Score</h4>
                    <div style={{ background: 'var(--raised)', borderRadius: 12, padding: 14 }}>
                      <span style={{ fontSize: 28, fontWeight: 700 }}>{healthGrade}</span>
                      <p style={{ fontSize: 11, color: 'var(--ink-2)', marginTop: 4, fontWeight: 500 }}>{Math.round(hs)}/100 Portfolio Health</p>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => window.print()} style={{
                  display: 'flex', alignItems: 'center', gap: 6, background: 'var(--ink)', color: 'var(--bg)',
                  padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>print</span>
                  Print / Save as PDF
                </button>
                <p style={{ fontSize: 10, color: 'var(--ink-2)', maxWidth: 240, lineHeight: 1.4 }}>
                  Generated from sample data for a course project. Not investment advice.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* ── Right: engine suggestions ─── */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <div style={{ background: 'var(--surface-container)', border: '1px solid var(--outline-variant)', borderRadius: 10, padding: 16 }}>
            <h3 className="section-label" style={{ color: 'var(--primary)', marginBottom: 10 }}>Rebalancing Suggestions</h3>
            <p style={{ fontSize: 14, color: 'var(--on-surface-variant)', marginBottom: 16 }}>
              From the engine's risk-to-return, liquidity and sector-coverage checks on the current selection.
            </p>
            {suggestions.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>No suggestions: the selection already passes every check.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {suggestions.map((s, k) => (
                  <div key={k} style={{
                    padding: 12, background: 'var(--surface-high)', borderRadius: 6,
                    border: `1px solid ${s.tone === 'sell' ? 'color-mix(in srgb, var(--danger) 40%, transparent)' : s.tone === 'buy' ? 'color-mix(in srgb, var(--success) 40%, transparent)' : 'var(--outline-variant)'}`,
                    display: 'flex', flexDirection: 'column', gap: 6
                  }}>
                    <span style={{ fontWeight: 600, color: s.tone === 'sell' ? 'var(--danger-text)' : s.tone === 'buy' ? 'var(--success-text)' : 'var(--on-surface)', fontSize: 14 }}>{s.title}</span>
                    <p style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>{s.msg}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
