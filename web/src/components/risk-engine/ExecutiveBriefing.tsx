import type { RiskSummary } from '../../risk-engine/types';

const SEVERITY_STYLES: Record<string, { bg: string; border: string; iconColor: string }> = {
  critical: { bg: 'rgba(147,0,10,0.12)', border: 'rgba(255,180,171,0.3)', iconColor: '#ffb4ab' },
  warning:  { bg: 'rgba(37,20,0,0.15)', border: 'rgba(255,185,95,0.3)', iconColor: '#ffb95f' },
  info:     { bg: 'rgba(15,23,42,0.3)', border: 'rgba(190,198,224,0.2)', iconColor: '#bec6e0' },
  positive: { bg: 'rgba(16,185,129,0.08)', border: 'rgba(52,211,153,0.2)', iconColor: '#34d399' },
};

interface ExecutiveBriefingProps {
  summary: RiskSummary;
}

export function ExecutiveBriefing({ summary }: ExecutiveBriefingProps) {
  const hasCritical = summary.bullets.some(b => b.severity === 'critical');
  const headerGradient = hasCritical
    ? 'linear-gradient(135deg, rgba(147,0,10,0.15), rgba(37,20,0,0.1))'
    : 'linear-gradient(135deg, rgba(15,23,42,0.4), rgba(37,20,0,0.08))';

  return (
    <div className="adv-risk-briefing" style={{ background: headerGradient }}>
      {/* Header */}
      <div className="adv-risk-briefing-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="material-symbols-outlined" style={{
            fontSize: 22,
            color: hasCritical ? '#ffb4ab' : '#ffb95f',
            animation: hasCritical ? 'gold-pulse 2s cubic-bezier(0.4,0,0.6,1) infinite' : undefined,
          }}>
            neurology
          </span>
          <div>
            <div className="adv-risk-briefing-label">AI Risk Intelligence</div>
            <div className="adv-risk-briefing-title">Executive Briefing</div>
          </div>
        </div>
        <div className="adv-risk-briefing-badge" style={{
          borderColor: hasCritical ? 'rgba(255,180,171,0.3)' : 'rgba(255,185,95,0.2)',
          color: hasCritical ? '#ffb4ab' : '#ffb95f',
          background: hasCritical ? 'rgba(147,0,10,0.15)' : 'rgba(37,20,0,0.15)',
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
            {hasCritical ? 'error' : 'check_circle'}
          </span>
          {summary.bullets.length} Findings
        </div>
      </div>

      {/* Headline */}
      <p className="adv-risk-briefing-headline">{summary.headline}</p>

      {/* Bullet cards */}
      <div className="adv-risk-briefing-bullets">
        {summary.bullets.map((bullet, i) => {
          const style = SEVERITY_STYLES[bullet.severity] ?? SEVERITY_STYLES.info;
          return (
            <div
              key={i}
              className="adv-risk-bullet"
              style={{
                background: style.bg,
                borderColor: style.border,
                animationDelay: `${i * 60}ms`,
              }}
            >
              <span className="material-symbols-outlined adv-risk-bullet-icon" style={{ color: style.iconColor }}>
                {bullet.icon}
              </span>
              <div className="adv-risk-bullet-content">
                <div className="adv-risk-bullet-title">{bullet.title}</div>
                <div className="adv-risk-bullet-body">{bullet.body}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
