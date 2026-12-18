import React, { useMemo, useState } from 'react';
import type { CrashSimulationResult, OptimizationResult } from '../engine/types';
import { PortfolioOptimizerEngine } from '../engine/PortfolioOptimizer';

type ScenarioKey = 'bull' | 'mild' | 'severe';

interface RiskPageProps {
  optimizationResult: OptimizationResult;
  crashResult: CrashSimulationResult;
  onOpenBuilder: () => void;
}

const SCENARIOS: { id: ScenarioKey; label: string; sub: string; type: 'optimistic' | 'volatile' | 'critical'; note: string }[] = [
  { id: 'bull',   label: 'Bull Market',  sub: 'OPTIMISTIC', type: 'optimistic', note: 'Boom multipliers: Tech +40%, Banking +25%, Energy +20%, Healthcare +10%.' },
  { id: 'mild',   label: 'Mild Crash',   sub: 'VOLATILE',   type: 'volatile',   note: 'Half of the systemic crash: Tech −10%, Banking −5%, Healthcare −2.5%.' },
  { id: 'severe', label: 'Severe Bear',  sub: 'CRITICAL',   type: 'critical',   note: 'Systemic crash: Tech −20%, Banking −10%, Healthcare −5%, Energy unchanged.' },
];

/** Scenario meaning in colour: bull = profit (emerald), volatile = caution (amber), severe = loss (rose). */
const SCENARIO_COLOR: Record<string, string> = {
  optimistic: 'var(--success)',
  volatile:   'var(--warning)',
  critical:   'var(--danger)',
};
const SCENARIO_TEXT: Record<string, string> = {
  optimistic: 'var(--success-text)',
  volatile:   'var(--warning-text)',
  critical:   'var(--danger-text)',
};

