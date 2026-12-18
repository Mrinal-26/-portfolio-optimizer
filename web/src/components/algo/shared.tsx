import React, { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { truncateMiddle } from '../../lib/format';
import { PLAYER_SPEEDS } from './useStepPlayer';
import type { StepPlayerState } from './useStepPlayer';

// ── Page header ──────────────────────────────────────────────

/** Label + headline + one-line real-life explanation + "Unit · complexity" chip. */
const UNIT_NUMBER: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5 };

export function PageHeader({ label, title, children, unit, complexity }: {
  label: string;
  title: string;
  children: ReactNode;
  unit: string;
  complexity: string;
}) {
  // "Unit III" → data-unit="3": the unit colour tints the label and the chip.
  const unitNo = UNIT_NUMBER[unit.replace(/^Units? /, '')];
  return (
    <header className="page-header" data-unit={unitNo}>
      <div>
        <p className="section-label">{label}</p>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
      <span className="unit-chip" data-unit={unitNo} title="Syllabus unit and time complexity">
        <b>{unit}</b> {complexity}
      </span>
    </header>
  );
}

export function CardTitle({ icon, title, right }: { icon?: string; title: string; right?: ReactNode }) {
  return (
    <div className="card-title">
      <h2>{icon && <span className="material-symbols-outlined" aria-hidden="true">{icon}</span>}{title}</h2>
      {right}
    </div>
  );
}

