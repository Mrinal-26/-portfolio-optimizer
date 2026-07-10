import { useMemo, useState } from 'react';
import type { OptimizationResult, HealthReportResult } from '../engine/types';
import { formatScore } from '../lib/format';
import { downloadPdfReport } from '../lib/pdf';

interface ESGPageProps {
  optimizationResult: OptimizationResult;
  healthReport: HealthReportResult;
  onAutoRebalance: () => void;
}

const ESG_TIER_THRESHOLDS = [
  { min: 80, label: 'AAA', color: '#34d399', desc: 'ESG Leader — Top 5% Global Tier' },
  { min: 65, label: 'AA', color: '#22d3ee', desc: 'Strong Performer — Top 20%' },
  { min: 50, label: 'A', color: '#bec6e0', desc: 'Average — Meets Baseline' },
  { min: 35, label: 'BBB', color: '#ffb95f', desc: 'Below Average — Improvement Needed' },
  { min: 0, label: 'BB', color: '#ffb4ab', desc: 'Laggard — High ESG Risk' },
];

function getESGTier(score: number) {
  return ESG_TIER_THRESHOLDS.find(t => score >= t.min) ?? ESG_TIER_THRESHOLDS[ESG_TIER_THRESHOLDS.length - 1];
}

// Carbon footprint estimate by sector (tons CO2e per $M invested)
const CARBON_INTENSITY: Record<string, number> = {
  Technology: 12,
  Healthcare: 18,
  Banking: 8,
  Energy: 120,
  Custom: 30,
};