export function RiskPage({ optimizationResult, crashResult, onOpenBuilder }: RiskPageProps) {
  const [scenario, setScenario] = useState<ScenarioKey>('severe');
  const selected = optimizationResult.selectedAssets;
  const boom = useMemo(() => PortfolioOptimizerEngine.simulateBoom(selected), [selected]);
  const stability = useMemo(() => PortfolioOptimizerEngine.calculateStabilityIndex(selected), [selected]);

  // Per-asset % change of expected profit under the chosen scenario (engine multipliers).
  const impacts = useMemo(() => {
    if (scenario === 'bull') return boom.assetDetails.map(d => ({ name: d.name, pre: d.preBoomExpectedReturn, post: d.postBoomExpectedReturn, pct: d.changePct }));
    const half = scenario === 'mild';
    return crashResult.assetDetails.map(d => {
      const pct = half ? d.changePct / 2 : d.changePct;
      return { name: d.name, pre: d.preCrashExpectedReturn, post: d.preCrashExpectedReturn * (1 + pct / 100), pct };
    });
  }, [scenario, boom, crashResult]);

  const pre = impacts.reduce((s, d) => s + d.pre, 0);
  const post = impacts.reduce((s, d) => s + d.post, 0);
  const changePct = pre > 0 ? ((post - pre) / pre) * 100 : 0;
  const active = SCENARIOS.find(s => s.id === scenario)!;
  // Cumulative expected profit over 12 months: baseline vs scenario.
  const maxV = Math.max(pre, post, 1e-9);
  const pathFor = (total: number) => Array.from({ length: 13 }, (_, m) => {
    const x = (m / 12) * 1000;
    const y = 380 - ((total * m) / 12 / maxV) * 340;
    return `${m ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const techShare = optimizationResult.sectorContributions.Technology?.percentageOfSelected ?? 0;
  const topSector = Object.entries(optimizationResult.sectorContributions).sort((a, b) => b[1].percentageOfSelected - a[1].percentageOfSelected)[0];

  if (selected.length === 0) {
    return (
      <div style={{ padding: 24 }}>
        <section className="glass-card" style={{ padding: 32, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
          <h1 className="section-headline">Nothing to stress-test yet</h1>
          <p style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>The current constraints select no assets. Adjust them in the Portfolio Builder first.</p>
          <button type="button" className="btn btn-primary" onClick={onOpenBuilder}>Open Portfolio Builder</button>
        </section>
      </div>
    );
  }

  return (
    <div className="rsp-stack" style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ── Left: Scenarios + Graph ─── */}
      <section className="rsp-pad" style={{ flex: 1, height: 'calc(100vh - 64px)', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
        <div className="glass-card" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <p className="section-label" style={{ marginBottom: 4 }}>Risk Lab / Market Scenarios</p>
            <p className="section-headline">Select stress-test parameters</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }} role="group" aria-label="Scenario">
            {SCENARIOS.map(s => (
              <button
                key={s.id}
                type="button"
                className="scenario-card card-clickable focus-ring"
                aria-pressed={scenario === s.id}
                onClick={() => setScenario(s.id)}
                style={{ '--sc': SCENARIO_COLOR[s.type], '--sc-text': SCENARIO_TEXT[s.type] } as React.CSSProperties}
              >
                <span className="sub">{s.sub}</span>
                <span className="name">{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="glass-card" style={{ padding: 24, flex: 1, minHeight: 400, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--primary)' }} />
                <span className="section-label">Current Portfolio</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: SCENARIO_COLOR[active.type] }} />
                <span className="section-label">{active.label}</span>
              </div>
            </div>
            <span style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>{active.note}</span>
          </div>

          <p style={{ fontSize: 13, color: 'var(--on-surface-variant)', marginBottom: 8 }}>Cumulative expected profit over 12 months ($M)</p>
          <div style={{ flex: 1, position: 'relative', width: '100%', minHeight: 260 }}>
            <svg width="100%" height="100%" viewBox="0 0 1000 400" preserveAspectRatio="none" role="img"
              aria-label={`Expected profit after 12 months: $${pre.toFixed(2)}M now, $${post.toFixed(2)}M under ${active.label}`}>
              {[0, 0.25, 0.5, 0.75, 1].map(f => (
                <line key={f} x1={0} x2={1000} y1={380 - f * 340} y2={380 - f * 340} stroke="var(--outline-variant)" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.5} />
              ))}
              <path d={pathFor(pre)} fill="none" style={{ stroke: 'var(--brand)' }} strokeWidth="2" vectorEffect="non-scaling-stroke" />
              {/* The scenario line is the full-height line scaled from the baseline, so switching scenarios
                  morphs it with a CSS transform transition (no React render per frame; retargets mid-flight). */}
              <path d={pathFor(maxV)} className="morph-line" fill="none"
                style={{ stroke: SCENARIO_COLOR[active.type], transform: `scaleY(${post / maxV})` }}
                strokeDasharray="8 4" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <div style={{
              position: 'absolute', top: 12, left: 12, background: 'var(--card-bg)',
              border: '1px solid var(--outline-variant)', borderRadius: 8, padding: 12, boxShadow: 'var(--shadow-pop)'
            }}>
              <p className="section-label" style={{ marginBottom: 6 }}>After 12 months</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24 }}>
                <span style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>Value impact:</span>
                <span className="td-mono" style={{ color: post >= pre ? 'var(--success-text)' : 'var(--danger-text)' }}>
                  {post >= pre ? '+' : '−'}${Math.abs(post - pre).toFixed(2)}M
                </span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>
            {['Now', '+3M', '+6M', '+9M', '+12M'].map(m => <span key={m}>{m}</span>)}
          </div>
        </div>
      </section>

      {/* ── Right: Stress Details ─── */}
      <aside className="rsp-pad" style={{
        width: 300, flexShrink: 0, height: 'calc(100vh - 64px)', borderLeft: '1px solid var(--outline-variant)',
        background: 'var(--surface-lowest)', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20
      }}>
        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ borderBottom: '1px solid var(--outline-variant)', paddingBottom: 14, marginBottom: 14 }}>
            <p className="section-label" style={{ marginBottom: 8 }}>Stress Test Details</p>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 34, fontWeight: 700, color: changePct >= 0 ? 'var(--success-text)' : 'var(--danger-text)', lineHeight: 1 }}>
                {changePct >= 0 ? '+' : '−'}{Math.abs(changePct).toFixed(1)}%
              </span>
              <span style={{ fontSize: 10, color: 'var(--on-surface-variant)', textTransform: 'uppercase', marginBottom: 4 }}>Profit change</span>
            </div>
          </div>

          <p className="section-label" style={{ marginBottom: 12 }}>Asset Impacts</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {impacts.map(si => (
              <div key={si.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 4, gap: 8 }}>
                  <span style={{ color: 'var(--on-surface)' }}>{si.name.replace(/ \(.*\)$/, '')}</span>
                  <span className="td-mono" style={{ color: si.pct > 0 ? 'var(--success-text)' : si.pct < 0 ? 'var(--danger-text)' : 'var(--on-surface-variant)' }}>
                    {si.pct > 0 ? '+' : ''}{si.pct.toFixed(1)}%
                  </span>
                </div>
                <div className="progress-track" style={{ height: 6 }}>
                  <div className="progress-fill" style={{ transform: `scaleX(${Math.min(100, Math.abs(si.pct) * 2.5) / 100})`, background: si.pct >= 0 ? 'var(--success)' : 'var(--danger)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: 'var(--surface-high)', borderRadius: 8, padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="section-label">Stability Index</span>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 14, color: 'var(--warning-text)' }}>{Math.round(stability.index)}/100</span>
          </div>
          <div className="progress-track" style={{ height: 8, background: 'var(--surface-lowest)' }}>
            <div className="progress-fill progress-fill-gold" style={{ transform: `scaleX(${stability.index / 100})` }} />
          </div>
          <p style={{ marginTop: 12, fontSize: 11, lineHeight: 1.6, color: 'var(--on-surface-variant)' }}>
            Volatility of the 5 historical returns: {(stability.volatility * 100).toFixed(1)}%; {stability.consistencyScore.toFixed(0)}% of periods were positive.
            {techShare > 40 ? ` Technology is ${techShare.toFixed(0)}% of the portfolio, so a tech sell-off dominates the downside.`
              : topSector ? ` Largest sector: ${topSector[0]} at ${topSector[1].percentageOfSelected.toFixed(0)}%.` : ''}
          </p>
        </div>

        <button type="button" className="btn" onClick={onOpenBuilder} style={{
          width: '100%', justifyContent: 'center', background: 'var(--on-surface)', color: 'var(--background)', fontWeight: 700, padding: '12px 16px'
        }}>
          <span className="material-symbols-outlined">tune</span>
          Adjust in Portfolio Builder
        </button>
      </aside>
    </div>
  );
}
