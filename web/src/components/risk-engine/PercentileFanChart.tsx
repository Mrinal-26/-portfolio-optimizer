import { useState, useCallback } from 'react';
import type { MonteCarloResult } from '../../risk-engine/types';

interface PercentileFanChartProps {
  result: MonteCarloResult;
}

const CHART_W = 800;
const CHART_H = 340;
const PAD = { top: 20, right: 20, bottom: 40, left: 65 };
const INNER_W = CHART_W - PAD.left - PAD.right;
const INNER_H = CHART_H - PAD.top - PAD.bottom;

function formatValue(v: number): string {
  if (v >= 1) return `$${v.toFixed(1)}M`;
  return `$${(v * 1000).toFixed(0)}K`;
}

export function PercentileFanChart({ result }: PercentileFanChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const { percentiles } = result;
  if (percentiles.length < 2) return null;

  // Compute y-axis bounds
  const allValues = percentiles.flatMap(p => [p.p5, p.p95]);
  const yMin = Math.min(...allValues) * 0.95;
  const yMax = Math.max(...allValues) * 1.05;

  const xScale = (month: number) => PAD.left + (month / (percentiles.length - 1)) * INNER_W;
  const yScale = (val: number) => PAD.top + INNER_H - ((val - yMin) / (yMax - yMin)) * INNER_H;

  // Build path strings
  const buildPath = (key: keyof typeof percentiles[0]) =>
    percentiles.map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(p.month).toFixed(1)},${yScale(p[key] as number).toFixed(1)}`).join(' ');

  const pathP5 = buildPath('p5');
  const pathP25 = buildPath('p25');
  const pathP50 = buildPath('p50');
  const pathP75 = buildPath('p75');
  const pathP95 = buildPath('p95');

  // Build fill areas (band between two percentile lines)
  const buildBand = (upper: keyof typeof percentiles[0], lower: keyof typeof percentiles[0]) => {
    const topLine = percentiles.map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(p.month).toFixed(1)},${yScale(p[upper] as number).toFixed(1)}`).join(' ');
    const bottomLine = [...percentiles].reverse().map((p, i) => `${i === 0 ? 'L' : 'L'}${xScale(p.month).toFixed(1)},${yScale(p[lower] as number).toFixed(1)}`).join(' ');
    return `${topLine} ${bottomLine} Z`;
  };

  // Y-axis ticks (5 ticks)
  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + (i / 4) * (yMax - yMin));

  // Handle hover via SVG mouse events
  const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * CHART_W;
    const relX = svgX - PAD.left;
    const monthIdx = Math.round((relX / INNER_W) * (percentiles.length - 1));
    if (monthIdx >= 0 && monthIdx < percentiles.length) {
      setHoverIdx(monthIdx);
    }
  }, [percentiles.length]);

  const handleMouseLeave = useCallback(() => setHoverIdx(null), []);

  const hoveredStep = hoverIdx !== null ? percentiles[hoverIdx] : null;

  return (
    <div className="adv-risk-chart-container">
      <div className="adv-risk-chart-header">
        <div>
          <span className="adv-risk-chart-label">Monte Carlo Simulation</span>
          <span className="adv-risk-chart-title">Portfolio Value Projection</span>
        </div>
        <div className="adv-risk-chart-legend">
          <div className="adv-risk-legend-item">
            <div className="adv-risk-legend-swatch" style={{ background: 'rgba(255,185,95,0.15)' }} />
            <span>90% Band</span>
          </div>
          <div className="adv-risk-legend-item">
            <div className="adv-risk-legend-swatch" style={{ background: 'rgba(190,198,224,0.2)' }} />
            <span>50% Band</span>
          </div>
          <div className="adv-risk-legend-item">
            <div className="adv-risk-legend-line" style={{ background: '#34d399' }} />
            <span>Median</span>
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
          <linearGradient id="adv-band-outer" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#ffb95f" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffb95f" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="adv-band-inner" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#bec6e0" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#bec6e0" stopOpacity="0.06" />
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
              {formatValue(tick)}
            </text>
          </g>
        ))}

        {/* X-axis labels */}
        {percentiles.filter((_, i) => i % Math.max(1, Math.floor(percentiles.length / 6)) === 0 || i === percentiles.length - 1).map((p) => (
          <text
            key={p.month}
            x={xScale(p.month)}
            y={CHART_H - 8}
            textAnchor="middle"
            fill="rgba(198,198,205,0.6)"
            fontSize="10"
            fontFamily="'JetBrains Mono', monospace"
            textDecoration="uppercase"
          >
            M{p.month}
          </text>
        ))}

        {/* 5-95 band (outer) */}
        <path d={buildBand('p95', 'p5')} fill="url(#adv-band-outer)" />

        {/* 25-75 band (inner) */}
        <path d={buildBand('p75', 'p25')} fill="url(#adv-band-inner)" />

        {/* Percentile lines */}
        <path d={pathP5} fill="none" stroke="rgba(255,185,95,0.3)" strokeWidth="1" strokeDasharray="4 3" />
        <path d={pathP95} fill="none" stroke="rgba(255,185,95,0.3)" strokeWidth="1" strokeDasharray="4 3" />
        <path d={pathP25} fill="none" stroke="rgba(190,198,224,0.25)" strokeWidth="1" />
        <path d={pathP75} fill="none" stroke="rgba(190,198,224,0.25)" strokeWidth="1" />

        {/* Median line */}
        <path d={pathP50} fill="none" stroke="#34d399" strokeWidth="2.5"
          style={{ filter: 'drop-shadow(0 0 4px rgba(52,211,153,0.4))' }} />

        {/* Hover crosshair + tooltip */}
        {hoveredStep && hoverIdx !== null && (
          <g>
            <line
              x1={xScale(hoveredStep.month)} y1={PAD.top}
              x2={xScale(hoveredStep.month)} y2={PAD.top + INNER_H}
              stroke="rgba(190,198,224,0.4)" strokeWidth="1" strokeDasharray="3 2"
            />
            {/* Dots on lines */}
            {[
              { val: hoveredStep.p95, color: 'rgba(255,185,95,0.7)' },
              { val: hoveredStep.p75, color: 'rgba(190,198,224,0.5)' },
              { val: hoveredStep.p50, color: '#34d399' },
              { val: hoveredStep.p25, color: 'rgba(190,198,224,0.5)' },
              { val: hoveredStep.p5, color: 'rgba(255,185,95,0.7)' },
            ].map((d, i) => (
              <circle key={i} cx={xScale(hoveredStep.month)} cy={yScale(d.val)} r="3.5" fill={d.color} />
            ))}
          </g>
        )}
      </svg>

      {/* Floating tooltip */}
      {hoveredStep && hoverIdx !== null && (
        <div
          className="adv-risk-tooltip"
          style={{
            left: `${(xScale(hoveredStep.month) / CHART_W) * 100}%`,
            top: 24,
          }}
        >
          <div className="adv-risk-tooltip-title">Month {hoveredStep.month}</div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: 'rgba(255,185,95,0.7)' }}>P95</span>
            <span>{formatValue(hoveredStep.p95)}</span>
          </div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: 'rgba(190,198,224,0.5)' }}>P75</span>
            <span>{formatValue(hoveredStep.p75)}</span>
          </div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: '#34d399' }}>P50</span>
            <span style={{ color: '#34d399', fontWeight: 700 }}>{formatValue(hoveredStep.p50)}</span>
          </div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: 'rgba(190,198,224,0.5)' }}>P25</span>
            <span>{formatValue(hoveredStep.p25)}</span>
          </div>
          <div className="adv-risk-tooltip-row">
            <span style={{ color: 'rgba(255,185,95,0.7)' }}>P5</span>
            <span>{formatValue(hoveredStep.p5)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
