import { useMemo } from 'react';
import type { OptimizationResult, HealthReportResult } from '../engine/types';
import type { LiveQuote } from '../lib/useStockData';
import { formatScore } from '../lib/format';
import { getMarketSessionStatus } from '../lib/marketHours';

interface DashboardPageProps {
  optimizationResult: OptimizationResult;
  healthReport: HealthReportResult;
  budgetConstraint: number;
  connectionState: string;
  lastUpdated: Date | null;
  quotes: Record<string, LiveQuote>;
}

const STOCK_META: Record<string, { name: string; marketCap: string; volume: string; low52: number; high52: number }> = {
  AAPL: { name: 'Apple Inc. (AAPL)', marketCap: '$2.9T', volume: '54.2M', low52: 164.08, high52: 302.22 },
  NVDA: { name: 'NVIDIA Corporation (NVDA)', marketCap: '$3.1T', volume: '312.8M', low52: 85.62, high52: 255.30 },
  JPM:  { name: 'JPMorgan Chase & Co. (JPM)', marketCap: '$590B', volume: '8.4M', low52: 136.56, high52: 345.20 },
  BAC:  { name: 'Bank of America Corporation (BAC)', marketCap: '$305B', volume: '32.1M', low52: 28.50, high52: 62.10 },
  JNJ:  { name: 'Johnson & Johnson (JNJ)', marketCap: '$380B', volume: '6.2M', low52: 147.22, high52: 242.00 },
  PFE:  { name: 'Pfizer Inc. (PFE)', marketCap: '$142B', volume: '24.5M', low52: 20.18, high52: 35.80 },
  XOM:  { name: 'Exxon Mobil Corporation (XOM)', marketCap: '$520B', volume: '15.3M', low52: 95.77, high52: 152.40 },
  CVX:  { name: 'Chevron Corporation (CVX)', marketCap: '$285B', volume: '7.8M', low52: 135.44, high52: 188.50 },
  MSFT: { name: 'Microsoft Corp. (MSFT)', marketCap: '$3.0T', volume: '22.1M', low52: 309.45, high52: 430.82 },
  AMZN: { name: 'Amazon.com Inc. (AMZN)', marketCap: '$1.8T', volume: '40.5M', low52: 118.35, high52: 189.77 },
  GOOGL:{ name: 'Alphabet Inc. (GOOGL)', marketCap: '$2.1T', volume: '25.3M', low52: 115.83, high52: 175.00 },
  TSLA: { name: 'Tesla Inc. (TSLA)', marketCap: '$550B', volume: '95.2M', low52: 138.80, high52: 271.00 },
  V:    { name: 'Visa Inc. (V)', marketCap: '$560B', volume: '6.8M', low52: 227.78, high52: 290.96 },
  UNH:  { name: 'UnitedHealth Group (UNH)', marketCap: '$450B', volume: '3.4M', low52: 436.38, high52: 554.70 }
};

const SYMBOLS = ['AAPL', 'NVDA', 'JPM', 'BAC', 'JNJ', 'PFE', 'XOM', 'CVX', 'MSFT', 'AMZN', 'GOOGL', 'TSLA', 'V', 'UNH'];

