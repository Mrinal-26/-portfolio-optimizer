import { Suspense, lazy, memo, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Asset } from '../../engine/types';
import { knapsackTrace } from '../../engine/algorithms/knapsackTrace';
import type { KnapsackTrace } from '../../engine/algorithms/knapsackTrace';
import { ticker } from '../../lib/format';
import { Segmented, StepPlayer } from '../algo/shared';
import { useStepPlayer } from '../algo/useStepPlayer';

// three.js loads only when someone opens the 3D view.
const DpCube = lazy(() => import('./DpCube'));

/** Above this many cells per row the heatmap groups budget columns so it stays readable and fast. */
const MAX_COLS = 160;

/**
 * "How the optimizer decided": the dp[i][w] table at the chosen risk limit, filled cell by cell
 * through the step player, then the backtracking path from dp[n][B][R] to the chosen assets.
 * Collapsed by default; the trace is only computed once it is opened.
 */
export function DpView({ assets, budget, riskLimit, minLiquidity }: { assets: Asset[]; budget: number; riskLimit: number; minLiquidity: number }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="dp-view card" open={open} onToggle={e => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>
        <span className="material-symbols-outlined chev" aria-hidden="true">chevron_right</span>
        How the optimizer decided
        <span className="unit-chip" data-unit="2" style={{ marginLeft: 'auto' }}><b>Unit II</b> O(n·B·R)</span>
      </summary>
      {open && <DpBody assets={assets} budget={budget} riskLimit={riskLimit} minLiquidity={minLiquidity} />}
    </details>
  );
}

function DpBody({ assets, budget, riskLimit, minLiquidity }: { assets: Asset[]; budget: number; riskLimit: number; minLiquidity: number }) {
  const trace = useMemo(() => knapsackTrace(assets, budget, riskLimit, minLiquidity), [assets, budget, riskLimit, minLiquidity]);
  if (!trace) return <p className="muted" style={{ marginTop: 12 }}>No asset passes the liquidity floor, or the budget is 0, so there is no table to show.</p>;
  // Re-key on the inputs so the player restarts when the constraints change.
  return <DpPlayer key={`${trace.B}-${trace.R}-${trace.items.length}-${minLiquidity}`} trace={trace} />;
}

const CW = 8;   // cell width
const CH = 22;  // row height
const LABEL_W = 54;

/** One table row: its label and cells. Re-renders only when its filled-column count changes. */
const DpRow = memo(function DpRow({ trace, i, cols, group, filledCols }: { trace: KnapsackTrace; i: number; cols: number; group: number; filledCols: number }) {
  return (
    <g>
      <text x={LABEL_W - 6} y={i * CH + CH / 2 + 4} textAnchor="end" fontSize={10} style={{ fill: 'var(--ink-2)' }} fontFamily="JetBrains Mono">
        {i === 0 ? '∅' : ticker(trace.items[i - 1].name)}
      </text>
      {Array.from({ length: cols }, (_, c) => {
        const v = trace.slice[i][Math.min(trace.B, c * group + group - 1)];
        const shade = trace.maxValue > 0 ? v / trace.maxValue : 0;
        return (
          <rect key={c} className="cell" x={LABEL_W + c * CW} y={i * CH + 1} width={CW - 1} height={CH - 2}
            style={{ fill: c < filledCols ? `color-mix(in srgb, var(--brand) ${Math.round(10 + shade * 90)}%, var(--card-bg))` : 'var(--raised)' }} />
        );
      })}
    </g>
  );
});

