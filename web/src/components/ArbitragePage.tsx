import { memo, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { CURRENCIES, RATE_PRESETS, fairMarketRates, marketGlitchRates, randomShockRates } from '../engine/data/forex';
import type { RatePreset } from '../engine/data/forex';
import { detectArbitrage, simulateCycle } from '../engine/algorithms/bellmanFord';
import type { ArbitrageResult } from '../engine/algorithms/bellmanFord';
import { johnsonFromRates, reconstructPath } from '../engine/algorithms/johnson';
import type { JohnsonResult } from '../engine/algorithms/johnson';
import { fmtInt, fmtPct, fmtRate } from '../lib/format';
import { CardTitle, GraphView, Note, PageHeader, Segmented, StatRow, StepPlayer } from './algo/shared';
import { CountUp } from './ui/ui';
import type { EdgeState, NodeState } from './algo/shared';
import { useStepPlayer } from './algo/useStepPlayer';
import type { StepPlayerState } from './algo/useStepPlayer';

const START_AMOUNT = 10_000;
/** Currency glyphs shown on the graph nodes (flag-style labels without relying on emoji flags). */
const SYMBOLS = ['$', '€', '£', '₹', '¥', '₣'];
const N = CURRENCIES.length;

function presetRates(p: RatePreset): number[][] {
  if (p === 'glitch') return marketGlitchRates();
  if (p === 'shock') return randomShockRates();
  return fairMarketRates();
}

/** Accepted range for a quote; outside it the input is almost certainly a typo and the loop maths overflow. */
const MIN_RATE = 1e-9;
const MAX_RATE = 1e9;
const isValidRate = (v: number) => Number.isFinite(v) && v >= MIN_RATE && v <= MAX_RATE;

const toCells = (m: number[][]) => m.map(row => row.map(v => String(+v.toPrecision(8))));

interface Run {
  id: number;
  rates: number[][];
  arb: ArbitrageResult;
  johnson: JohnsonResult;
}

export function ArbitragePage() {
  const [preset, setPreset] = useState<RatePreset>('glitch');
  const [cells, setCells] = useState<string[][]>(() => toCells(marketGlitchRates()));
  const [run, setRun] = useState<Run | null>(null);
  const [stale, setStale] = useState(false);

  const parsed = useMemo(() => cells.map(row => row.map(c => (c.trim() === '' ? NaN : Number(c)))), [cells]);
  const bad = parsed.flatMap((row, i) => row.map((v, j) => ({ i, j, v })).filter(c => c.i !== c.j && !isValidRate(c.v)));
  const fair = useMemo(() => fairMarketRates(), []);
  // Valid but far from the sample quote: probably a typo such as 925463 for 0.925463 (warn, do not block).
  const suspicious = parsed.flatMap((row, i) => row.map((v, j) => ({ i, j, v })))
    .filter(c => c.i !== c.j && isValidRate(c.v) && (c.v / fair[c.i][c.j] > 1.5 || c.v / fair[c.i][c.j] < 1 / 1.5));

  const loadPreset = (p: RatePreset) => {
    setPreset(p);
    setCells(toCells(presetRates(p)));
    setStale(true);
  };

  const editCell = (i: number, j: number, v: string) => {
    setCells(prev => prev.map((row, r) => (r === i ? row.map((c, k) => (k === j ? v : c)) : row)));
    setStale(true);
  };

  const detect = () => {
    if (bad.length) return;
    const rates = parsed.map(r => [...r]);
    setRun({ id: Date.now(), rates, arb: detectArbitrage(rates), johnson: johnsonFromRates(rates) });
    setStale(false);
  };

  return (
    <div className="algo-page stagger">
      <PageHeader label="Algorithms · Graphs" title="Arbitrage Detector" unit="Unit III" complexity="Bellman-Ford O(V·E)">
        When currency quotes disagree, trading round a loop can return more money than you started with. Each quote i→j becomes an
        edge weighted −ln(rate), so a profitable loop is a negative cycle. All figures are <b>sample rates</b>, not live quotes.
      </PageHeader>

      {/* ── Controls ── */}
      <section className="card" aria-labelledby="arb-matrix">
        <CardTitle
          icon="grid_on"
          title="Sample rate matrix"
          right={
            <Segmented
              label="Rate preset"
              value={preset}
              onChange={loadPreset}
              options={RATE_PRESETS.map(p => ({ value: p.id, label: p.label, title: p.description }))}
            />
          }
        />
        <p id="arb-matrix" className="muted" style={{ marginBottom: 12 }}>
          {RATE_PRESETS.find(p => p.id === preset)?.description} Row → column: units of the column currency for one unit of the row
          currency. Every cell is editable; edited quotes are outlined in gold.
        </p>
        <div className="table-scroll">
          <table className="data-table compact">
            <thead>
              <tr>
                <th scope="col">From \ To</th>
                {CURRENCIES.map(c => <th key={c} scope="col" style={{ textAlign: 'right' }}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {CURRENCIES.map((from, i) => (
                <tr key={from}>
                  <th scope="row" className="td-mono" style={{ fontWeight: 700, color: 'var(--on-surface)' }}>{from}</th>
                  {CURRENCIES.map((to, j) => {
                    if (i === j) return <td key={to} className="td-mono" style={{ textAlign: 'right', color: 'var(--outline)' }}>1</td>;
                    const v = parsed[i][j];
                    const invalid = !isValidRate(v);
                    const changed = !invalid && Math.abs(v / fair[i][j] - 1) > 1e-6;
                    return (
                      <td key={to} style={{ padding: '6px 8px' }}>
                        <input
                          className="form-input"
                          inputMode="decimal"
                          aria-label={`${from} to ${to} rate`}
                          aria-invalid={invalid}
                          value={cells[i][j]}
                          onChange={e => editCell(i, j, e.target.value)}
                          style={{ minWidth: 104, padding: '6px 8px', fontSize: 12, textAlign: 'right', borderColor: invalid ? undefined : changed ? 'var(--state-active)' : undefined }}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {bad.length > 0 && (
          <p className="form-error" role="alert">
            {bad.slice(0, 3).map(b => `${CURRENCIES[b.i]} → ${CURRENCIES[b.j]}`).join(', ')}{bad.length > 3 ? ` and ${bad.length - 3} more` : ''}:
            {' '}a rate must be a positive number between 0.000000001 and 1,000,000,000. Fix {bad.length === 1 ? 'it' : 'them'} to run the detector.
          </p>
        )}
        {bad.length === 0 && suspicious.length > 0 && (
          <p className="form-error" style={{ color: 'var(--state-active-text)' }}>
            {suspicious.slice(0, 2).map(c => `${CURRENCIES[c.i]} → ${CURRENCIES[c.j]} = ${cells[c.i][c.j]} (sample quote ${fmtRate(fair[c.i][c.j])})`).join(', ')}
            {suspicious.length > 2 ? ` and ${suspicious.length - 2} more` : ''} {suspicious.length === 1 ? 'is' : 'are'} far from the sample quote. That will create
            a huge arbitrage; check for a missing decimal point if it was not intended.
          </p>
        )}
        <div className="controls" style={{ marginTop: 16 }}>
          <span className="muted small">
            {stale && run ? 'The matrix changed since the last run.' : 'Bellman-Ford runs from a virtual source with 0-weight edges to every currency.'}
          </span>
          <div className="primary-action">
            <button type="button" className="btn btn-primary" onClick={detect} disabled={bad.length > 0}>
              <span className="material-symbols-outlined" aria-hidden="true">play_arrow</span>
              Detect arbitrage
            </button>
          </div>
        </div>
      </section>

      {run ? (
        <RunView key={run.id} run={run} />
      ) : (
        <Note>Press <b>Detect arbitrage</b> to run Bellman-Ford and replay every edge relaxation, pass by pass.</Note>
      )}
    </div>
  );
}

// ── One run: visualiser + results share one step player ──────

function RunView({ run }: { run: Run }) {
  const { arb, rates } = run;
  const steps = arb.steps;
  const S = steps.length;
  const cycle = arb.cycle;
  // The player also walks the cycle edges, one per step, after the relaxations.
  const player = useStepPlayer(S + (cycle ? cycle.length : 0), 6);

  // dist / pred after k relaxation steps, for k = 0..S
  const snapshots = useMemo(() => {
    const dist = new Array<number>(N).fill(0);
    const pred = new Array<number>(N).fill(-1);
    const out = [{ dist: [...dist], pred: [...pred] }];
    for (const s of steps) {
      if (s.updated) {
        dist[s.to] = s.candidate;
        pred[s.to] = s.from;
      }
      out.push({ dist: [...dist], pred: [...pred] });
    }
    return out;
  }, [steps]);

  // The result card only cares about the cycle phase; pass derived values so it skips relaxation steps.
  const litRow = cycle ? player.index - S - 1 : -1; // ledger row matching the lit cycle edge
  const replayDone = cycle !== null && player.index >= player.count && player.count > 0;

  return (
    <>
      <BellmanFordViz run={run} player={player} snapshots={snapshots} />
      <ResultCard arb={arb} rates={rates} litRow={litRow} replayDone={replayDone} />
      <JohnsonCard johnson={run.johnson} rates={rates} />
    </>
  );
}

function fmtDist(d: number): string {
  if (d === 0) return '0';
  return (d > 0 ? '+' : '−') + Math.abs(d).toFixed(4);
}

function BellmanFordViz({ run, player, snapshots }: {
  run: Run;
  player: StepPlayerState;
  snapshots: { dist: number[]; pred: number[] }[];
}) {
  const { arb } = run;
  const S = arb.steps.length;
  const k = player.index;
  const bfK = Math.min(k, S);
  const cur = k > 0 && k <= S ? arb.steps[k - 1] : null;
  const cycle = arb.cycle;
  const cycleShown = cycle ? Math.max(0, k - S) : 0;
  const { dist, pred } = snapshots[bfK];

  const cycleEdgeKeys = new Set<string>();
  if (cycle) for (let t = 0; t < cycleShown; t++) cycleEdgeKeys.add(`${cycle[t]}-${cycle[(t + 1) % cycle.length]}`);

  const edges = arb.edges.map((e, idx) => {
    const key = `${e.from}-${e.to}`;
    let state: EdgeState = 'idle';
    if (cycleEdgeKeys.has(key)) state = 'cycle';
    else if (cur && cur.edge === idx) state = cur.updated ? 'updated' : 'relaxing';
    else if (cycleShown === 0 && pred[e.to] === e.from) state = 'tree';
    return { from: e.from, to: e.to, state, key };
  });

  const nodeStates: NodeState[] = CURRENCIES.map((_, v) => {
    if (cycle && cycleShown > 0 && cycle.slice(0, Math.min(cycle.length, cycleShown + 1)).includes(v)) return 'cycle';
    if (cur && cur.to === v) return cur.updated ? 'updated' : 'active';
    if (cur && cur.from === v) return 'active';
    return 'idle';
  });

  const pass = cur ? cur.pass : bfK === S && S > 0 ? arb.steps[S - 1].pass : 0;
  const totalPasses = arb.passes;

  let caption: ReactNode;
  if (k === 0) {
    caption = <>Every distance starts at <span className="k">0</span>: a virtual source s has a 0-weight edge to each currency, so a negative cycle anywhere is reachable. Press play, or step with the arrow keys.</>;
  } else if (cur) {
    const A = CURRENCIES[cur.from];
    const B = CURRENCIES[cur.to];
    caption = (
      <>
        <b>Pass {cur.pass}{cur.detection ? ' (check pass)' : ''}</b> · relax <span className="k">{A} → {B}</span>: dist[{A}] + w ={' '}
        <span className="k">{fmtDist(cur.candidate)}</span> {cur.updated ? '<' : '≥'} dist[{B}] = <span className="k">{fmtDist(cur.previous)}</span>
        {cur.updated
          ? <> → <b style={{ color: 'var(--state-success-text)' }}>update</b> dist[{B}] and set pred[{B}] = {A}.</>
          : <> → no change.</>}
        {cur.detection && cur.updated && <> <b style={{ color: 'var(--state-danger-text)' }}>Still improving after V−1 passes: a negative cycle exists.</b></>}
      </>
    );
  } else if (cycle && cycleShown > 0) {
    const t = cycleShown - 1;
    const a = cycle[t];
    const b = cycle[(t + 1) % cycle.length];
    caption = (
      <>
        <b style={{ color: 'var(--state-danger-text)' }}>Cycle edge {cycleShown} of {cycle.length}</b> · <span className="k">{CURRENCIES[a]} → {CURRENCIES[b]}</span> at{' '}
        <span className="k">{fmtRate(run.rates[a][b])}</span>. Walking pred V times from a vertex relaxed in the check pass lands inside the loop;
        following pred once round it gives the cycle, reversed into trading order.
      </>
    );
  } else {
    caption = <>Pass {pass} changed nothing, so every distance is final {arb.earlyExit ? `(early exit after ${arb.passes} of ${N - 1} passes)` : ''}. No negative cycle: <b style={{ color: 'var(--state-success-text)' }}>no arbitrage</b>.</>;
  }

  return (
    <section className="card" aria-label="Bellman-Ford replay">
      <CardTitle
        icon="hub"
        title="Bellman-Ford, step by step"
        right={<span className="badge badge-blue">{pass ? `Pass ${pass} / ${totalPasses}` : 'Not started'}</span>}
      />
      <div className="grid-viz">
        <div>
          <GraphView
            labels={CURRENCIES}
            symbols={SYMBOLS}
            edges={edges}
            nodeStates={nodeStates}
            nodeSubs={dist.map(fmtDist)}
            travel={cur ? { from: cur.from, to: cur.to, key: String(k), duration: Math.min(260, 900 / (6 * player.speed)) } : null}
            pulseKey={String(k)}
            ariaLabel={cycle ? `Currency graph; negative cycle ${cycle.map(i => CURRENCIES[i]).join(' to ')}` : 'Currency graph; no negative cycle'}
          />
          <div className="muted small" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', marginTop: 6 }}>
            <Legend color="var(--state-active)" label="testing edge" />
            <Legend color="var(--state-success)" label="dist improved" />
            <Legend color="var(--brand)" label="pred tree" />
            <Legend color="var(--state-danger)" label="negative cycle" />
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table live-table" aria-label="Current distances and predecessors">
            <thead>
              <tr><th scope="col">Currency</th><th scope="col" style={{ textAlign: 'right' }}>dist</th><th scope="col">pred</th></tr>
            </thead>
            <tbody>
              {CURRENCIES.map((c, v) => {
                const cls = nodeStates[v] === 'cycle' ? 'is-cycle' : cur?.to === v ? (cur.updated ? 'is-updated' : 'is-active') : '';
                return (
                  <tr key={c} className={cls}>
                    <th scope="row" className="td-mono" style={{ color: 'var(--on-surface)' }}>{c}</th>
                    <td className="td-mono" style={{ textAlign: 'right' }}>{fmtDist(dist[v])}</td>
                    <td className="td-mono" style={{ color: pred[v] === -1 ? 'var(--outline)' : undefined }}>{pred[v] === -1 ? 's' : CURRENCIES[pred[v]]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="muted small" style={{ marginTop: 10 }}>
            Synchronous passes: after pass k, dist[v] is the cheapest path of at most k edges, in −ln(rate) units. A negative
            distance means converting into that currency along its pred path returned more than it cost.
          </p>
        </div>
      </div>
      <div style={{ marginTop: 16 }}>
        <StepPlayer player={player} caption={caption} label="Bellman-Ford" />
      </div>
    </section>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span aria-hidden="true" style={{ width: 14, height: 0, borderTop: `2px solid ${color}` }} />
      {label}
    </span>
  );
}

// ── Result: cycle, trade ledger, counts ──────────────────────

// Memoised: during the replay only `litRow` / `replayDone` change, and only in the cycle phase.
const ResultCard = memo(function ResultCard({ arb, rates, litRow, replayDone }: { arb: ArbitrageResult; rates: number[][]; litRow: number; replayDone: boolean }) {
  const cycle = arb.cycle;
  const steps = useMemo(() => (cycle ? simulateCycle(rates, cycle, START_AMOUNT) : []), [rates, cycle]);
  const final = steps.length ? steps[steps.length - 1].amountOut : START_AMOUNT;

  const stats = [
    { label: 'Passes used', value: arb.passes, sub: arb.earlyExit ? `early exit (max ${N - 1} + check)` : cycle ? `${N - 1} + check pass` : `of ${N - 1}` },
    { label: 'Relaxations', value: fmtInt(arb.relaxations), sub: `bound V·E = ${fmtInt(N * arb.edgeCount)}` },
    { label: 'dist updates', value: fmtInt(arb.updates), sub: `per pass: ${arb.trace.join(' · ')}` },
  ];

  if (!cycle) {
    return (
      <section className="card" aria-label="Result">
        <CardTitle icon="task_alt" title="Result" right={<span className="badge badge-green">No arbitrage</span>} />
        <StatRow items={stats} />
        <p className="muted" style={{ marginTop: 12 }}>
          Every loop multiplies to less than 1 once the spreads are paid, so there is nothing to exploit.
        </p>
      </section>
    );
  }

  return (
    <section className="card" aria-label="Arbitrage result">
      <CardTitle icon="currency_exchange" title="Arbitrage loop" right={<span className="badge badge-red">Negative cycle</span>} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {[...cycle, cycle[0]].map((c, k) => (
          <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {k > 0 && <span className="material-symbols-outlined" aria-hidden="true" style={{ color: 'var(--state-danger-text)', fontSize: 18 }}>arrow_forward</span>}
            <span className="chip chip-danger">{CURRENCIES[c]}</span>
          </span>
        ))}
        <span className="td-mono" style={{ marginLeft: 8, color: 'var(--state-success-text)', fontWeight: 700 }}>{fmtPct(arb.profit, 3)} per loop</span>
      </div>

      <div className="grid-2">
        <div className="table-scroll">
          <table className="data-table compact live-table" aria-label={`Trading ${START_AMOUNT} ${CURRENCIES[cycle[0]]} round the loop`}>
            <thead>
              <tr><th scope="col">#</th><th scope="col">Trade</th><th scope="col" style={{ textAlign: 'right' }}>Rate</th><th scope="col" style={{ textAlign: 'right' }}>You receive</th></tr>
            </thead>
            <tbody>
              {steps.map((s, k) => (
                <tr key={k} className={k === litRow ? 'is-cycle' : ''}>
                  <td className="td-mono">{k + 1}</td>
                  <td className="td-mono">{s.amountIn.toLocaleString('en-US', { maximumFractionDigits: 2 })} {CURRENCIES[s.from]} → {CURRENCIES[s.to]}</td>
                  <td className="td-mono" style={{ textAlign: 'right' }}>{fmtRate(s.rate)}</td>
                  <td className="td-mono" style={{ textAlign: 'right' }}>{s.amountOut.toLocaleString('en-US', { maximumFractionDigits: 2 })} {CURRENCIES[s.to]}</td>
                </tr>
              ))}
              <tr>
                <td />
                <td colSpan={2} style={{ fontWeight: 700 }}>
                  You end with{' '}
                  {/* Counts up from 10,000 once the cycle replay reaches its last edge. */}
                  <CountUp key={replayDone ? 'done' : 'idle'} value={final} from={replayDone ? START_AMOUNT : undefined}
                    format={v => `${v.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${CURRENCIES[cycle[0]]}`} />
                </td>
                <td className="td-mono" style={{ textAlign: 'right', color: 'var(--success-text)', fontWeight: 700 }}>
                  +{(final - START_AMOUNT).toLocaleString('en-US', { maximumFractionDigits: 2 })} {CURRENCIES[cycle[0]]}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
          <StatRow items={[{ label: 'Profit per loop', value: fmtPct(arb.profit, 3), color: 'var(--state-success-text)', sub: `rates multiply to ${(1 + arb.profit).toFixed(6)}` }, ...stats.slice(0, 1)]} />
          <div style={{ height: 12 }} />
          <StatRow items={stats.slice(1)} />
        </div>
      </div>
    </section>
  );
});

// ── Johnson's all-pairs ──────────────────────────────────────

// Memoised: its props never change during a replay, so it should not re-render on every step.
const JohnsonCard = memo(function JohnsonCard({ johnson: J, rates }: { johnson: JohnsonResult; rates: number[][] }) {
  const [focus, setFocus] = useState<[number, number] | null>(null);

  if (!J.ok) {
    // Rotate so the loop starts at its lowest-index currency, as in the result card.
    const raw = J.negativeCycle ?? [];
    const at = raw.length ? raw.indexOf(Math.min(...raw)) : 0;
    const cyc = [...raw.slice(at), ...raw.slice(0, at)];
    return (
      <section className="card" aria-label="Johnson's algorithm">
        <CardTitle icon="account_tree" title="Johnson's all-pairs best rates" right={<span className="unit-chip"><b>Unit III</b> O(V² log V + V·E)</span>} />
        <Note tone="warn">
          <b>Johnson's algorithm stops here, by design.</b> Its first step runs Bellman-Ford from an added vertex q and found the negative cycle{' '}
          <span className="td-mono">{[...cyc, cyc[0]].map(i => CURRENCIES[i]).join(' → ')}</span>. With such a cycle a path can go round
          the loop again and lower its weight every time, so "the shortest path" has no minimum and all-pairs shortest paths are undefined.
          In money terms, there is no single best rate between those currencies: every extra lap pays again.
        </Note>
        <p className="muted" style={{ marginTop: 12 }}>Load <b>Fair market</b> and detect again to see the all-pairs best-rate matrix.</p>
      </section>
    );
  }

  const hs = J.heapStats;
  const ops = hs.inserts + hs.extractMins + hs.decreaseKeys;
  const better = (i: number, j: number) => i !== j && J.bestRate[i][j] > rates[i][j] * (1 + 1e-9);
  const indirect = CURRENCIES.reduce((acc, _, i) => acc + CURRENCIES.filter((__, j) => better(i, j)).length, 0);
  const info = focus ? describePath(focus[0], focus[1], J, rates) : null;

  return (
    <section className="card" aria-label="Johnson's algorithm">
      <CardTitle icon="account_tree" title="Johnson's all-pairs best rates" right={<span className="unit-chip"><b>Unit III</b> O(V² log V + V·E)</span>} />
      <p className="muted" style={{ marginBottom: 14 }}>
        Bellman-Ford from an added vertex q gives potentials h(v); reweighting w′ = w + h(u) − h(v) makes every edge non-negative,
        so Dijkstra (with a Fibonacci heap) can run from each currency. <b style={{ color: 'var(--state-active-text)' }}>{indirect} pairs</b> get a
        better rate through another currency than through their direct quote.
      </p>
      <div>
        <div>
          <div className="table-scroll">
            <table className="data-table compact" aria-label="Best achievable conversion rate between every pair">
              <thead>
                <tr><th scope="col">From \ To</th>{CURRENCIES.map(c => <th key={c} scope="col" style={{ textAlign: 'right' }}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {CURRENCIES.map((from, i) => (
                  <tr key={from}>
                    <th scope="row" className="td-mono" style={{ color: 'var(--on-surface)' }}>{from}</th>
                    {CURRENCIES.map((to, j) => {
                      const isBetter = better(i, j);
                      const isFocus = focus?.[0] === i && focus?.[1] === j;
                      const d = i !== j ? describePath(i, j, J, rates) : null;
                      return (
                        <td key={to} className={`td-mono ${isBetter ? 'cell-better flash' : ''}`}
                          tabIndex={i !== j ? 0 : undefined}
                          aria-label={d ? `${from} to ${to}: best ${fmtRate(J.bestRate[i][j])} via ${d.path}` : undefined}
                          onMouseEnter={() => i !== j && setFocus([i, j])}
                          onFocus={() => i !== j && setFocus([i, j])}
                          style={{
                            textAlign: 'right', fontSize: 13, cursor: i !== j ? 'help' : undefined,
                            color: i === j ? 'var(--outline)' : isBetter ? 'var(--warning-text)' : 'var(--on-surface)',
                            ['--d' as string]: `${Math.min(i * 6 + j, 24) * 25}ms`,
                            outline: isFocus ? '1px solid var(--state-active)' : undefined, outlineOffset: -1,
                          }}>
                          {i === j ? '1' : fmtRate(J.bestRate[i][j])}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 12, minHeight: 48 }} aria-live="polite">
            {info ? (
              <Note tone={info.better ? 'warn' : 'info'}>
                <span className="td-mono">{info.path}</span> · best {fmtRate(info.best)} vs direct {fmtRate(info.direct)}
                {info.better ? <> — <b>{fmtPct(info.best / info.direct - 1)}</b> better than converting directly.</> : ' — the direct quote is already the best.'}
              </Note>
            ) : (
              <p className="muted small">Hover or tab to a cell to see its path. Gold cells beat the direct quote; for example INR → JPY is cheaper via USD because direct INR crosses carry wide spreads.</p>
            )}
          </div>
        </div>
        <div className="grid-2" style={{ marginTop: 8 }}>
          <table className="data-table compact live-table notation" aria-label="Potentials h(v)">
            <thead><tr><th scope="col">v</th><th scope="col" style={{ textAlign: 'right' }}>h(v)</th></tr></thead>
            <tbody>
              {CURRENCIES.map((c, i) => (
                <tr key={c}><td className="td-mono">{c}</td><td className="td-mono" style={{ textAlign: 'right' }}>{J.h[i].toFixed(5)}</td></tr>
              ))}
            </tbody>
          </table>
          <div>
          <table className="data-table compact live-table" aria-label="Fibonacci heap operation counts">
            <thead><tr><th scope="col">Fibonacci heap ({N} Dijkstra runs)</th><th scope="col" style={{ textAlign: 'right' }}>count</th></tr></thead>
            <tbody>
              {([
                ['insert', hs.inserts], ['extractMin', hs.extractMins], ['decreaseKey', hs.decreaseKeys],
                ['links (consolidate)', hs.links], ['cuts', hs.cuts], ['cascading cuts', hs.cascadingCuts],
              ] as const).map(([k, v]) => (
                <tr key={k}><td>{k}</td><td className="td-mono" style={{ textAlign: 'right' }}>{v}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="muted small">
            {(hs.actualWork / Math.max(ops, 1)).toFixed(2)} units of actual work per heap operation.
            {J.clampedEdges > 0 ? ` ${J.clampedEdges} tiny float negatives clamped to 0 after reweighting.` : ' No reweighted edge needed clamping.'}
          </p>
          </div>
        </div>
      </div>
    </section>
  );
});

function describePath(i: number, j: number, J: JohnsonResult, rates: number[][]) {
  const path = reconstructPath(J.pred, i, j).map(v => CURRENCIES[v]).join(' → ');
  const best = J.bestRate[i][j];
  const direct = rates[i][j];
  return { path, best, direct, better: best > direct * (1 + 1e-9) };
}
