import { useState, useCallback } from 'react';
import type { AssetRiskContribution } from '../../risk-engine/types';

interface WeightVsRiskChartProps {
  contributions: AssetRiskContribution[];
}

const CHART_W = 800;
const CHART_H = 320;
const PAD = { top: 20, right: 20, bottom: 60, left: 50 };
const INNER_W = CHART_W - PAD.left - PAD.right;
const INNER_H = CHART_H - PAD.top - PAD.bottom;

function truncateName(name: string, maxLen: number = 10): string {
  // Extract ticker symbol if present, e.g., "Apple Inc. (AAPL)" -> "AAPL"
  const match = name.match(/\(([^)]+)\)/);
  if (match) return match[1];
  return name.length > maxLen ? name.slice(0, maxLen) + '…' : name;
}

export function WeightVsRiskChart({ contributions }: WeightVsRiskChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (contributions.length === 0) return null;

  const n = contributions.length;
  const barGroupWidth = INNER_W / n;
  const barWidth = Math.min(28, barGroupWidth * 0.35);
  const barGap = 3;

  // Y-axis max
  const maxPct = Math.max(
    ...contributions.map(c => Math.max(c.weight, c.pcr))
  ) * 100;
  const yAxisMax = Math.ceil(maxPct / 10) * 10 + 5;

  const xCenter = (i: number) => PAD.left + barGroupWidth * i + barGroupWidth / 2;
  const yScale = (pct: number) => PAD.top + INNER_H - (pct / yAxisMax) * INNER_H;

  const yTicks = Array.from({ length: 5 }, (_, i) => (i / 4) * yAxisMax);

  const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * CHART_W;
    const relX = svgX - PAD.left;
    const idx = Math.floor((relX / INNER_W) * n);
    if (idx >= 0 && idx < n) {
      setHoverIdx(idx);
    } else {
      setHoverIdx(null);
    }
  }, [n]);

  const handleMouseLeave = useCallback(() => setHoverIdx(null), []);

  return (
    <div className="adv-risk-chart-container">
      <div className="adv-risk-chart-header">
        <div>
          <span className="adv-risk-chart-label">Euler Risk Decomposition</span>
          <span className="adv-risk-chart-title">Capital Weight vs Risk Contribution</span>
        </div>
        <div className="adv-risk-chart-legend">
          <div className="adv-risk-legend-item">
            <div className="adv-risk-legend-swatch" style={{ background: '#bec6e0', borderRadius: 3 }} />
            <span>Capital Weight %</span>
          </div>
          <div className="adv-risk-legend-item">
            <div className="adv-risk-legend-swatch" style={{ background: '#ffb95f', borderRadius: 3 }} />
            <span>Risk Contribution %</span>
          </div>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        style={{ display: 'block' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <defs>
          <linearGradient id="adv-bar-weight" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#bec6e0" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#bec6e0" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="adv-bar-risk" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#ffb95f" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ffb95f" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="adv-bar-risk-hot" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#ffb4ab" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ffb4ab" stopOpacity="0.5" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {yTicks.map((tick, i) => (
          <g key={i}>
            <line
              x1={PAD.left} y1={yScale(tick)}
              x2={CHART_W - PAD.right} y2={yScale(tick)}
              stroke="rgba(144,144,151,0.1)" strokeWidth="1"
            />
            <text
              x={PAD.left - 8} y={yScale(tick) + 4}
              textAnchor="end"
              fill="rgba(198,198,205,0.6)"
              fontSize="10"
              fontFamily="'JetBrains Mono', monospace"
            >
              {tick.toFixed(0)}%
            </text>
          </g>
        ))}

        {/* Bars */}
        {contributions.map((c, i) => {
          const cx = xCenter(i);
          const weightPct = c.weight * 100;
          const riskPct = c.pcr * 100;
          const isHot = c.riskWeightRatio > 1.5;
          const isHovered = hoverIdx === i;

          return (
            <g key={c.name} style={{ opacity: hoverIdx !== null && !isHovered ? 0.4 : 1, transition: 'opacity 0.15s' }}>
              {/* Weight bar */}
              <rect
                x={cx - barWidth - barGap / 2}
                y={yScale(weightPct)}
                width={barWidth}
                height={Math.max(0, yScale(0) - yScale(weightPct))}
                fill="url(#adv-bar-weight)"
                rx="3"
              />
              {/* Risk bar */}
              <rect
                x={cx + barGap / 2}
                y={yScale(riskPct)}
                width={barWidth}
                height={Math.max(0, yScale(0) - yScale(riskPct))}
                fill={isHot ? 'url(#adv-bar-risk-hot)' : 'url(#adv-bar-risk)'}
                rx="3"
                style={isHot ? { filter: 'drop-shadow(0 0 6px rgba(255,180,171,0.3))' } : undefined}
              />

              {/* Risk concentration indicator */}
              {isHot && (
                <text
                  x={cx + barGap / 2 + barWidth / 2}
                  y={yScale(riskPct) - 6}
                  textAnchor="middle"
                  fill="#ffb4ab"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  {c.riskWeightRatio.toFixed(1)}×
                </text>
              )}

              {/* X-axis label */}
              <text
                x={cx}
                y={CHART_H - PAD.bottom + 16}
                textAnchor="middle"
                fill={isHovered ? '#e4e2e4' : 'rgba(198,198,205,0.6)'}
                fontSize="10"
                fontWeight={isHovered ? '700' : '400'}
                fontFamily="'JetBrains Mono', monospace"
                style={{ transition: 'fill 0.15s' }}
              >
                {truncateName(c.name)}
              </text>
              {/* Sector label */}
              <text
                x={cx}
                y={CHART_H - PAD.bottom + 28}
                textAnchor="middle"
                fill="rgba(198,198,205,0.3)"
                fontSize="8"
                fontFamily="'Inter', sans-serif"
              >
                {c.sector}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Floating tooltip */}
      {hoverIdx !== null && contributions[hoverIdx] && (
        <div
          className="adv-risk-tooltip"
          style={{
            left: `${(xCenter(hoverIdx) / CHART_W) * 100}%`,
            top: 24,
          }}
        >
          <div className="adv-risk-tooltip-title">{contributions[hoverIdx].name}</div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: '#bec6e0' }}>Weight</span>
            <span>{(contributions[hoverIdx].weight * 100).toFixed(1)}%</span>
          </div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: '#ffb95f' }}>Risk Contrib</span>
            <span>{(contributions[hoverIdx].pcr * 100).toFixed(1)}%</span>
          </div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: contributions[hoverIdx].riskWeightRatio > 1.5 ? '#ffb4ab' : '#c6c6cd' }}>Risk/Weight</span>
            <span style={{ color: contributions[hoverIdx].riskWeightRatio > 1.5 ? '#ffb4ab' : '#e4e2e4' }}>
              {contributions[hoverIdx].riskWeightRatio.toFixed(2)}×
            </span>
          </div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: '#c6c6cd' }}>MCR</span>
            <span>{(contributions[hoverIdx].mcr * 100).toFixed(2)}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