function DpPlayer({ trace }: { trace: KnapsackTrace }) {
  const n = trace.items.length;
  const fillSteps = n * (trace.B + 1); // row 0 is all zeros and starts filled
  const total = fillSteps + trace.path.length;
  // Aim for a ~12 s fill at 1×, whatever the table size.
  const player = useStepPlayer(total, Math.max(20, Math.round(fillSteps / 12)));
  const [view, setView] = useState<'2d' | '3d'>('2d');
  const k = player.index;
  const filled = Math.min(k, fillSteps);
  const pathShown = Math.max(0, k - fillSteps);

  const group = Math.ceil((trace.B + 1) / MAX_COLS);
  const cols = Math.ceil((trace.B + 1) / group);
  const cw = CW;
  const ch = CH;
  const labelW = LABEL_W;
  const W = labelW + cols * cw;
  const H = (n + 1) * ch + 18;

  const curCell = k > 0 && k <= fillSteps ? { i: Math.floor((k - 1) / (trace.B + 1)) + 1, w: (k - 1) % (trace.B + 1) } : null;
  const pathCells = trace.path.slice(0, pathShown);

  // How many columns of each row are filled. Rows are memoised, so a step re-renders (and repaints)
  // only the row being filled, not all (n + 1) × cols rects.
  const fullRows = Math.floor(filled / (trace.B + 1)); // rows 1..fullRows are complete; row 0 always is
  const partial = filled % (trace.B + 1);              // cells filled in row fullRows + 1
  let partCols = 0;
  while (partCols < cols && Math.min(trace.B, partCols * group + group - 1) < partial) partCols++;
  const filledCols = (i: number) => (i <= fullRows ? cols : i === fullRows + 1 ? partCols : 0);

  let caption: ReactNode;
  if (k === 0) {
    caption = <>Row i uses the first i assets; column w is the budget. Each cell holds the best profit with cost ≤ w and risk ≤ R = {trace.R}. Press play to fill the table.</>;
  } else if (curCell) {
    const it = trace.items[curCell.i - 1];
    caption = <>dp[{curCell.i}][{curCell.w}] at r = {trace.R}: skip {ticker(it.name)} or take it (cost {it.cost}, risk {it.risk}) → <b>${trace.slice[curCell.i][curCell.w].toFixed(2)}M</b></>;
  } else {
    const step = trace.path[pathShown - 1];
    const it = step.i > 0 ? trace.items[step.i - 1] : null;
    caption = it
      ? <>Backtrack at i = {step.i}, w = {step.w}, r = {step.r}: dp changed from the row above → <b style={{ color: step.take ? 'var(--success-text)' : 'var(--ink-2)' }}>{step.take ? `take ${ticker(it.name)}` : `skip ${ticker(it.name)}`}</b>{step.take ? `, then w −= ${it.cost}, r −= ${it.risk}` : ''}.</>
      : <>Reached i = 0. Chosen: <b>{trace.chosen.map(ticker).join(', ') || 'nothing'}</b> — the same set the optimizer returned.</>;
  }

  return (
    <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ alignSelf: 'flex-start' }}>
        <Segmented
          label="Table view"
          value={view}
          onChange={setView}
          options={[
            { value: '2d', label: `2D slice (r = ${trace.R})`, title: 'dp[i][w] at the chosen risk limit' },
            { value: '3d', label: '3D cube (all r)', title: 'The whole dp[i][w][r] table' },
          ]}
        />
      </div>
      {view === '3d' ? (
        <Suspense fallback={<div className="dp-cube-canvas dp-cube-loading muted small">Loading the 3D view…</div>}>
          <DpCube trace={trace} filled={filled} pathShown={pathShown} />
        </Suspense>
      ) : (
      <>
      <div className="table-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: Math.min(W, 640), display: 'block' }} className="dp-heat" role="img"
          aria-label={`Knapsack table dp[i][w] at risk limit ${trace.R}: ${n} assets by ${trace.B + 1} budget columns`}>
          {Array.from({ length: n + 1 }, (_, i) => (
            <DpRow key={i} trace={trace} i={i} cols={cols} group={group} filledCols={filledCols(i)} />
          ))}
          {curCell && (
            <rect x={labelW + Math.floor(curCell.w / group) * cw - 1} y={curCell.i * ch} width={cw + 1} height={ch}
              fill="none" style={{ stroke: 'var(--ink)' }} strokeWidth={1.5} />
          )}
          {pathCells.map((p, idx) => (
            <rect key={idx} x={labelW + Math.floor(p.w / group) * cw - 1} y={p.i * ch} width={cw + 1} height={ch} fill="none"
              style={{ stroke: p.take ? 'var(--success)' : 'var(--danger)' }} strokeWidth={2} />
          ))}
          {[0, Math.round(trace.B / 2), trace.B].map(w => (
            <text key={w} x={labelW + Math.floor(w / group) * cw + cw / 2} y={H - 4} fontSize={10} textAnchor="middle" style={{ fill: 'var(--ink-2)' }} fontFamily="JetBrains Mono">w={w}</text>
          ))}
        </svg>
      </div>
      <p className="muted small">
        Darker indigo = higher profit. Green outline = an asset taken on the way back, red = skipped. Rows use r = R = {trace.R};
        the path's r drops as risk is used. {group > 1 ? `Each column groups ${group} budget values.` : ''}
      </p>
      </>
      )}
      <StepPlayer player={player} caption={caption} label="Knapsack table" />
    </div>
  );
}
