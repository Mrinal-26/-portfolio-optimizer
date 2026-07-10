import { useState, useMemo } from 'react';
import type { OptimizationResult, HealthReportResult, Asset } from '../engine/types';

interface AnalyticsPageProps {
  optimizationResult: OptimizationResult;
  healthReport: HealthReportResult;
  budgetConstraint: number;
  dataset: Asset[];
}

type RankingMode = 'Composite' | 'Return' | 'Risk' | 'Liquidity';
type TimeHorizon = '1Y' | '3Y' | '5Y' | '10Y';

export function AnalyticsPage({ optimizationResult, budgetConstraint, dataset }: AnalyticsPageProps) {
  const [riskTolerance, setRiskTolerance] = useState(4);
  const [showToast, setShowToast] = useState(false);
  const [timeHorizon, setTimeHorizon] = useState<TimeHorizon>('3Y');
  const [rankingMode, setRankingMode] = useState<RankingMode>('Composite');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [showFullRanking, setShowFullRanking] = useState(false);

  // Map time horizon to multiplication factor for projections
  const horizonFactors: Record<TimeHorizon, number> = {
    '1Y': 1.0,
    '3Y': 2.5,
    '5Y': 4.0,
    '10Y': 8.0,
  };

  const currentFactor = horizonFactors[timeHorizon];

  // Dynamic ranking based on mode, risk tolerance, and dataset
  const ranked = useMemo(() => {
    const scored = dataset.map(a => {
      // Calculate composite score dynamically using riskTolerance
      // Lower risk tolerance penalizes risk more, higher risk tolerance prioritizes returns
      const returnWeight = riskTolerance;
      const riskWeight = 11 - riskTolerance;
      const liquidityWeight = 2;

      const compositeScore = (a.expectedReturn * 100 * returnWeight + (10 - a.risk) * 10 * riskWeight + a.liquidity * 10 * liquidityWeight) / 10;
      return { ...a, compositeScore };
    });

    const sorted = [...scored].sort((a, b) => {
      if (rankingMode === 'Return') return b.expectedReturn - a.expectedReturn;
      if (rankingMode === 'Risk') return a.risk - b.risk; // lower is better
      if (rankingMode === 'Liquidity') return b.liquidity - a.liquidity;
      return b.compositeScore - a.compositeScore;
    });

    return sorted;
  }, [dataset, riskTolerance, rankingMode]);

  const topRanked = useMemo(() => ranked.slice(0, 5), [ranked]);

  const expectedProfit = optimizationResult.totalExpectedReturnsSum * currentFactor;
  const growthPct = optimizationResult.averageWeightedReturn * currentFactor * 100;

  const handleRiskChange = (v: number) => {
    setRiskTolerance(v);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2200);
  };

  const handleCycleRankingMode = () => {
    const modes: RankingMode[] = ['Composite', 'Return', 'Risk', 'Liquidity'];
    const currentIndex = modes.indexOf(rankingMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    setRankingMode(modes[nextIndex]);
  };

  const ICON_MAP: Record<string, string> = {
    Technology: 'database',
    Healthcare: 'biotech',
    Energy: 'bolt',
    Finance: 'account_balance',
    Utilities: 'cloud_queue',
  };

  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Top Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '4fr 8fr', gap: 20 }}>

        {/* Parameter Tuning */}
        <div style={{
          background: 'var(--surface-container)',
          border: '1px solid var(--outline-variant)',
          borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 20
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="section-label">Predictive Parameter Tuning</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 18 }}>settings_input_component</span>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 11, fontWeight: 500, color: 'var(--on-surface-variant)' }}>
              <span>RISK TOLERANCE</span>
              <span style={{ fontFamily: 'JetBrains Mono', color: 'var(--primary)' }}>
                {riskTolerance <= 3 ? 'Conservative' : riskTolerance <= 6 ? 'Moderate' : 'Aggressive'} ({riskTolerance}.{riskTolerance * 2})
              </span>
            </div>
            <input
              type="range" min={1} max={10} value={riskTolerance}
              onChange={e => handleRiskChange(Number(e.target.value))}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 11, fontWeight: 500, color: 'var(--on-surface-variant)' }}>
              <span>TIME HORIZON</span>
              <span style={{ fontFamily: 'JetBrains Mono', color: 'var(--primary)' }}>{timeHorizon === '1Y' ? '1 Year' : `${timeHorizon.replace('Y', '')} Years`}</span>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['1Y', '3Y', '5Y', '10Y'] as TimeHorizon[]).map(t => (
                <button key={t} onClick={() => setTimeHorizon(t)} style={{
                  flex: 1, padding: '4px 0', fontSize: 10, fontWeight: 700,
                  border: '1px solid var(--outline-variant)',
                  borderRadius: 4, cursor: 'pointer',
                  background: t === timeHorizon ? 'var(--surface-high)' : 'transparent',
                  color: t === timeHorizon ? 'var(--on-surface)' : 'var(--on-surface-variant)'
                }}>{t}</button>
              ))}
            </div>
          </div>

          {/* AI status */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: 10, background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8
          }}>
            <span className="material-symbols-outlined animate-pulse-gold" style={{ color: '#F59E0B', fontSize: 18 }}>
              auto_awesome
            </span>
            <span style={{ fontSize: 11, color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>
              Optimizing projections based on current risk vector shifts...
            </span>
          </div>
        </div>

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={{
            background: 'var(--surface-container)',
            border: '1px solid var(--outline-variant)',
            borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p className="section-label">Expected Profit Value</p>
                <h4 style={{ fontFamily: 'JetBrains Mono', fontSize: 36, fontWeight: 700, color: 'var(--on-surface)', marginTop: 8, lineHeight: 1 }}>
                  ${(expectedProfit * budgetConstraint / 10).toFixed(0)}K
                </h4>
              </div>
              <div style={{
                padding: '2px 8px', background: 'rgba(16,185,129,0.1)',
                border: '1px solid rgba(16,185,129,0.2)', borderRadius: 999,
                display: 'flex', alignItems: 'center', gap: 4
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 12, color: '#34d399' }}>trending_up</span>
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#34d399' }}>+{growthPct.toFixed(1)}%</span>
              </div>
            </div>
            {/* Mini bars */}
            <div style={{ height: 60, display: 'flex', alignItems: 'flex-end', gap: 3, marginTop: 12, opacity: 0.6 }}>
              {[30, 45, 40, 60, 55, 75, 90].map((h, i) => (
                <div key={i} style={{
                  flex: 1, height: `${h}%`, borderRadius: 3,
                  background: `rgba(190,198,224,${0.2 + i * 0.05})`
                }} />
              ))}
            </div>
          </div>

          <div style={{
            background: 'var(--surface-container)',
            border: '1px solid var(--outline-variant)',
            borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p className="section-label">Moving Average Trend</p>
                <h4 style={{ fontSize: 32, fontWeight: 700, color: 'var(--on-surface)', marginTop: 8 }}>Bullish</h4>
              </div>
              <span className="material-symbols-outlined" style={{ color: 'var(--on-surface-variant)' }}>timeline</span>
            </div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'SMA (50D)', val: `$${(124.20 * currentFactor).toFixed(2)}` },
                { label: 'EMA (200D)', val: `$${(118.90 * currentFactor).toFixed(2)}` },
              ].map(m => (
                <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--on-surface-variant)' }}>{m.label}</span>
                  <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--on-surface)' }}>{m.val}</span>
                </div>
              ))}
              <div className="progress-track" style={{ height: 4 }}>
                <div className="progress-fill" style={{ width: '72%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Row: Forecast + Ranking */}
      <div style={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 20 }}>

        {/* Forecast Panel */}
        <div style={{
          background: 'var(--surface-container)',
          border: '1px solid var(--outline-variant)',
          borderRadius: 12, overflow: 'hidden'
        }}>
          <div style={{
            padding: '10px 16px', background: 'var(--surface-high)',
            borderBottom: '1px solid var(--outline-variant)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <span className="section-label">{timeHorizon} Growth Projection & Confidence Intervals</span>
            <div style={{ display: 'flex', gap: 12 }}>
              {[['var(--primary)', 'Expected'], ['rgba(190,198,224,0.3)', '95% Conf. Interval']].map(([c, l]) => (
                <div key={l as string} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: c as string }} />
                  <span style={{ fontSize: 10, color: 'var(--on-surface-variant)' }}>{l as string}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ padding: 16, position: 'relative' }}>
            <svg width="100%" height="200" viewBox="0 0 600 250" style={{ overflow: 'visible' }}>
              <defs>
                <linearGradient id="grad-forecast" x1="0%" x2="100%" y1="0%" y2="0%">
                  <stop offset="0%" stopColor="#bec6e0" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#bec6e0" stopOpacity="0.3" />
                </linearGradient>
              </defs>
              <path d="M0 200 Q 150 150, 300 180 T 600 80 L 600 250 L 0 250 Z" fill="url(#grad-forecast)" />
              <path d="M0 200 Q 150 150, 300 180 T 600 80" fill="none" stroke="#bec6e0" strokeWidth="3" style={{ filter: 'drop-shadow(0 0 4px #bec6e0)' }} />
              <circle cx="450" cy="130" r="4" fill="#bec6e0" />
              <line x1="450" y1="130" x2="450" y2="256" stroke="#bec6e0" strokeDasharray="4" strokeWidth="1" />
            </svg>
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--on-surface-variant)', paddingTop: 4
            }}>
              {['OCT 23', 'JAN 24', 'APR 24', 'JUL 24', 'OCT 24'].map(m => <span key={m}>{m}</span>)}
            </div>

            {/* Floating badge */}
            <div style={{
              position: 'absolute', top: 12, right: 12,
              background: 'rgba(53,52,54,0.85)',
              backdropFilter: 'blur(8px)',
              border: '1px solid var(--outline-variant)',
              borderRadius: 10, padding: 14, boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <span className="material-symbols-outlined" style={{ color: '#F59E0B', fontSize: 18 }}>verified</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--on-surface)' }}>QUANT MODEL V4.2</span>
              </div>
              <p style={{ fontSize: 11, color: 'var(--on-surface-variant)', marginBottom: 4 }}>
                Confidence: <span style={{ color: 'var(--on-surface)', fontWeight: 700 }}>88.4%</span>
              </p>
              <p style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>
                Volatility: <span style={{ color: 'var(--on-surface)', fontWeight: 700 }}>Low (14.2)</span>
              </p>
            </div>
          </div>
        </div>

        {/* Top Investment Opportunities Ranking */}
        <div style={{
          background: 'var(--surface-container)',
          border: '1px solid var(--outline-variant)',
          borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column'
        }}>
          <div style={{
            padding: '10px 16px', background: 'var(--surface-high)',
            borderBottom: '1px solid var(--outline-variant)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <span className="section-label">Top Opportunities ({rankingMode})</span>
            <span className="material-symbols-outlined" onClick={handleCycleRankingMode} style={{ fontSize: 18, color: 'var(--primary)', cursor: 'pointer' }}>filter_list</span>
          </div>
          <div style={{ flex: 1, overflowX: 'auto' }}>
            <table className="data-table" style={{ minWidth: 260 }}>
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Stability</th>
                  <th style={{ textAlign: 'right' }}>Score / Val</th>
                </tr>
              </thead>
              <tbody>
                {topRanked.map((a, i) => {
                  const score = parseFloat((a.compositeScore).toFixed(1));
                  const dots = Math.round(score / 25);
                  let displayVal = score.toFixed(1);
                  if (rankingMode === 'Return') displayVal = `+${(a.expectedReturn * 100).toFixed(1)}%`;
                  if (rankingMode === 'Risk') displayVal = `${a.risk} / 10`;
                  if (rankingMode === 'Liquidity') displayVal = `${a.liquidity} / 10`;

                  return (
                    <tr key={a.name} onClick={() => setSelectedAsset(a)} style={{ cursor: 'pointer' }}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: 8,
                            background: 'var(--surface-highest)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>
                              {ICON_MAP[a.sector] ?? 'trending_up'}
                            </span>
                          </div>
                          <div>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--on-surface)' }}>{a.name}</p>
                            <p style={{ fontSize: 10, color: 'var(--on-surface-variant)' }}>{a.sector}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 3 }}>
                          {[1, 2, 3, 4].map(d => (
                            <div key={d} style={{
                              height: 6, width: 16, borderRadius: 999,
                              background: d <= dots ? 'var(--primary)' : 'var(--outline-variant)'
                            }} />
                          ))}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span className="td-mono" style={{ color: i < 2 ? '#34d399' : 'var(--on-surface)' }}>
                          {displayVal}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ padding: 12, borderTop: '1px solid var(--outline-variant)' }}>
            <button className="btn btn-ghost" onClick={() => setShowFullRanking(true)} style={{ width: '100%', justifyContent: 'center', fontSize: 10, textTransform: 'uppercase' }}>
              VIEW FULL RANKING ANALYSIS
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }}>
        {[
          { label: 'Sector Rotation Forecast', val: 'Fintech', sub: '+4.2% Momentum', subColor: '#34d399', icon: 'hub' },
          { label: 'Alpha Signal Integrity', val: '99.2%', sub: 'Calibrated', subColor: 'var(--primary)', icon: 'security' },
          { label: 'Sentiment Correlation', val: 'Strong', sub: 'Correction Impending', subColor: 'var(--tertiary)', icon: 'psychology' },
        ].map(card => (
          <div key={card.label} style={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 12, padding: 16, position: 'relative', overflow: 'hidden'
          }}>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <p className="section-label" style={{ marginBottom: 8 }}>{card.label}</p>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
                <h5 style={{ fontSize: 24, fontWeight: 700, color: 'var(--on-surface)' }}>{card.val}</h5>
                <span style={{ fontSize: 10, color: card.subColor, marginBottom: 3 }}>{card.sub}</span>
              </div>
            </div>
            <div style={{ position: 'absolute', right: 0, bottom: 0, opacity: 0.1 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 64 }}>{card.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Asset Detail Overlay Panel */}
      {selectedAsset && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div className="glass-card" style={{
            width: 450, padding: 24, position: 'relative', display: 'flex',
            flexDirection: 'column', gap: 16, background: '#131315', border: '1px solid var(--outline-variant)'
          }}>
            <button
              onClick={() => setSelectedAsset(null)}
              style={{
                position: 'absolute', top: 12, right: 12, background: 'none',
                border: 'none', color: 'var(--on-surface-variant)', cursor: 'pointer'
              }}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <h3 style={{ fontSize: 18, fontWeight: 700 }}>Asset Analytical Snapshot</h3>
            <div>
              <h2 style={{ fontSize: 22, color: 'var(--primary)' }}>{selectedAsset.name}</h2>
              <p style={{ color: 'var(--on-surface-variant)' }}>Sector: {selectedAsset.sector}</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, borderTop: '1px solid var(--outline-variant)', paddingTop: 16 }}>
              <div>
                <p className="section-label">EXPECTED RETURN</p>
                <p style={{ fontSize: 18, fontWeight: 700, color: '#34d399' }}>+{(selectedAsset.expectedReturn * 100).toFixed(1)}%</p>
              </div>
              <div>
                <p className="section-label">COST (MILLIONS)</p>
                <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--on-surface)' }}>${selectedAsset.cost}M</p>
              </div>
              <div>
                <p className="section-label">RISK FACTOR</p>
                <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--error)' }}>{selectedAsset.risk} / 10</p>
              </div>
              <div>
                <p className="section-label">LIQUIDITY RATING</p>
                <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary)' }}>{selectedAsset.liquidity} / 10</p>
              </div>
            </div>
            {selectedAsset.esgScore && (
              <div style={{ borderTop: '1px solid var(--outline-variant)', paddingTop: 16 }}>
                <p className="section-label">COMPOSITE ESG SCORE</p>
                <p style={{ fontSize: 18, fontWeight: 700, color: '#34d399' }}>{selectedAsset.esgScore} / 100</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Ranking Modal */}
      {showFullRanking && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 90,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div className="glass-card" style={{
            width: 600, maxHeight: '80vh', padding: 24, position: 'relative',
            display: 'flex', flexDirection: 'column', gap: 16, background: '#131315',
            border: '1px solid var(--outline-variant)', overflowY: 'auto'
          }}>
            <button
              onClick={() => setShowFullRanking(false)}
              style={{
                position: 'absolute', top: 12, right: 12, background: 'none',
                border: 'none', color: 'var(--on-surface-variant)', cursor: 'pointer'
              }}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 700 }}>Complete Asset Ranking</h3>
              <p style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>Sorted by {rankingMode} ({timeHorizon} horizon)</p>
            </div>
            <table className="data-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Asset</th>
                  <th>Sector</th>
                  <th style={{ textAlign: 'right' }}>Score / Value</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((a, i) => {
                  let displayVal = a.compositeScore.toFixed(1);
                  if (rankingMode === 'Return') displayVal = `+${(a.expectedReturn * 100).toFixed(1)}%`;
                  if (rankingMode === 'Risk') displayVal = `${a.risk} / 10`;
                  if (rankingMode === 'Liquidity') displayVal = `${a.liquidity} / 10`;

                  return (
                    <tr key={a.name}>
                      <td style={{ fontWeight: 700, color: 'var(--primary)' }}>#{i + 1}</td>
                      <td style={{ fontWeight: 600 }}>{a.name}</td>
                      <td>{a.sector}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{displayVal}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Toast */}
      <div style={{
        position: 'fixed', bottom: 24, right: 24,
        padding: '12px 16px',
        background: 'var(--primary-container)',
        border: '1px solid var(--primary)',
        color: 'var(--primary)',
        borderRadius: 10, boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        display: 'flex', alignItems: 'center', gap: 10,
        transform: showToast ? 'translateY(0)' : 'translateY(80px)',
        opacity: showToast ? 1 : 0,
        transition: 'all 0.3s cubic-bezier(0.34,1.56,0.64,1)',
        pointerEvents: 'none'
      }}>
        <span className="material-symbols-outlined">sync</span>
        <span className="section-label">Recalculating ranking based on new risk tolerance...</span>
      </div>
    </div>
  );
}
