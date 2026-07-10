import { useState } from 'react';
import type { CrashSimulationResult, OptimizationResult } from '../engine/types';
import { AdvancedRiskDashboard } from './risk-engine/AdvancedRiskDashboard';

type ScenarioKey = 'bull' | 'mild' | 'severe';

interface RiskPageProps {
  optimizationResult: OptimizationResult;
  crashResult: CrashSimulationResult;
  onRebalance: () => void;
}

const SCENARIOS: { id: ScenarioKey; label: string; sub: string; type: 'optimistic' | 'volatile' | 'critical' }[] = [
  { id: 'bull',   label: 'Bull Market',  sub: 'OPTIMISTIC', type: 'optimistic' },
  { id: 'mild',   label: 'Mild Crash',   sub: 'VOLATILE',   type: 'volatile' },
  { id: 'severe', label: 'Severe Bear',  sub: 'CRITICAL',   type: 'critical' },
];

const SCENARIO_COLOR: Record<string, string> = {
  optimistic: '#34d399',
  volatile:   '#ffb95f',
  critical:   '#ffb4ab',
};

export function RiskPage({ optimizationResult, crashResult, onRebalance }: RiskPageProps) {
  const [scenario, setScenario] = useState<ScenarioKey>('severe');

  const drawdown = Math.abs(crashResult.netPercentageLoss) || 15.4;
  const stability = Math.max(0, Math.round(100 - drawdown * 4));

  const sectorImpacts = optimizationResult.selectedAssets.slice(0, 4).map(a => {
    const impact = scenario === 'bull'
      ? a.expectedReturn * 0.5
      : scenario === 'mild'
        ? -(a.risk * 2.5)
        : -(a.risk * 5);
    return { name: a.sector, impact: parseFloat(impact.toFixed(1)) };
  });

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ── Left: Scenarios + Graph ─── */}
      <section style={{
        flex: 1, height: 'calc(100vh - 64px)',
        overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20
      }}>
        {/* Scenario Selector */}
        <div className="glass-card" style={{
          padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div>
            <p className="section-label" style={{ marginBottom: 4 }}>Risk Lab / Market Scenarios</p>
            <p className="section-headline">Select stress-test parameters</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {SCENARIOS.map(s => (
              <button
                key={s.id}
                onClick={() => setScenario(s.id)}
                style={{
                  padding: '8px 18px',
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2,
                  border: scenario === s.id
                    ? `2px solid ${SCENARIO_COLOR[s.type]}`
                    : '1px solid var(--outline-variant)',
                  borderRadius: 6,
                  background: scenario === s.id
                    ? `rgba(${s.type === 'critical' ? '147,0,10' : '255,255,255'},0.05)`
                    : 'transparent',
                  cursor: 'pointer', transition: 'all 0.2s'
                }}
              >
                <span style={{ fontSize: 10, fontWeight: 700, color: SCENARIO_COLOR[s.type] }}>{s.sub}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--on-surface)' }}>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Simulation Graph */}
        <div className="glass-card" style={{ padding: 24, flex: 1, minHeight: 400, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--primary)' }} />
                <span className="section-label">Current Portfolio</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div className="chart-glow" style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--tertiary)' }} />
                <span className="section-label">Simulated Outcome</span>
              </div>
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(37,20,0,0.4)',
              border: '1px solid rgba(255,185,95,0.2)',
              borderRadius: 6, padding: '4px 10px'
            }}>
              <span className="material-symbols-outlined optimizing-pulse" style={{ fontSize: 16, color: 'var(--tertiary)' }}>warning</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--on-tertiary-container)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Optimizing...
              </span>
            </div>
          </div>

          {/* SVG Chart */}
          <div style={{ flex: 1, position: 'relative', width: '100%', minHeight: 320 }}>
            {/* Grid Background */}
            <div style={{
              position: 'absolute', inset: 0,
              display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gridTemplateRows: 'repeat(4,1fr)',
              opacity: 0.1, pointerEvents: 'none'
            }}>
              {Array(24).fill(0).map((_, i) => (
                <div key={i} style={{ borderRight: '1px solid var(--outline)', borderBottom: '1px solid var(--outline)' }} />
              ))}
            </div>

            <svg width="100%" height="100%" viewBox="0 0 1000 400" preserveAspectRatio="none">
              {/* Baseline */}
              <path d="M0,250 Q250,230 500,240 T1000,220"
                fill="none" stroke="#bec6e0" strokeWidth="2" />
              {/* Simulated */}
              <path
                className="chart-glow"
                d={
                  scenario === 'bull'
                    ? 'M0,250 Q250,220 500,180 T1000,100'
                    : scenario === 'mild'
                      ? 'M0,250 Q250,255 500,290 T1000,320'
                      : 'M0,250 Q250,260 500,320 T1000,380'
                }
                fill="none" stroke="#ffb95f" strokeDasharray="8 4" strokeWidth="3" />
            </svg>

            {/* Hover tooltip */}
            <div style={{
              position: 'absolute', top: '35%', left: '60%',
              background: 'var(--surface-highest)',
              border: '1px solid var(--outline-variant)',
              borderRadius: 8, padding: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
            }}>
              <p className="section-label" style={{ marginBottom: 6 }}>TIMELINE: Q4 2024</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24 }}>
                <span style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>Value Impact:</span>
                <span className="td-mono" style={{ color: scenario === 'bull' ? '#34d399' : 'var(--error)' }}>
                  {scenario === 'bull' ? '+' : '-'}${Math.abs(crashResult.netFiatLoss || 342).toFixed(0)}K
                </span>
              </div>
            </div>
          </div>

          {/* X-Axis */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', marginTop: 8,
            fontFamily: 'JetBrains Mono', fontSize: 10,
            color: 'var(--on-surface-variant)', textTransform: 'uppercase'
          }}>
            {['JAN','MAR','MAY','JUL','SEP','NOV'].map(m => <span key={m}>{m}</span>)}
          </div>
        </div>

        {/* Advanced Risk Engine — Plug-in */}
        <AdvancedRiskDashboard optimizationResult={optimizationResult} />
      </section>

      {/* ── Right: Stress Details ─── */}
      <aside style={{
        width: 300, flexShrink: 0, height: 'calc(100vh - 64px)',
        borderLeft: '1px solid var(--outline-variant)',
        background: 'var(--surface-lowest)',
        overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20
      }}>
        {/* Drawdown */}
        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ borderBottom: '1px solid var(--outline-variant)', paddingBottom: 14, marginBottom: 14 }}>
            <p className="section-label" style={{ marginBottom: 8 }}>Stress Test Details</p>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 42, fontWeight: 700, color: 'var(--error)', lineHeight: 1 }}>
                -{drawdown.toFixed(1)}%
              </span>
              <span style={{ fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase', marginBottom: 4 }}>
                EST. DRAWDOWN
              </span>
            </div>
          </div>

          <p className="section-label" style={{ marginBottom: 12 }}>Sector Impacts</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {sectorImpacts.map(si => (
              <div key={si.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 4 }}>
                  <span style={{ color: 'var(--on-surface)' }}>{si.name}</span>
                  <span style={{ color: si.impact >= 0 ? '#34d399' : 'var(--error)' }}>
                    {si.impact >= 0 ? '+' : ''}{si.impact}%
                  </span>
                </div>
                <div className="progress-track" style={{ height: 6 }}>
                  <div style={{
                    width: `${Math.min(100, Math.abs(si.impact) * 3)}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: si.impact >= 0 ? '#34d399' : 'var(--error)'
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stability */}
        <div style={{
          background: 'var(--surface-high)', borderRadius: 8, padding: 16
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="section-label">Stability Index</span>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 14, color: 'var(--tertiary)' }}>
              {stability}/100
            </span>
          </div>
          <div className="progress-track" style={{ height: 8, background: 'var(--surface-lowest)' }}>
            <div className="progress-fill progress-fill-gold" style={{ width: `${stability}%` }} />
          </div>
          <p style={{ marginTop: 12, fontSize: 11, lineHeight: 1.6, color: 'var(--on-surface-variant)', fontStyle: 'italic' }}>
            High correlation between tech assets is driving volatility. Consider hedging with defensive options.
          </p>
        </div>

        <button onClick={onRebalance} className="btn" style={{
          width: '100%', justifyContent: 'center',
          background: 'var(--on-surface)', color: 'var(--background)',
          fontWeight: 700, padding: '12px 16px', cursor: 'pointer'
        }}>
          <span className="material-symbols-outlined">restart_alt</span>
          Rebalance for Stability
        </button>

        {/* Market Sentiment */}
        <div className="glass-card" style={{ padding: 16 }}>
          <p className="section-label" style={{ marginBottom: 8, color: 'var(--primary)' }}>Market Sentiment</p>
          <p style={{ fontSize: 14, color: 'var(--on-surface)', marginBottom: 8 }}>
            Institutional outflow in tech remains high.
          </p>
          <a href="#" style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)', textDecoration: 'underline' }}>
            View Deep Insights
          </a>
        </div>
      </aside>
    </div>
  );
}