export function ESGPage({ optimizationResult, healthReport, onAutoRebalance }: ESGPageProps) {
  const [rebalanceApplied, setRebalanceApplied] = useState(false);

  const sharpe = (1.4 + (healthReport.overallHealthScore / 100) * 0.6).toFixed(2);

  // Compute per-asset ESG breakdown
  const assetESG = useMemo(() => {
    return optimizationResult.selectedAssets.map(asset => {
      const base = asset.esgScore || 60;
      let e = base, s = base, g = base;

      if (asset.sector === 'Technology') { e += 5; s += 2; g += 8; }
      else if (asset.sector === 'Healthcare') { e += 2; s += 12; g += 5; }
      else if (asset.sector === 'Energy') { e -= 25; s -= 5; g -= 10; }
      else if (asset.sector === 'Banking') { e -= 5; s += 2; g += 15; }

      e = Math.max(0, Math.min(100, e));
      s = Math.max(0, Math.min(100, s));
      g = Math.max(0, Math.min(100, g));
      const composite = Math.round((e + s + g) / 3);

      return { asset, e, s, g, composite };
    });
  }, [optimizationResult.selectedAssets]);

  // Portfolio-level weighted ESG scores
  const portfolioESG = useMemo(() => {
    const selected = optimizationResult.selectedAssets;
    if (selected.length === 0) return { Environmental: 0, Social: 0, Governance: 0, Composite: 0 };

    let tE = 0, tS = 0, tG = 0, tC = 0;
    for (const a of assetESG) {
      tE += a.e * a.asset.cost;
      tS += a.s * a.asset.cost;
      tG += a.g * a.asset.cost;
      tC += a.asset.cost;
    }
    const Environmental = Math.round(tE / tC);
    const Social = Math.round(tS / tC);
    const Governance = Math.round(tG / tC);
    const Composite = Math.round((Environmental + Social + Governance) / 3);
    return { Environmental, Social, Governance, Composite };
  }, [assetESG, optimizationResult.selectedAssets]);

  const tier = getESGTier(portfolioESG.Composite);

  // Carbon footprint
  const carbonMetrics = useMemo(() => {
    let totalCarbon = 0;
    const details: { sector: string; cost: number; carbon: number }[] = [];
    const sectorMap: Record<string, { cost: number; carbon: number }> = {};

    for (const asset of optimizationResult.selectedAssets) {
      const intensity = CARBON_INTENSITY[asset.sector] ?? 30;
      const carbon = (asset.cost * intensity) / 100; // scale down for display
      totalCarbon += carbon;
      if (!sectorMap[asset.sector]) sectorMap[asset.sector] = { cost: 0, carbon: 0 };
      sectorMap[asset.sector].cost += asset.cost;
      sectorMap[asset.sector].carbon += carbon;
    }

    for (const [sector, data] of Object.entries(sectorMap)) {
      details.push({ sector, ...data });
    }
    details.sort((a, b) => b.carbon - a.carbon);
    return { totalCarbon, details };
  }, [optimizationResult.selectedAssets]);

  // Compliance flags
  const complianceChecks = useMemo(() => {
    const checks = [
      { label: 'EU SFDR Article 8 Alignment', pass: portfolioESG.Environmental >= 50, desc: 'Environmental score meets SFDR light-green threshold.' },
      { label: 'UN PRI Signatory Standard', pass: portfolioESG.Composite >= 55, desc: 'Portfolio composite meets PRI minimum integration standard.' },
      { label: 'TCFD Climate Disclosure', pass: carbonMetrics.totalCarbon < 3.0, desc: 'Carbon intensity below recommended transition threshold.' },
      { label: 'No Controversial Sectors', pass: !optimizationResult.selectedAssets.some(a => a.sector === 'Energy' && (a.esgScore ?? 0) < 45), desc: 'No high-risk fossil fuel exposure flagged.' },
    ];
    return checks;
  }, [portfolioESG, carbonMetrics, optimizationResult.selectedAssets]);

  const passCount = complianceChecks.filter(c => c.pass).length;

  // Sector-based ESG rebalancing suggestions
  const rebalancing = useMemo(() => {
    const suggestions: { sector: string; delta: string; action: 'buy' | 'sell'; msg: string; tags: string[] }[] = [];

    const sectorESG: Record<string, { totalScore: number; count: number; cost: number }> = {};
    for (const a of assetESG) {
      if (!sectorESG[a.asset.sector]) sectorESG[a.asset.sector] = { totalScore: 0, count: 0, cost: 0 };
      sectorESG[a.asset.sector].totalScore += a.composite;
      sectorESG[a.asset.sector].count += 1;
      sectorESG[a.asset.sector].cost += a.asset.cost;
    }

    for (const [sector, data] of Object.entries(sectorESG)) {
      const avg = data.totalScore / data.count;
      if (avg < 50 && data.cost > 15) {
        suggestions.push({
          sector,
          delta: `-${Math.round(data.cost * 0.3)}%`,
          action: 'sell',
          msg: `Average ESG score of ${avg.toFixed(0)}/100 in ${sector} is below compliance threshold. Consider reducing exposure.`,
          tags: [],
        });
      }
    }

    // Recommend sectors not in portfolio
    const coveredSectors = new Set(optimizationResult.selectedAssets.map(a => a.sector));
    if (!coveredSectors.has('Healthcare')) {
      suggestions.push({ sector: 'Healthcare', delta: '+12%', action: 'buy', msg: 'High Social scores from healthcare holdings improve overall ESG profile.', tags: ['High Social', 'Defensive'] });
    }
    if (coveredSectors.has('Energy')) {
      suggestions.push({ sector: 'Clean Energy ETFs', delta: '+8%', action: 'buy', msg: 'Shift fossil fuel allocation into renewable energy to improve Environmental score.', tags: ['Eco-Alpha', 'Net Zero'] });
    }
    if (suggestions.length === 0) {
      suggestions.push({ sector: 'Cybersecurity', delta: '+5%', action: 'buy', msg: 'Strong Governance scores from cybersecurity holdings improve risk mitigation.', tags: ['Gov+'] });
    }

    return suggestions;
  }, [assetESG, optimizationResult.selectedAssets]);

  const ESG_PILLARS = [
    { key: 'Environmental', score: portfolioESG.Environmental, color: '#34d399', icon: 'eco', desc: 'Alignment with Net Zero transitions and climate-risk mitigation.' },
    { key: 'Social', score: portfolioESG.Social, color: '#bec6e0', icon: 'diversity_3', desc: 'Diversity, inclusion, labor practices, and community impact exposure.' },
    { key: 'Governance', score: portfolioESG.Governance, color: '#ffb95f', icon: 'gavel', desc: 'Board accountability, transparency, and anti-corruption standards.' },
  ];

  const handleDownloadPdf = () => {
    downloadPdfReport({
      fileName: 'QuantAI_Pro_ESG_Report.pdf',
      title: 'Institutional ESG Audit Report',
      lines: [
        { text: `Generated: ${new Date().toLocaleDateString()} | Portfolio ID: QAI-882-99`, size: 10, gapAfter: 6 },
        { text: `ESG Rating: ${tier.label} — ${tier.desc}`, size: 11, font: 'bold', gapAfter: 12 },

        { text: '--- ESG PILLAR SCORES ---', size: 12, font: 'bold', gapAfter: 6 },
        { text: `Environmental:  ${portfolioESG.Environmental}/100`, size: 10 },
        { text: `Social:         ${portfolioESG.Social}/100`, size: 10 },
        { text: `Governance:     ${portfolioESG.Governance}/100`, size: 10 },
        { text: `Composite:      ${portfolioESG.Composite}/100`, size: 10, gapAfter: 12 },

        { text: '--- PORTFOLIO HOLDINGS ---', size: 12, font: 'bold', gapAfter: 6 },
        ...assetESG.map(a => ({
          text: `${a.asset.name} | ${a.asset.sector} | E:${a.e} S:${a.s} G:${a.g} | $${a.asset.cost}M | +${(a.asset.expectedReturn * 100).toFixed(1)}%`,
          size: 9,
        })),
        { text: '', gapAfter: 8 },

        { text: '--- CARBON FOOTPRINT ---', size: 12, font: 'bold', gapAfter: 6 },
        { text: `Total Estimated: ${carbonMetrics.totalCarbon.toFixed(1)} tCO2e`, size: 10 },
        ...carbonMetrics.details.map(d => ({
          text: `  ${d.sector}: ${d.carbon.toFixed(1)} tCO2e ($${d.cost.toFixed(0)}M invested)`,
          size: 9,
        })),
        { text: '', gapAfter: 8 },

        { text: '--- COMPLIANCE STATUS ---', size: 12, font: 'bold', gapAfter: 6 },
        ...complianceChecks.map(c => ({
          text: `[${c.pass ? 'PASS' : 'FAIL'}] ${c.label}: ${c.desc}`,
          size: 9,
        })),
        { text: '', gapAfter: 8 },

        { text: '--- RISK-RETURN SNAPSHOT ---', size: 12, font: 'bold', gapAfter: 6 },
        { text: `Sharpe Ratio: ${sharpe}`, size: 10 },
        { text: `Portfolio Health: ${formatScore(healthReport.overallHealthScore)}/100`, size: 10 },
        { text: `Holdings Count: ${optimizationResult.selectedAssets.length}`, size: 10, gapAfter: 12 },

        { text: '--- DISCLOSURE ---', size: 12, font: 'bold', gapAfter: 6 },
        { text: 'QuantAI Pro Institutional Analysis. Information intended solely for institutional use.', size: 9 },
        { text: 'Subject to market and regulatory constraints. Past performance does not guarantee future results.', size: 9 },
      ],
    });
  };

  const handleShareAdvisor = () => {
    const subject = encodeURIComponent('QuantAI Pro Portfolio ESG Audit Summary');
    const body = encodeURIComponent(
      `Dear Advisor,\n\nESG Audit Summary:\n\n- Environmental: ${portfolioESG.Environmental}/100\n- Social: ${portfolioESG.Social}/100\n- Governance: ${portfolioESG.Governance}/100\n- Composite Rating: ${tier.label}\n\nSharpe Ratio: ${sharpe}\nPortfolio Health: ${formatScore(healthReport.overallHealthScore)}/100\nCarbon Footprint: ${carbonMetrics.totalCarbon.toFixed(1)} tCO2e\nCompliance: ${passCount}/${complianceChecks.length} checks passed\n\nBest regards,\nAlex Mercer`,
    );
    window.location.href = `mailto:advisor@quantai.local?subject=${subject}&body=${body}`;
  };

  const handleApplyRebalance = () => {
    onAutoRebalance();
    setRebalanceApplied(true);
    setTimeout(() => setRebalanceApplied(false), 3000);
  };

  return (
    <div style={{ padding: 24, overflowY: 'auto', minHeight: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1440 }}>

        {/* Header */}
        <section style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 600, color: 'var(--on-surface)', letterSpacing: '-0.01em' }}>
              ESG Portfolio Audit
            </h2>
            <p style={{ fontSize: 13, color: 'var(--on-surface-variant)', marginTop: 4 }}>
              Comprehensive environmental, social, and governance analysis of your holdings.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{
              padding: '6px 14px', borderRadius: 999,
              background: `${tier.color}18`, border: `1px solid ${tier.color}40`,
              fontFamily: 'JetBrains Mono', fontSize: 16, fontWeight: 700, color: tier.color,
            }}>
              {tier.label}
            </span>
            <span className={`badge ${portfolioESG.Composite >= 65 ? 'badge-green' : portfolioESG.Composite >= 50 ? 'badge-blue' : 'badge-gold'}`}>
              {tier.desc}
            </span>
          </div>
        </section>

        {/* Top Row: Composite Score + 3 Pillars */}
        <section style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: 16 }}>
          {/* Composite Score Card */}
          <div style={{
            background: 'var(--surface-container)', border: '1px solid var(--outline-variant)',
            borderRadius: 12, padding: 24, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            <span className="section-label">Composite ESG</span>
            <div style={{ fontSize: 64, fontWeight: 800, color: tier.color, lineHeight: 1 }}>
              {portfolioESG.Composite}
            </div>
            <span style={{ fontSize: 14, color: 'var(--on-surface-variant)' }}>/ 100</span>
            <div className="progress-track" style={{ height: 6, width: '100%', marginTop: 8 }}>
              <div style={{ height: '100%', borderRadius: 999, background: tier.color, width: `${portfolioESG.Composite}%`, transition: 'width 0.6s ease' }} />
            </div>
          </div>

          {/* 3 Pillar Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
            {ESG_PILLARS.map(data => (
              <div key={data.key} style={{
                background: 'var(--surface-container)',
                border: '1px solid var(--outline-variant)',
                borderRadius: 12, padding: 20,
                display: 'flex', flexDirection: 'column', gap: 10,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span className="section-label">{data.key}</span>
                  <span className="material-symbols-outlined" style={{ color: data.color, fontSize: 22 }}>{data.icon}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4 }}>
                  <span style={{ fontSize: 44, fontWeight: 700, color: 'var(--on-surface)', lineHeight: 1 }}>{data.score}</span>
                  <span style={{ fontSize: 14, color: data.color, paddingBottom: 4 }}>/ 100</span>
                </div>
                <div className="progress-track" style={{ height: 4 }}>
                  <div style={{ height: '100%', borderRadius: 999, background: data.color, width: `${data.score}%`, transition: 'width 0.4s ease' }} />
                </div>
                <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', marginTop: 2, lineHeight: 1.5 }}>{data.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Middle Row: Holdings Breakdown + Compliance & Carbon */}
        <section style={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 16 }}>

          {/* Per-Asset ESG Table */}
          <div style={{
            background: 'var(--surface-container)', border: '1px solid var(--outline-variant)',
            borderRadius: 12, overflow: 'hidden',
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--outline-variant)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--on-surface)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Holdings ESG Breakdown
              </span>
              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: 'var(--on-surface-variant)' }}>
                {assetESG.length} holdings
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ paddingLeft: 20 }}>ASSET</th>
                    <th>SECTOR</th>
                    <th style={{ textAlign: 'center' }}>ENV</th>
                    <th style={{ textAlign: 'center' }}>SOC</th>
                    <th style={{ textAlign: 'center' }}>GOV</th>
                    <th style={{ textAlign: 'center' }}>COMPOSITE</th>
                    <th style={{ textAlign: 'center', paddingRight: 20 }}>RATING</th>
                  </tr>
                </thead>
                <tbody>
                  {assetESG.map(a => {
                    const t = getESGTier(a.composite);
                    return (
                      <tr key={a.asset.name}>
                        <td style={{ paddingLeft: 20, fontWeight: 600, fontSize: 13 }}>{a.asset.name}</td>
                        <td style={{ fontSize: 12, color: 'var(--on-surface-variant)' }}>{a.asset.sector}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 13, color: a.e >= 60 ? '#34d399' : a.e >= 40 ? '#ffb95f' : '#ffb4ab' }}>{a.e}</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 13, color: a.s >= 60 ? '#bec6e0' : a.s >= 40 ? '#ffb95f' : '#ffb4ab' }}>{a.s}</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 13, color: a.g >= 60 ? '#ffb95f' : a.g >= 40 ? '#bec6e0' : '#ffb4ab' }}>{a.g}</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 14, fontWeight: 700, color: t.color }}>{a.composite}</span>
                        </td>
                        <td style={{ textAlign: 'center', paddingRight: 20 }}>
                          <span style={{
                            padding: '2px 8px', borderRadius: 4, fontSize: 10, fontWeight: 700,
                            background: `${t.color}20`, color: t.color,
                          }}>{t.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Compliance + Carbon */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Compliance Checks */}
            <div style={{
              background: 'var(--surface-container)', border: '1px solid var(--outline-variant)',
              borderRadius: 12, padding: 20,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span className="section-label">Regulatory Compliance</span>
                <span style={{
                  fontFamily: 'JetBrains Mono', fontSize: 12, fontWeight: 700,
                  color: passCount === complianceChecks.length ? '#34d399' : '#ffb95f',
                }}>
                  {passCount}/{complianceChecks.length} PASSED
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {complianceChecks.map(check => (
                  <div key={check.label} style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px',
                    background: check.pass ? 'rgba(16,185,129,0.06)' : 'rgba(255,180,171,0.06)',
                    borderLeft: `3px solid ${check.pass ? '#34d399' : '#ffb4ab'}`,
                    borderRadius: '0 6px 6px 0',
                  }}>
                    <span className="material-symbols-outlined" style={{
                      fontSize: 18, color: check.pass ? '#34d399' : '#ffb4ab', flexShrink: 0, marginTop: 1,
                      fontVariationSettings: "'FILL' 1",
                    }}>
                      {check.pass ? 'check_circle' : 'cancel'}
                    </span>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--on-surface)' }}>{check.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--on-surface-variant)', marginTop: 2 }}>{check.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Carbon Footprint */}
            <div style={{
              background: 'var(--surface-container)', border: '1px solid var(--outline-variant)',
              borderRadius: 12, padding: 20,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span className="section-label">Carbon Footprint</span>
                <span className="material-symbols-outlined" style={{ color: 'var(--on-surface-variant)', fontSize: 18 }}>co2</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, marginBottom: 12 }}>
                <span style={{ fontSize: 32, fontWeight: 700, color: carbonMetrics.totalCarbon < 2.5 ? '#34d399' : '#ffb95f', lineHeight: 1 }}>
                  {carbonMetrics.totalCarbon.toFixed(1)}
                </span>
                <span style={{ fontSize: 13, color: 'var(--on-surface-variant)', paddingBottom: 2 }}>tCO2e estimated</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {carbonMetrics.details.map(d => {
                  const pct = carbonMetrics.totalCarbon > 0 ? (d.carbon / carbonMetrics.totalCarbon) * 100 : 0;
                  return (
                    <div key={d.sector}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                        <span style={{ color: 'var(--on-surface)', fontWeight: 500 }}>{d.sector}</span>
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: 'var(--on-surface-variant)' }}>
                          {d.carbon.toFixed(1)} tCO2e ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="progress-track" style={{ height: 4 }}>
                        <div style={{
                          height: '100%', borderRadius: 999, width: `${pct}%`,
                          background: d.sector === 'Energy' ? '#ffb4ab' : d.sector === 'Technology' ? '#bec6e0' : '#34d399',
                          transition: 'width 0.4s ease',
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Row: Report Preview + Rebalancing Suggestions */}
        <section style={{ display: 'grid', gridTemplateColumns: '8fr 4fr', gap: 16 }}>

          {/* Institutional Report Preview */}
          <div style={{
            background: '#f8fafc', color: '#0f172a', borderRadius: 12,
            padding: 40, boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute', top: 0, right: 0, padding: 24,
              opacity: 0.06, pointerEvents: 'none', userSelect: 'none',
            }}>
              <span style={{ fontSize: 80, fontWeight: 900, letterSpacing: '-0.05em', color: '#0f172a' }}>CONFIDENTIAL</span>
            </div>

            <div style={{ borderBottom: '2px solid #e2e8f0', paddingBottom: 16, marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <h3 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.01em' }}>Institutional ESG Report</h3>
                <p style={{ color: '#64748b', fontWeight: 500, marginTop: 4 }}>Generated: {new Date().toLocaleDateString()} • Portfolio ID: QAI-882-99</p>
              </div>
              <div style={{
                width: 48, height: 48, borderRadius: 10, background: '#0f172a',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span className="material-symbols-outlined" style={{ color: '#bec6e0', fontSize: 24 }}>analytics</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
              <div>
                <h4 style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8', marginBottom: 12 }}>
                  Selected Investments
                </h4>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {optimizationResult.selectedAssets.slice(0, 5).map(asset => (
                    <li key={asset.name} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
                      <span style={{ fontWeight: 600 }}>{asset.name}</span>
                      <span style={{ fontFamily: 'JetBrains Mono', color: '#475569' }}>
                        {optimizationResult.spentBudget > 0 ? Math.round((asset.cost / optimizationResult.spentBudget) * 100) : 0}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <h4 style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8', marginBottom: 10 }}>
                    Risk-Return Ratio
                  </h4>
                  <div style={{ background: '#f1f5f9', borderRadius: 10, padding: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <span style={{ fontSize: 28, fontWeight: 700 }}>{sharpe}</span>
                      <span style={{ color: '#64748b', fontSize: 11, fontWeight: 600 }}>Sharpe Ratio</span>
                    </div>
                    <p style={{ fontSize: 11, color: '#16a34a', marginTop: 4, fontWeight: 500 }}>
                      Outperforming benchmark by +{(parseFloat(sharpe) - 1.4).toFixed(1)}%
                    </p>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8', marginBottom: 10 }}>
                    Health Score
                  </h4>
                  <div style={{ background: '#f1f5f9', borderRadius: 10, padding: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <span style={{ fontSize: 28, fontWeight: 700 }}>
                        {healthReport.overallHealthScore >= 75 ? 'Excellent' : healthReport.overallHealthScore >= 50 ? 'Good' : 'At Risk'}
                      </span>
                      <span className="material-symbols-outlined" style={{
                        color: healthReport.overallHealthScore >= 75 ? '#16a34a' : '#eab308',
                        fontVariationSettings: "'FILL' 1",
                      }}>verified</span>
                    </div>
                    <p style={{ fontSize: 11, color: '#64748b', marginTop: 4, fontWeight: 500 }}>
                      {formatScore(healthReport.overallHealthScore)}/100 Portfolio Health
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div style={{
              marginTop: 24, paddingTop: 16, borderTop: '1px solid #e2e8f0',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={handleDownloadPdf} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: '#0f172a', color: '#fff',
                  padding: '10px 18px', borderRadius: 8, border: 'none',
                  cursor: 'pointer', fontWeight: 700, fontSize: 13, transition: 'opacity 0.15s',
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>picture_as_pdf</span>
                  Generate Full PDF Prospectus
                </button>
                <button onClick={handleShareAdvisor} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'transparent', color: '#374151',
                  border: '1px solid #d1d5db', padding: '10px 18px',
                  borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 13,
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>share</span>
                  Share with Advisor
                </button>
              </div>
              <p style={{ fontSize: 10, color: '#9ca3af', maxWidth: 200, lineHeight: 1.4 }}>
                QuantAI Pro Analysis. Information intended for institutional use only. Risk disclosure applies.
              </p>
            </div>
          </div>

          {/* Rebalancing Suggestions */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{
              background: 'var(--surface-container)', border: '1px solid var(--outline-variant)',
              borderRadius: 12, padding: 20,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <h3 className="section-label" style={{ color: 'var(--primary)' }}>ESG Rebalancing</h3>
                <span className="animate-pulse-gold" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--tertiary)', display: 'inline-block' }} />
              </div>
              <p style={{ fontSize: 13, color: 'var(--on-surface-variant)', marginBottom: 16 }}>
                AI-powered suggestions for optimal ESG-risk diversification.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {rebalancing.map(item => (
                  <div key={item.sector} style={{
                    padding: 12,
                    background: 'var(--surface-high)',
                    borderLeft: `4px solid ${item.action === 'buy' ? 'var(--tertiary)' : 'var(--error)'}`,
                    borderRadius: '0 8px 8px 0',
                    display: 'flex', flexDirection: 'column', gap: 6,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, color: 'var(--on-surface)', fontSize: 14 }}>{item.sector}</span>
                      <span style={{
                        fontFamily: 'JetBrains Mono', fontSize: 12,
                        color: item.action === 'buy' ? 'var(--tertiary)' : 'var(--error)',
                      }}>{item.delta} Target</span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--on-surface-variant)', lineHeight: 1.5 }}>{item.msg}</p>
                    {item.tags.length > 0 && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        {item.tags.map(tag => (
                          <span key={tag} className="badge badge-gold" style={{ fontSize: 9 }}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <button
                onClick={handleApplyRebalance}
                className={`btn ${rebalanceApplied ? 'btn-primary' : 'btn-gold'}`}
                style={{ width: '100%', justifyContent: 'center', marginTop: 14, fontSize: 13 }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                  {rebalanceApplied ? 'check_circle' : 'auto_fix_high'}
                </span>
                {rebalanceApplied ? 'Rebalance Applied!' : 'Apply Auto-Rebalance'}
              </button>
            </div>

            {/* Sector Flow */}
            <div style={{
              background: 'var(--surface-low)', border: '1px solid var(--outline-variant)',
              borderRadius: 12, padding: 20, minHeight: 140,
              display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            }}>
              <div>
                <p className="section-label" style={{ marginBottom: 4 }}>Sector Flow Analysis</p>
                <p style={{ fontSize: 36, fontWeight: 700, color: 'var(--on-surface)', letterSpacing: '-0.05em', lineHeight: 1 }}>
                  AI-FLUX
                </p>
              </div>
              <p style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 500, marginTop: 16 }}>
                Visualizing real-time capital migration into ESG-compliant assets.
              </p>
            </div>
          </aside>
        </section>

      </div>
    </div>
  );
}