export function StatRow({ items }: { items: { label: string; value: ReactNode; sub?: ReactNode; color?: string }[] }) {
  return (
    <dl className="stat-row">
      {items.map(it => (
        <div key={it.label}>
          <dt>{it.label}</dt>
          <dd style={it.color ? { color: it.color } : undefined}>
            {it.value}
            {it.sub && <small>{it.sub}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'error' | 'ok' }) {
  const palette = {
    info: { bg: 'var(--info-soft)', border: 'transparent', color: 'var(--info-text)', icon: 'info' },
    warn: { bg: 'var(--warning-soft)', border: 'transparent', color: 'var(--warning-text)', icon: 'warning' },
    error: { bg: 'var(--danger-soft)', border: 'transparent', color: 'var(--danger-text)', icon: 'block' },
    ok: { bg: 'var(--success-soft)', border: 'transparent', color: 'var(--success-text)', icon: 'check_circle' },
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : undefined} style={{
      display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 8,
      background: palette.bg, border: `1px solid ${palette.border}`, fontSize: 13, lineHeight: 1.55, color: 'var(--on-surface)',
    }}>
      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18, color: palette.color, marginTop: 1 }}>{palette.icon}</span>
      <div style={{ minWidth: 0 }}>{children}</div>
    </div>
  );
}

/** Segmented control (aria-pressed buttons). */
export function Segmented<T extends string | number>({ options, value, onChange, label }: {
  options: { value: T; label: ReactNode; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(o => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} title={o.title} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Long number: truncated in the middle, full value on hover and via the copy button. */
export function LongNumber({ value, keep = 10, color }: { value: bigint | string; keep?: number; color?: string }) {
  const s = typeof value === 'bigint' ? value.toString() : value;
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(s).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  };
  const short = truncateMiddle(s, keep);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, maxWidth: '100%', minWidth: 0 }}>
      <span className="td-mono" title={s} style={{ fontSize: 12, color: color ?? 'var(--on-surface)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {short}
      </span>
      {short !== s && (
        <button type="button" className="copy-btn" onClick={copy} aria-label={copied ? 'Copied' : `Copy full value (${s.length} digits)`} title="Copy full value">
          <span className="material-symbols-outlined" aria-hidden="true">{copied ? 'check' : 'content_copy'}</span>
        </button>
      )}
    </span>
  );
}

// ── Step player ──────────────────────────────────────────────

export function StepPlayer({ player, caption, label, marks }: {
  player: StepPlayerState;
  caption: ReactNode;
  label: string;
  /** Step indices to mark on the scrubber (e.g. matches found). */
  marks?: number[];
}) {
  const { index, count, playing, speed } = player;
  const atStart = index === 0;
  const atEnd = index >= count;
  return (
    <div className="player" role="group" aria-label={`${label} step player`} onKeyDown={player.onKeyDown}>
      <div className="player-caption" aria-live="polite">{caption}</div>
      <div className="player-bar">
        <button type="button" className="icon-btn" onClick={player.reset} disabled={atStart} aria-label="Reset to the first step" title="Reset (Home)">
          <span className="material-symbols-outlined" aria-hidden="true">first_page</span>
        </button>
        <button type="button" className="icon-btn" onClick={() => player.step(-1)} disabled={atStart} aria-label="Step back" title="Step back (←)">
          <span className="material-symbols-outlined" aria-hidden="true">chevron_left</span>
        </button>
        <button type="button" className="icon-btn play" onClick={player.toggle} disabled={count === 0}
          aria-label={playing ? 'Pause' : atEnd ? 'Replay' : 'Play'} title={`${playing ? 'Pause' : 'Play'} (Space)`}>
          <span className="material-symbols-outlined" aria-hidden="true">{playing ? 'pause' : atEnd ? 'replay' : 'play_arrow'}</span>
        </button>
        <button type="button" className="icon-btn" onClick={() => player.step(1)} disabled={atEnd} aria-label="Step forward" title="Step forward (→)">
          <span className="material-symbols-outlined" aria-hidden="true">chevron_right</span>
        </button>
        <div className="player-track">
          <input type="range" min={0} max={count} value={index} aria-label="Step" onChange={e => player.setIndex(Number(e.target.value))} />
          {marks && count > 0 && (
            <div className="player-marks" aria-hidden="true">
              {marks.map(m => <span key={m} style={{ left: `${(m / count) * 100}%` }} />)}
            </div>
          )}
        </div>
        <span className="player-count">{index} / {count}</span>
        <Segmented
          label="Playback speed"
          value={speed}
          onChange={player.setSpeed}
          options={PLAYER_SPEEDS.map(s => ({ value: s, label: `${s}×` }))}
        />
      </div>
      <p className="player-hint"><kbd>Space</kbd> play / pause · <kbd>←</kbd> <kbd>→</kbd> step · <kbd>Home</kbd> reset (focus the player first)</p>
    </div>
  );
}

// ── Graph view ───────────────────────────────────────────────

export type EdgeState = 'idle' | 'tree' | 'relaxing' | 'updated' | 'cycle';
export type NodeState = 'idle' | 'active' | 'updated' | 'cycle';

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Point on the quadratic Bézier p0 → c → p1 at t ∈ [0, 1]. */
function bezier(t: number, p0: { x: number; y: number }, c: { x: number; y: number }, p1: { x: number; y: number }) {
  const u = 1 - t;
  return { x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y };
}

export function GraphView({ labels, symbols, edges, nodeStates, nodeSubs, ariaLabel, travel, pulseKey }: {
  labels: readonly string[];
  /** Short glyph per node (e.g. currency symbol), drawn as the node's badge. */
  symbols?: readonly string[];
  /** Directed edges. Idle edges are invisible; the faint undirected base lines show the full graph. */
  edges: { from: number; to: number; state: EdgeState; key: string }[];
  nodeStates: NodeState[];
  nodeSubs?: string[];
  ariaLabel: string;
  /** A dot travels along this edge (restarts when `key` changes) — the relaxation being tested. */
  travel?: { from: number; to: number; key: string; duration: number } | null;
  /** Changes whenever a node's distance improves, so its pulse replays. */
  pulseKey?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const size = 360;
  const c = size / 2;
  const R = 128;
  const nodeR = 25;
  const n = labels.length;
  const pos = labels.map((_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return { x: c + R * Math.cos(a), y: c + R * Math.sin(a) };
  });
  const markerFor: Partial<Record<EdgeState, string>> = {
    relaxing: 'var(--warning)', updated: 'var(--success)', cycle: 'var(--danger)', tree: 'var(--brand)',
  };
  const geom = (from: number, to: number) => {
    const p = pos[from];
    const q = pos[to];
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    // Bend to the right of the direction of travel so u→v and v→u stay distinguishable.
    const ctrl = { x: (p.x + q.x) / 2 - uy * 16, y: (p.y + q.y) / 2 + ux * 16 };
    const start = { x: p.x + ux * nodeR, y: p.y + uy * nodeR };
    const end = { x: q.x - ux * (nodeR + 4), y: q.y - uy * (nodeR + 4) };
    return { ctrl, start, end };
  };

  // Travelling dot: positioned along the edge's curve on each animation frame.
  const dotRef = useRef<SVGCircleElement>(null);
  const travelKey = travel?.key;
  useEffect(() => {
    const dot = dotRef.current;
    if (!dot || !travel) return;
    const g = geom(travel.from, travel.to);
    const place = (t: number) => {
      const pt = bezier(t, g.start, g.ctrl, g.end);
      dot.setAttribute('cx', String(pt.x));
      dot.setAttribute('cy', String(pt.y));
    };
    if (reduceMotion() || travel.duration < 40) {
      place(1);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / travel.duration);
      place(1 - Math.pow(1 - p, 2));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // geom depends only on stable layout; restart only when the travelling edge changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelKey]);

  const cycleEdges = edges.filter(e => e.state === 'cycle');
  const otherEdges = edges.filter(e => e.state !== 'cycle');
  const drawEdge = (e: (typeof edges)[number]) => {
    const g = geom(e.from, e.to);
    const marker = e.state !== 'idle' ? `url(#${uid}-${e.state})` : undefined;
    return <path key={e.key} className={`gv-edge ${e.state}`} d={`M${g.start.x},${g.start.y} Q${g.ctrl.x},${g.ctrl.y} ${g.end.x},${g.end.y}`} pathLength={1} markerEnd={marker} />;
  };

  return (
    <svg viewBox={`-14 -14 ${size + 28} ${size + 28}`} className="gv" role="img" aria-label={ariaLabel}>
      <defs>
        {Object.entries(markerFor).map(([state, color]) => (
          <marker key={state} id={`${uid}-${state}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" style={{ fill: color }} />
          </marker>
        ))}
      </defs>
      {pos.map((p, i) => pos.map((q, j) => (j > i ? <line key={`b${i}-${j}`} className="gv-base" x1={p.x} y1={p.y} x2={q.x} y2={q.y} /> : null)))}
      {otherEdges.map(drawEdge)}
      {cycleEdges.length > 0 && <g className="gv-cycle-glow">{cycleEdges.map(drawEdge)}</g>}
      {travel && <circle ref={dotRef} className="gv-dot" r={5} cx={pos[travel.from].x} cy={pos[travel.from].y} />}
      {pos.map((p, i) => {
        const state = nodeStates[i] ?? 'idle';
        return (
          <g key={labels[i]} className={`gv-node ${state} ${state === 'updated' ? 'improved' : ''}`}
            style={{ '--node': 'var(--brand)' } as React.CSSProperties}>
            {/* Re-keyed on each improvement so the pulse replays. */}
            <g key={state === 'updated' ? pulseKey : 'still'} className="pulse">
              <circle className="halo" cx={p.x} cy={p.y} r={nodeR + 6} />
              <circle className="disc" cx={p.x} cy={p.y} r={nodeR} />
            </g>
            {symbols && <text className="sym" x={p.x} y={p.y - 7} textAnchor="middle">{symbols[i]}</text>}
            <text x={p.x} y={p.y + (symbols ? 7 : nodeSubs ? -1 : 4)} textAnchor="middle">{labels[i]}</text>
            {nodeSubs && <text className="sub" x={p.x} y={p.y + nodeR + 16} textAnchor="middle">{nodeSubs[i]}</text>}
          </g>
        );
      })}
    </svg>
  );
}

// ── Line chart with hover / keyboard tooltip ─────────────────

export interface ChartSeries {
  label: string;
  color: string;
  points: { x: number; y: number }[];
  dashed?: boolean;
}

function niceTicks(max: number, count = 5): number[] {
  if (max <= 0) return [0];
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

function compact(v: number): string {
  if (Math.abs(v) >= 1000) return `${+(v / 1000).toFixed(1)}k`;
  return `${+v.toFixed(2)}`;
}

/**
 * Curves draw in once (stroke-dashoffset) when the chart mounts or its data changes.
 * Hovering a curve or its legend item highlights it and fades the others.
 */
export function LineChart({ series, xLabel, yLabel, height = 240, xTickFormat, title }: {
  series: ChartSeries[];
  xLabel: string;
  yLabel: string;
  height?: number;
  xTickFormat?: (x: number) => string;
  title: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [focusSeries, setFocusSeries] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 560;
  const H = height;
  const pad = { l: 52, r: 16, t: 12, b: 40 };
  const all = series.flatMap(s => s.points);
  const xs = [...new Set(all.map(p => p.x))].sort((a, b) => a - b);
  const xMin = xs[0];
  const xMax = xs[xs.length - 1];
  const yTicks = niceTicks(Math.max(...all.map(p => p.y)));
  const yMax = yTicks[yTicks.length - 1] || 1;
  const sx = (x: number) => pad.l + ((x - xMin) / (xMax - xMin || 1)) * (W - pad.l - pad.r);
  const sy = (y: number) => H - pad.b - (y / yMax) * (H - pad.t - pad.b);
  const fmtX = (x: number) => (xTickFormat ? xTickFormat(x) : compact(x));
  const xtShown = xs.length > 11 ? xs.filter((_, i) => i % Math.ceil(xs.length / 11) === 0) : xs;
  const dataKey = series.map(s => s.points.map(p => p.y).join(',')).join('|');

  const onMove = (e: MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    xs.forEach((x, i) => { if (Math.abs(sx(x) - vx) < Math.abs(sx(xs[best]) - vx)) best = i; });
    setHover(best);
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setHover(h => Math.max(0, Math.min(xs.length - 1, (h ?? -1) + (e.key === 'ArrowRight' ? 1 : -1))));
    } else if (e.key === 'Escape') setHover(null);
  };
  const hx = hover !== null ? xs[hover] : null;
  const tipLeft = hx !== null ? (sx(hx) / W) * 100 : 0;
  const cls = (label: string) => `series ${focusSeries && focusSeries !== label ? 'dim' : ''}`;

  return (
    <div className="chart-wrap">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" role="img" tabIndex={0} className="focus-ring"
        aria-label={`${title}: ${yLabel} against ${xLabel}. Use the arrow keys to read values.`}
        style={{ display: 'block', borderRadius: 8 }} onMouseMove={onMove} onMouseLeave={() => { setHover(null); setFocusSeries(null); }}
        onKeyDown={onKey} onBlur={() => setHover(null)}>
        {yTicks.map(t => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} style={{ stroke: 'var(--border)' }} strokeWidth={1} />
            <text x={pad.l - 6} y={sy(t) + 3} textAnchor="end" fontSize={9} style={{ fill: 'var(--ink-2)' }} fontFamily="JetBrains Mono">{compact(t)}</text>
          </g>
        ))}
        {xtShown.map(t => (
          <text key={t} x={sx(t)} y={H - pad.b + 14} textAnchor="middle" fontSize={9} style={{ fill: 'var(--ink-2)' }} fontFamily="JetBrains Mono">{fmtX(t)}</text>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} style={{ stroke: 'var(--ink-3)' }} strokeWidth={1} />
        <line x1={pad.l} x2={pad.l} y1={pad.t} y2={H - pad.b} style={{ stroke: 'var(--ink-3)' }} strokeWidth={1} />
        <text x={(pad.l + W - pad.r) / 2} y={H - 6} textAnchor="middle" fontSize={10} style={{ fill: 'var(--ink-2)' }}>{xLabel}</text>
        <text x={12} y={(pad.t + H - pad.b) / 2} textAnchor="middle" fontSize={10} style={{ fill: 'var(--ink-2)' }}
          transform={`rotate(-90 12 ${(pad.t + H - pad.b) / 2})`}>{yLabel}</text>
        {hx !== null && <line x1={sx(hx)} x2={sx(hx)} y1={pad.t} y2={H - pad.b} style={{ stroke: 'var(--ink-3)' }} strokeDasharray="3 3" />}
        {series.map(s => (
          <g key={`${s.label}-${dataKey}`} className={cls(s.label)}
            onMouseEnter={() => setFocusSeries(s.label)} onMouseLeave={() => setFocusSeries(null)}>
            {/* Wide invisible stroke = comfortable hover target. */}
            <polyline fill="none" stroke="transparent" strokeWidth={14} points={s.points.map(p => `${sx(p.x)},${sy(p.y)}`).join(' ')} />
            <polyline className={s.dashed ? undefined : 'draw-in'} pathLength={s.dashed ? undefined : 1} fill="none"
              style={{ stroke: s.color }} strokeWidth={2.25} strokeDasharray={s.dashed ? '5 4' : undefined}
              strokeLinecap="round" strokeLinejoin="round" points={s.points.map(p => `${sx(p.x)},${sy(p.y)}`).join(' ')} />
            {!s.dashed && s.points.map(p => (
              <circle key={p.x} cx={sx(p.x)} cy={sy(p.y)} r={p.x === hx ? 4.5 : 3} style={{ fill: s.color, stroke: 'var(--card-bg)' }} strokeWidth={1.5} />
            ))}
          </g>
        ))}
      </svg>
      {hx !== null && (
        <div className="chart-tip" style={{ left: `${tipLeft}%`, top: 8, transform: `translateX(${tipLeft > 60 ? '-105%' : '8px'})` }}>
          <div className="muted small" style={{ marginBottom: 4 }}>{xLabel.split(' (')[0]} = {fmtX(hx)}</div>
          {series.map(s => {
            const pt = s.points.find(p => p.x === hx);
            return pt ? (
              <div key={s.label} className="row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink-2)' }}>
                  <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, background: s.color }} />{s.label}
                </span>
                <span>{pt.y >= 100 ? Math.round(pt.y).toLocaleString('en-US') : +pt.y.toFixed(2)}</span>
              </div>
            ) : null;
          })}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        {series.map(s => (
          <span key={s.label} className="legend-item" onMouseEnter={() => setFocusSeries(s.label)} onMouseLeave={() => setFocusSeries(null)}>
            <span aria-hidden="true" style={{ width: 14, height: 0, borderTop: `2.5px ${s.dashed ? 'dashed' : 'solid'} ${s.color}` }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