export function DashboardPage({ optimizationResult, healthReport, connectionState, lastUpdated, quotes }: DashboardPageProps) {
  const health = healthReport.overallHealthScore;
  const marketSession = getMarketSessionStatus();
  const healthColor = health >= 75 ? '#34d399' : health >= 50 ? '#ffb95f' : '#ffb4ab';
  const healthLabel = health >= 75 ? 'HIGH STABILITY' : health >= 50 ? 'MODERATE' : 'AT RISK';

  const riskLabel = optimizationResult.totalRisk <= 10 ? 'Low' : optimizationResult.totalRisk <= 20 ? 'Medium' : 'High';
  const riskBars = Math.min(4, Math.max(1, Math.ceil(optimizationResult.totalRisk / 8)));

  const tickerItems = useMemo(() => {
    return SYMBOLS.map(sym => {
      const q = quotes[sym];
      if (!q) return null;
      const isUp = q.changePercent >= 0;
      return { sym, price: q.price.toFixed(2), pct: Math.abs(q.changePercent).toFixed(2), isUp };
    }).filter(Boolean);
  }, [quotes]);

  const forecastSeries = useMemo(() => {
    const current = health;
    const projectedSlope =
      (optimizationResult.averageWeightedReturn * 100 * 1.8) +
      (optimizationResult.averageLiquidity * 0.35) -
      (optimizationResult.totalRisk * 0.85);
    const cappedSlope = Math.max(-5.5, Math.min(7.5, projectedSlope / 8));

    return Array.from({ length: 8 }, (_, index) => {
      const wave = Math.sin((index / 7) * Math.PI * 1.35) * 1.4;
      return Math.max(0, Math.min(100, current + cappedSlope * index + wave));
    });
  }, [health, optimizationResult.averageLiquidity, optimizationResult.averageWeightedReturn, optimizationResult.totalRisk]);

  const forecastPoints = useMemo(() => {
    const width = 760;
    const height = 210;
    const paddingX = 20;
    const paddingTop = 20;
    const usableWidth = width - paddingX * 2;
    const usableHeight = height - paddingTop - 20;

    return forecastSeries.map((value, index) => {
      const x = paddingX + (usableWidth * index) / Math.max(1, forecastSeries.length - 1);
      const y = height - 20 - (value / 100) * usableHeight;
      return { x, y, value };
    });
  }, [forecastSeries]);

  const forecastPath = forecastPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const forecastLastPoint = forecastPoints[forecastPoints.length - 1];
  const forecastArea = `${forecastPath} L ${forecastLastPoint?.x ?? 20} 190 L ${forecastPoints[0]?.x ?? 20} 190 Z`;
  const forecastNow = forecastSeries[0] ?? 0;
  const forecastEnd = forecastSeries.at(-1) ?? 0;
  const forecastDelta = forecastEnd - forecastNow;
  const isMarketOpen = marketSession.isOpen || connectionState === 'Live' || connectionState === 'Polling';
  const displayLabel = isMarketOpen ? 'Market Is LIve' : 'Market Closed';
  const statusTone = isMarketOpen
    ? (connectionState === 'Live' ? 'rgba(16,185,129,0.12)' : 'rgba(255,185,95,0.15)')
    : 'rgba(255,180,171,0.12)';
  const statusBorder = isMarketOpen
    ? (connectionState === 'Live' ? 'rgba(16,185,129,0.3)' : 'rgba(255,185,95,0.3)')
    : 'rgba(255,180,171,0.3)';
  const statusColor = isMarketOpen
    ? (connectionState === 'Live' ? '#34d399' : '#ffb95f')
    : '#ffb4ab';

  const handleRefresh = () => {
    // Force a re-stream by reopening the page (stream auto-reconnects)
    window.location.reload();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', overflow: 'visible', paddingBottom: 24 }}>

      {/* ── Scrolling Ticker Bar ── */}
      <div style={{
        height: 36, background: 'var(--surface-container)',
        borderBottom: '1px solid var(--outline-variant)',
        display: 'flex', alignItems: 'center', overflow: 'hidden',
        whiteSpace: 'nowrap', position: 'relative'
      }}>
        <div className="ticker-scroll" style={{
          display: 'inline-flex', gap: 32, paddingLeft: 24,
          animation: tickerItems.length > 0 ? 'ticker-scroll 30s linear infinite' : 'none'
        }}>
          {[...tickerItems, ...tickerItems].map((item, i) => {
            if (!item) return null;
            return (
              <span key={`${item.sym}-${i}`} style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                fontFamily: 'JetBrains Mono', fontSize: 12, fontWeight: 600
              }}>
                <span style={{ color: 'var(--primary)' }}>{item.sym}</span>
                <span style={{ color: 'var(--on-surface)' }}>${item.price}</span>
                <span style={{ color: item.isUp ? '#34d399' : '#ffb4ab' }}>
                  {item.isUp ? '▲' : '▼'} {item.pct}%
                </span>
              </span>
            );
          })}
        </div>
      </div>

      {/* ── Main Content (scrollable) ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* Hero Header */}
        <section style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div>
            <p className="section-label" style={{ marginBottom: 6 }}>STRATEGIC ANALYSIS</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <h1 className="display-lg">
                Portfolio Health:{' '}
                <span style={{ color: healthColor }}>{formatScore(health)}/100</span>
              </h1>
              <span className={`badge ${health >= 75 ? 'badge-green' : health >= 50 ? 'badge-gold' : 'badge-red'}`}>
                {healthLabel}
              </span>
            </div>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px',
            background: statusTone,
            border: `1px solid ${statusBorder}`,
            borderRadius: 999
          }}>
            <span className={isMarketOpen && connectionState === 'Live' ? 'animate-pulse-gold' : ''} style={{
              width: 8, height: 8, borderRadius: '50%',
              background: statusColor,
              display: 'inline-block'
            }} />
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: 700, color: statusColor, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {displayLabel}
            </span>
          </div>
        </section>

        {/* 4 KPI Cards */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {/* Expected Return */}
          <div className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="stat-card-label">EXPECTED RETURN</span>
              <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 22 }}>trending_up</span>
            </div>
            <div style={{ marginTop: 8 }}>
              <div className="stat-card-value">{(optimizationResult.averageWeightedReturn * 100).toFixed(1)}%</div>
              <div className="stat-card-sub" style={{ color: '#34d399' }}>+{(optimizationResult.averageWeightedReturn * 17).toFixed(1)}% YoY</div>
            </div>
          </div>

          {/* Total Risk */}
          <div className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="stat-card-label">TOTAL RISK</span>
              <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)', fontSize: 22 }}>shield</span>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--on-surface)', lineHeight: 1 }}>{riskLabel}</div>
              <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                {[1, 2, 3, 4].map(i => (
                  <div key={i} style={{
                    width: 10, height: 20, borderRadius: 3,
                    background: i <= riskBars ? 'var(--tertiary)' : 'var(--surface-highest)'
                  }} />
                ))}
              </div>
            </div>
          </div>

          {/* Liquidity Score */}
          <div className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="stat-card-label">LIQUIDITY SCORE</span>
              <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 22 }}>water_drop</span>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span className="stat-card-value">{Math.round(optimizationResult.averageLiquidity * 10)}</span>
                <span style={{ fontSize: 14, color: 'var(--on-surface-variant)', fontWeight: 500 }}>/ 100</span>
              </div>
            </div>
          </div>

          {/* Efficiency Rating */}
          <div className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="stat-card-label">EFFICIENCY RATING</span>
              <span className="material-symbols-outlined" style={{ color: '#34d399', fontSize: 22 }}>verified</span>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: '#34d399', lineHeight: 1 }}>Excellent</div>
            </div>
          </div>
        </section>

        {/* Forecast Graph */}
        <section style={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 16 }}>
          <div style={{
            background: 'var(--surface-container)',
            border: '1px solid var(--outline-variant)',
            borderRadius: 12,
            padding: 16,
            minHeight: 300,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p className="section-label" style={{ marginBottom: 6 }}>Prediction Graph</p>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--on-surface)' }}>Portfolio Health Forecast</h3>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#bec6e0' }} />
                  <span style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>Forecast</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34d399' }} />
                  <span style={{ fontSize: 11, color: 'var(--on-surface-variant)' }}>Projected Gain</span>
                </div>
              </div>
            </div>

            <div style={{ position: 'relative', flex: 1, minHeight: 220, background: 'var(--surface-low)', borderRadius: 10, border: '1px solid var(--outline-variant)' }}>
              <svg width="100%" height="100%" viewBox="0 0 800 210" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="forecastFill" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#bec6e0" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#bec6e0" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[30, 60, 90, 120, 150, 180].map(y => (
                  <line key={y} x1="20" y1={y} x2="780" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 4" />
                ))}
                <path d={forecastArea} fill="url(#forecastFill)" />
                <path d={forecastPath} fill="none" stroke="#bec6e0" strokeWidth="3" />
                {forecastPoints.map((point, index) => (
                  <circle
                    key={index}
                    cx={point.x}
                    cy={point.y}
                    r={index === forecastPoints.length - 1 ? 6 : 4}
                    fill={index === forecastPoints.length - 1 ? '#34d399' : '#bec6e0'}
                  />
                ))}
                <line x1={forecastPoints[0]?.x ?? 20} y1={forecastPoints[0]?.y ?? 180} x2={forecastPoints[0]?.x ?? 20} y2="190" stroke="rgba(190,198,224,0.4)" strokeDasharray="4 4" />
                <line x1={forecastLastPoint?.x ?? 760} y1={forecastLastPoint?.y ?? 180} x2={forecastLastPoint?.x ?? 760} y2="190" stroke="rgba(52,211,153,0.4)" strokeDasharray="4 4" />
              </svg>
              <div style={{
                position: 'absolute',
                left: 20,
                right: 20,
                bottom: 10,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 10,
                color: 'var(--on-surface-variant)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}>
                {['Today', '1W', '2W', '3W', '1M', '2M', '3M', '6M'].map(label => <span key={label}>{label}</span>)}
              </div>
            </div>
          </div>

          <div style={{
            background: 'var(--surface-container)',
            border: '1px solid var(--outline-variant)',
            borderRadius: 12,
            padding: 16,
            minHeight: 300,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}>
            <div>
              <p className="section-label" style={{ marginBottom: 6 }}>Forecast Summary</p>
              <div style={{ fontSize: 32, fontWeight: 700, color: forecastDelta >= 0 ? '#34d399' : '#ffb4ab', lineHeight: 1 }}>
                {forecastEnd.toFixed(1)}
              </div>
              <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', marginTop: 6 }}>
                Predicted health at 6 months
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                { label: 'Current', value: formatScore(forecastNow), color: '#bec6e0' },
                { label: 'Delta', value: `${forecastDelta >= 0 ? '+' : ''}${forecastDelta.toFixed(1)}`, color: forecastDelta >= 0 ? '#34d399' : '#ffb4ab' },
                { label: 'Risk Level', value: riskLabel, color: '#ffb95f' },
                { label: 'Liquidity', value: `${Math.round(optimizationResult.averageLiquidity * 10)}/100`, color: '#bec6e0' },
              ].map(card => (
                <div key={card.label} style={{ background: 'var(--surface-low)', border: '1px solid var(--outline-variant)', borderRadius: 10, padding: 12 }}>
                  <div style={{ fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>{card.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: card.color }}>{card.value}</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 'auto', padding: 12, borderRadius: 10, background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(190,198,224,0.15)' }}>
              <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>
                The forecast blends expected return, risk load, and current liquidity to project the health trajectory.
              </p>
            </div>
          </div>
        </section>

        {/* Live Market Prices Table */}
        <section style={{
          background: 'var(--surface-container)',
          border: '1px solid var(--outline-variant)',
          borderRadius: 12, overflow: 'hidden', flex: 1
        }}>
          {/* Table Header */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '14px 20px',
            borderBottom: '1px solid var(--outline-variant)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--on-surface)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Live Market Prices
              </span>
              <span style={{
                padding: '2px 10px', borderRadius: 4,
                background: isMarketOpen ? (connectionState === 'Live' ? 'rgba(16,185,129,0.15)' : 'rgba(255,185,95,0.15)') : 'rgba(255,180,171,0.15)',
                color: isMarketOpen ? (connectionState === 'Live' ? '#34d399' : '#ffb95f') : '#ffb4ab',
                fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em'
              }}>
                {displayLabel}
              </span>
            </div>
            <button onClick={handleRefresh} className="btn btn-ghost" style={{ padding: '4px 12px', fontSize: 11 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>refresh</span>
              Refresh
            </button>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ width: 100, paddingLeft: 20 }}>TICKER</th>
                  <th>NAME</th>
                  <th style={{ textAlign: 'right' }}>PRICE</th>
                  <th style={{ textAlign: 'right' }}>DAY CHANGE</th>
                  <th style={{ textAlign: 'right' }}>MARKET CAP</th>
                  <th style={{ textAlign: 'right' }}>VOLUME</th>
                  <th style={{ textAlign: 'right', paddingRight: 20, minWidth: 160 }}>52W RANGE</th>
                </tr>
              </thead>
              <tbody>
                {SYMBOLS.map(sym => {
                  const q = quotes[sym];
                  const meta = STOCK_META[sym];
                  const price = q ? q.price.toFixed(2) : '—';
                  const changePct = q ? q.changePercent.toFixed(2) : '0.00';
                  const isUp = q ? q.changePercent >= 0 : true;
                  const currentPrice = q ? q.price : 0;

                  // 52W range bar
                  const low = meta.low52;
                  const high = meta.high52;
                  const range = high - low;
                  const pctInRange = range > 0 ? Math.max(0, Math.min(100, ((currentPrice - low) / range) * 100)) : 50;

                  return (
                    <tr key={sym}>
                      <td style={{ paddingLeft: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            width: 6, height: 6, borderRadius: '50%',
                            background: isUp ? '#34d399' : '#ffb4ab',
                            display: 'inline-block', flexShrink: 0
                          }} />
                          <span style={{
                            fontFamily: 'JetBrains Mono', fontSize: 13, fontWeight: 700,
                            color: 'var(--on-surface)',
                            background: 'var(--surface-highest)',
                            padding: '3px 8px', borderRadius: 4
                          }}>{sym}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--on-surface-variant)' }}>{meta.name}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 14, fontWeight: 700, color: 'var(--on-surface)' }}>
                          ${price}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{
                          fontFamily: 'JetBrains Mono', fontSize: 13, fontWeight: 600,
                          color: isUp ? '#34d399' : '#ffb4ab'
                        }}>
                          {isUp ? '▲' : '▼'} {Math.abs(parseFloat(changePct)).toFixed(2)}%
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 13, color: 'var(--on-surface-variant)' }}>
                          {q ? meta.marketCap : '$0'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 13, color: 'var(--on-surface-variant)' }}>
                          {q ? meta.volume : '0.0M'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--on-surface-variant)' }}>
                            ${low.toFixed(2)}
                          </span>
                          <div style={{
                            width: 60, height: 4, borderRadius: 999,
                            background: 'var(--surface-highest)', position: 'relative', flexShrink: 0
                          }}>
                            <div style={{
                              position: 'absolute', left: 0, top: 0, height: '100%',
                              width: `${pctInRange}%`, borderRadius: 999,
                              background: `linear-gradient(90deg, #34d399, ${pctInRange > 70 ? '#ffb95f' : '#34d399'})`
                            }} />
                          </div>
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--on-surface-variant)' }}>
                            ${high.toFixed(2)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer status */}
          {lastUpdated && (
            <div style={{
              padding: '8px 20px',
              borderTop: '1px solid var(--outline-variant)',
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              <span className={connectionState === 'Live' ? 'animate-pulse-gold' : ''} style={{
                width: 6, height: 6, borderRadius: '50%',
                background: isMarketOpen ? (connectionState === 'Live' ? '#34d399' : '#ffb95f') : '#ffb4ab',
                display: 'inline-block'
              }} />
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>
                {displayLabel} • Updated {lastUpdated.toLocaleTimeString()}
              </span>
            </div>
          )}
        </section>

      </div>
    </div>
  );
}
