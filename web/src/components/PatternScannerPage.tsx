import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Asset } from '../engine/types';
import { generatePriceSeries, encodeMoves, PATTERN_PRESETS, SERIES_DAYS } from '../engine/data/priceSeries';
import type { PriceSeries } from '../engine/data/priceSeries';
import { naiveMatch, kmpMatch, rabinKarpMatch, automatonMatch, DEFAULT_ALPHABET } from '../engine/algorithms/stringMatching';
import type { KmpStep, MatchResult } from '../engine/algorithms/stringMatching';
import { fmtInt, fmtMs, ticker } from '../lib/format';
import { CardTitle, Note, PageHeader, StatRow, StepPlayer } from './algo/shared';
import { useStepPlayer } from './algo/useStepPlayer';

const MODULI = [13, 101, 1_000_003];
const MAX_PATTERN = 40;
const TIMING_REPEATS = 30;

function timed<T>(fn: () => T): { result: T; ms: number } {
  const result = fn();
  const t0 = performance.now();
  for (let i = 0; i < TIMING_REPEATS; i++) fn();
  return { result, ms: (performance.now() - t0) / TIMING_REPEATS };
}

interface Scan {
  id: number;
  asset: Asset;
  thresholdPct: number;
  pattern: string;
  modulus: number;
  series: PriceSeries;
  text: string;
  naive: { result: MatchResult; ms: number };
  kmp: { result: ReturnType<typeof kmpMatch>; ms: number };
  rk: { result: ReturnType<typeof rabinKarpMatch>; ms: number };
  fa: { result: ReturnType<typeof automatonMatch>; ms: number };
}

function runScan(asset: Asset, thresholdPct: number, pattern: string, modulus: number): Scan {
  const series = generatePriceSeries(asset);
  const text = encodeMoves(series.returns, thresholdPct / 100);
  return {
    id: Date.now(),
    asset, thresholdPct, pattern, modulus, series, text,
    naive: timed(() => naiveMatch(text, pattern)),
    // Steps are recorded once for the player; timing runs without them.
    kmp: { result: kmpMatch(text, pattern, { recordSteps: true }), ms: timed(() => kmpMatch(text, pattern)).ms },
    rk: timed(() => rabinKarpMatch(text, pattern, modulus)),
    fa: timed(() => automatonMatch(text, pattern)),
  };
}

export function PatternScannerPage({ assets }: { assets: Asset[] }) {
  const [assetName, setAssetName] = useState(assets[1]?.name ?? assets[0]?.name ?? '');
  const [thresholdText, setThresholdText] = useState('0.5');
  const [pattern, setPattern] = useState('UUU');
  const [rejected, setRejected] = useState('');
  const [modulus, setModulus] = useState(13);
  const [scan, setScan] = useState<Scan | null>(null);

  const asset = assets.find(a => a.name === assetName) ?? assets[0];
  const threshold = Number(thresholdText);
  const thresholdError = thresholdText.trim() === '' || !Number.isFinite(threshold) || threshold < 0 || threshold > 10
    ? 'Enter a threshold between 0 and 10 %.' : '';
  const patternError = pattern.length === 0 ? 'Enter a pattern of U, D and F (or pick a preset).' : '';
  const canScan = !thresholdError && !patternError;
  const stale = scan !== null && (scan.asset.name !== asset.name || scan.thresholdPct !== threshold || scan.pattern !== pattern || scan.modulus !== modulus);

  const onPattern = (raw: string) => {
    const upper = raw.toUpperCase();
    const kept = upper.replace(/[^UDF]/g, '').slice(0, MAX_PATTERN);
    const dropped = [...new Set(upper.replace(/[UDF]/g, ''))].join('');
    setRejected(dropped);
    setPattern(kept);
  };

  const doScan = () => {
    if (!canScan) return;
    setScan(runScan(asset, threshold, pattern, modulus));
  };

  return (
    <div className="algo-page stagger">
      <PageHeader label="Algorithms · Strings" title="Pattern Scanner" unit="Unit IV" complexity="KMP O(n + m)">
        Traders look for recurring price shapes, such as three up days in a row. Encoding each day as U (up), D (down) or F (flat)
        turns {SERIES_DAYS} days of prices into a string, so finding a chart pattern becomes string matching. Prices are a seeded <b>sample</b> random walk.
      </PageHeader>

      {/* ── Controls ── */}
      <section className="card" aria-label="Scan settings">
        <div className="controls">
          <div className="field grow">
            <label className="form-label" htmlFor="ps-asset">Asset</label>
            <select id="ps-asset" className="form-input" value={asset.name} onChange={e => setAssetName(e.target.value)}>
              {assets.map(a => <option key={a.name} value={a.name}>{a.name}</option>)}
            </select>
          </div>
          <div className="field" style={{ width: 150 }}>
            <label className="form-label" htmlFor="ps-thr">Flat band ± (%)</label>
            <input id="ps-thr" type="number" inputMode="decimal" className="form-input" min={0} max={10} step={0.1} value={thresholdText}
              aria-invalid={thresholdError !== ''} aria-describedby={thresholdError ? 'ps-thr-err' : undefined}
              onChange={e => setThresholdText(e.target.value)} />
          </div>
          <div className="field grow">
            <label className="form-label" htmlFor="ps-pattern">Pattern (U / D / F)</label>
            <input id="ps-pattern" className="form-input" value={pattern} maxLength={MAX_PATTERN} autoComplete="off" spellCheck={false}
              aria-invalid={patternError !== ''} aria-describedby="ps-pattern-help"
              onChange={e => onPattern(e.target.value)} placeholder="e.g. DDDUUU" />
          </div>
          <div className="field">
            <span className="form-label">Presets</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {PATTERN_PRESETS.map(p => (
                <button key={p.pattern} type="button" className="btn btn-ghost" aria-pressed={pattern === p.pattern}
                  style={{ padding: '7px 10px', fontSize: 12, borderColor: pattern === p.pattern ? 'var(--primary)' : undefined, color: pattern === p.pattern ? 'var(--on-surface)' : undefined }}
                  onClick={() => onPattern(p.pattern)} title={p.pattern}>
                  {p.label} <span className="td-mono" style={{ fontSize: 11, opacity: 0.7 }}>{p.pattern}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="field" style={{ width: 140 }}>
            <label className="form-label" htmlFor="ps-mod">Rabin-Karp prime q</label>
            <select id="ps-mod" className="form-input" value={modulus} onChange={e => setModulus(Number(e.target.value))}>
              {MODULI.map(q => <option key={q} value={q}>{q.toLocaleString('en-US')}</option>)}
            </select>
          </div>
          <div className="primary-action">
            <button type="button" className="btn btn-primary" onClick={doScan} disabled={!canScan}>
              <span className="material-symbols-outlined" aria-hidden="true">search</span>
              Scan
            </button>
          </div>
        </div>
        <div id="ps-pattern-help" style={{ marginTop: 8 }}>
          {thresholdError && <p id="ps-thr-err" className="form-error">{thresholdError}</p>}
          {patternError && <p className="form-error">{patternError}</p>}
          {!patternError && rejected && <p className="form-error">Only U, D and F are allowed: “{rejected}” was ignored.</p>}
          {!patternError && !rejected && !thresholdError && (
            <p className="muted small">
              {stale ? 'Settings changed. Press Scan to search again.' : `Up to ${MAX_PATTERN} characters. A day is U if it rose more than the band, D if it fell more, else F.`}
            </p>
          )}
        </div>
      </section>

      {scan ? (
        <ScanView key={scan.id} scan={scan} />
      ) : (
        <Note>Press <b>Scan</b> to search the price string with all four algorithms and replay KMP step by step.</Note>
      )}
    </div>
  );
}

// ── Results for one scan ─────────────────────────────────────

function ScanView({ scan }: { scan: Scan }) {
  const { text, pattern, kmp, naive, rk, fa } = scan;
  const positions = kmp.result.positions;
  const agree = [naive, rk, fa].every(r => r.result.positions.join(',') === positions.join(','));
  const counts = { U: 0, D: 0, F: 0 } as Record<string, number>;
  for (const ch of text) counts[ch]++;

  let up = 0, down = 0, flat = 0;
  for (const s of positions) {
    const c = text[s + pattern.length];
    if (c === 'U') up++;
    else if (c === 'D') down++;
    else if (c === 'F') flat++;
  }
  const total = up + down + flat;
  const baseUp = text.length ? counts.U / text.length : 0;

  const rows = [
    { name: 'Naive', complexity: 'O((n−m+1)·m)', r: naive, note: 'no preprocessing' },
    { name: 'KMP', complexity: 'O(n + m)', r: kmp, note: 'prefix table π' },
    { name: 'Rabin-Karp', complexity: 'O(n + m) expected', r: rk, spurious: rk.result.spuriousHits, note: `rolling hash mod q = ${scan.modulus.toLocaleString('en-US')}` },
    { name: 'Finite automaton', complexity: 'O(n) + O(m·|Σ|)', r: fa, note: 'table lookups, no comparisons' },
  ];

  return (
    <>
      <section className="card" aria-label="Price chart and matches">
        <CardTitle icon="show_chart" title={`${ticker(scan.asset.name)} · sample price, matched windows highlighted`}
          right={<span className={`badge ${positions.length ? 'badge-gold' : 'badge-blue'}`}>{positions.length} {positions.length === 1 ? 'match' : 'matches'}</span>} />
        <PriceChart prices={scan.series.prices} positions={positions} m={pattern.length} />
        <div style={{ marginTop: 14 }}>
          {positions.length === 0 ? (
            <Note>No window of this sample series matches <span className="td-mono">{pattern}</span>
              {pattern.length > text.length ? ' (the pattern is longer than the text)' : ''}. Try a shorter pattern or a wider flat band.</Note>
          ) : total === 0 ? (
            <Note>The only match ends on the last day, so there is no next day to measure.</Note>
          ) : (
            <Note>
              After <span className="td-mono">{pattern}</span>, the next day was <b style={{ color: 'var(--state-success-text)' }}>up {((up / total) * 100).toFixed(0)}% of the time</b>{' '}
              ({total} {total === 1 ? 'occurrence' : 'occurrences'}: {up} up, {down} down, {flat} flat), against {(baseUp * 100).toFixed(0)}% for an average day.
              {total < 20 && ' With this few occurrences the difference is mostly noise.'}
            </Note>
          )}
        </div>
      </section>

      <KmpPlayer text={text} pattern={pattern} steps={kmp.result.steps} pi={kmp.result.prefixTable} />

      <section className="card" aria-label="Algorithm comparison">
        <CardTitle icon="compare_arrows" title="Four algorithms, one answer"
          right={agree ? <span className="badge badge-green">All four agree</span> : <span className="badge badge-red">Results differ</span>} />
        <div className="table-scroll">
          <table className="data-table compact">
            <thead>
              <tr>
                <th scope="col">Algorithm</th>
                <th scope="col">Complexity</th>
                <th scope="col" style={{ textAlign: 'right' }}>Matches</th>
                <th scope="col" style={{ textAlign: 'right' }}>Comparisons</th>
                <th scope="col" style={{ textAlign: 'right' }}>Preprocessing</th>
                <th scope="col" style={{ textAlign: 'right' }}>Time / run</th>
                <th scope="col" style={{ textAlign: 'right' }}>Spurious hits</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.name}>
                  <th scope="row" style={{ fontWeight: 600, color: 'var(--on-surface)', textTransform: 'none', letterSpacing: 0, fontSize: 14 }}>
                    {row.name}<div className="muted small" style={{ fontWeight: 400 }}>{row.note}</div>
                  </th>
                  <td className="td-mono" style={{ fontSize: 12 }}>{row.complexity}</td>
                  <td className="td-mono" style={{ textAlign: 'right' }}>{row.r.result.positions.length}</td>
                  <td className="td-mono" style={{ textAlign: 'right' }}>{row.name === 'Finite automaton' ? `${fmtInt(row.r.result.comparisons)} lookups` : fmtInt(row.r.result.comparisons)}</td>
                  <td className="td-mono" style={{ textAlign: 'right' }}>{fmtInt(row.r.result.preprocessComparisons)}</td>
                  <td className="td-mono" style={{ textAlign: 'right' }}>{fmtMs(row.r.ms)}</td>
                  <td className="td-mono" style={{ textAlign: 'right', color: row.spurious ? 'var(--state-active)' : undefined }}>{row.spurious === undefined ? '—' : row.spurious}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 14 }}>
          <StatRow items={[
            { label: 'Text length n', value: fmtInt(text.length), sub: `U ${counts.U} · D ${counts.D} · F ${counts.F}` },
            { label: 'Pattern length m', value: pattern.length, sub: pattern },
            { label: 'Naive worst case', value: fmtInt(Math.max(0, text.length - pattern.length + 1) * pattern.length), sub: '(n − m + 1) · m comparisons' },
          ]} />
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>
          Comparisons are counted character tests while scanning, so they don't depend on the machine; times are averaged over {TIMING_REPEATS} runs and do.
          A small prime such as 13 makes Rabin-Karp hash collisions (spurious hits) visible; q = 1,000,003 practically removes them.
        </p>
      </section>

      <section className="grid-2">
        <div className="card">
          <CardTitle icon="table_rows" title="KMP prefix table π" />
          <PrefixTable pattern={pattern} pi={kmp.result.prefixTable} />
          <p className="muted small" style={{ marginTop: 10 }}>
            π[q] is the length of the longest proper prefix of P[1..q] that is also a suffix of it. On a mismatch KMP jumps j back
            to π instead of re-reading text, so i never moves backwards.
          </p>
        </div>
        <div className="card">
          <CardTitle icon="schema" title="Automaton transition table δ(q, a)" />
          <div className="table-scroll" style={{ maxHeight: 440, overflowY: 'auto' }}>
            <table className="data-table compact live-table notation">
              <thead>
                <tr><th scope="col">State q</th>{DEFAULT_ALPHABET.map(a => <th key={a} scope="col" style={{ textAlign: 'center' }}>{a}</th>)}</tr>
              </thead>
              <tbody>
                {fa.result.transitions.map((row, q) => (
                  <tr key={q} style={{ background: q === pattern.length ? 'var(--success-soft)' : undefined }}>
                    <td className="td-mono">{q}{q === pattern.length ? ' · accept' : ''}</td>
                    {row.map((t, a) => (
                      <td key={a} className="td-mono" style={{ textAlign: 'center', color: t === q + 1 ? 'var(--state-success)' : t === 0 ? 'var(--outline)' : 'var(--state-active)' }}>{t}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small" style={{ marginTop: 10 }}>Green advances (q+1), gold falls back to a shorter prefix, grey restarts. Built in O(m·|Σ|) from π.</p>
        </div>
      </section>
    </>
  );
}

function PrefixTable({ pattern, pi, highlight }: { pattern: string; pi: number[]; highlight?: number }) {
  return (
    <div className="table-scroll">
      <table className="data-table compact live-table notation" aria-label="KMP prefix table" style={{ width: 'auto' }}>
        <tbody>
          <tr><th scope="row">q</th>{pi.map((_, q) => <td key={q} className="td-mono" style={{ textAlign: 'center', minWidth: 40 }}>{q + 1}</td>)}</tr>
          <tr><th scope="row">P[q]</th>{pattern.split('').map((c, q) => <td key={q} className="td-mono" style={{ textAlign: 'center', color: 'var(--primary)' }}>{c}</td>)}</tr>
          <tr>
            <th scope="row">π[q]</th>
            {pi.map((v, q) => (
              <td key={q} className="td-mono" style={{
                textAlign: 'center', color: q === highlight ? 'var(--state-active)' : v ? 'var(--on-surface)' : 'var(--outline)',
                background: q === highlight ? 'var(--warning-soft)' : undefined, fontWeight: q === highlight ? 700 : undefined,
              }}>{v}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ── KMP step player ──────────────────────────────────────────

const CELL = 26;

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => setWidth(entries[0].contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function KmpPlayer({ text, pattern, steps, pi }: { text: string; pattern: string; steps: KmpStep[]; pi: number[] }) {
  const player = useStepPlayer(steps.length, 10);
  const [ref, width] = useWidth<HTMLDivElement>();
  const n = text.length;
  const m = pattern.length;
  const W = Math.max(8, Math.floor(width / CELL));
  const k = player.index;
  const cur: KmpStep | null = k > 0 ? steps[k - 1] : null;
  const marks = useMemo(() => steps.flatMap((s, idx) => (s.kind === 'found' ? [idx + 1] : [])), [steps]);
  const foundSoFar = useMemo(() => marks.filter(x => x <= k).length, [marks, k]);

  // Where the pattern sits under the text, and which text index is being looked at.
  const i = cur ? cur.i : 0;
  const shift = !cur ? 0 : cur.kind === 'found' ? cur.i - m + 1 : cur.kind === 'fallback' ? cur.i - cur.next : cur.i - cur.j;
  const start = Math.max(0, Math.min(i - Math.floor(W * 0.6), n - W));
  const visible = text.slice(start, start + W).split('');
  const matchedLen = !cur ? 0 : cur.kind === 'compare' ? cur.j : cur.kind === 'fallback' ? cur.next : m;

  const textClass = (t: number) => {
    if (!cur) return '';
    if (cur.kind === 'compare' && t === cur.i) return cur.equal ? 'cmp-eq' : 'cmp-ne';
    if (t >= shift && t < shift + matchedLen) return 'in-match';
    if (t < shift) return 'done';
    return '';
  };
  const patClass = (q: number) => {
    if (!cur) return q === 0 ? 'cur' : '';
    if (cur.kind === 'compare' && q === cur.j) return cur.equal ? 'matched cur' : 'cur';
    if (q < matchedLen) return 'matched';
    return '';
  };

  let caption: ReactNode;
  if (!cur) {
    caption = <>KMP reads the text left to right exactly once. <span className="k">i</span> is the text position, <span className="k">j</span> the number of pattern characters matched so far. Press play.</>;
  } else if (cur.kind === 'compare') {
    caption = cur.equal
      ? <>i = {cur.i}, j = {cur.j}: T[i] = <b>{text[cur.i]}</b> equals P[j] = <b>{pattern[cur.j]}</b> → <b style={{ color: 'var(--state-success-text)' }}>j = {cur.next}</b>{cur.next === m ? ' (whole pattern matched)' : ''}.</>
      : <>i = {cur.i}, j = {cur.j}: T[i] = <b>{text[cur.i]}</b> ≠ P[j] = <b>{pattern[cur.j]}</b>
        {cur.j === 0 ? <> → nothing matched, move i on.</> : <> → <span style={{ color: 'var(--state-danger-text)' }}>mismatch</span>; fall back through the prefix table.</>}</>;
  } else if (cur.kind === 'fallback') {
    caption = <><b style={{ color: 'var(--state-active-text)' }}>Fallback</b>: j = {cur.j} → π[{cur.j}] = <b>{cur.next}</b>. The first {cur.next} characters are still matched, so the pattern slides right by {cur.j - cur.next} and i does not move back.</>;
  } else {
    caption = <><b style={{ color: 'var(--state-success-text)' }}>Match at position {cur.i - m + 1}</b> (days {cur.i - m + 1}–{cur.i}). j = π[{m}] = {cur.next}, so overlapping matches are still found.</>;
  }

  return (
    <section className="card" aria-label="KMP step player">
      <CardTitle icon="manage_search" title="KMP, step by step"
        right={<span className="badge badge-blue">{foundSoFar} / {marks.length} matches found</span>} />
      <div ref={ref} className="kmp" aria-hidden="true">
        <div className="kmp-row" style={{ height: 16 }}>
          {visible.map((_, t) => (
            <div key={t} className="kmp-cell idx">{(start + t) % 5 === 0 ? start + t : ''}</div>
          ))}
        </div>
        <div className="kmp-row">
          {visible.map((c, t) => <div key={t} className={`kmp-cell tok-${c} ${textClass(start + t)}`}>{c}</div>)}
        </div>
        <div className="kmp-row" style={{ marginTop: 6 }}>
          <div className="kmp-pattern" style={{ transform: `translateX(${(shift - start) * (CELL - 1)}px)` }}>
            {pattern.split('').map((c, q) => <div key={q} className={`kmp-cell ${patClass(q)}`}>{c}</div>)}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 14 }}>
        <PrefixTable pattern={pattern} pi={pi} highlight={cur?.kind === 'fallback' ? cur.j - 1 : cur?.kind === 'found' ? m - 1 : undefined} />
      </div>
      <div style={{ marginTop: 14 }}>
        <StepPlayer player={player} caption={caption} label="KMP" marks={marks} />
      </div>
    </section>
  );
}

// ── Price chart ──────────────────────────────────────────────

function PriceChart({ prices, positions, m }: { prices: number[]; positions: number[]; m: number }) {
  const W = 1000;
  const H = 260;
  const pad = { l: 48, r: 8, t: 10, b: 22 };
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const sx = (i: number) => pad.l + (i / (prices.length - 1)) * (W - pad.l - pad.r);
  const sy = (p: number) => pad.t + (1 - (p - min) / (max - min || 1)) * (H - pad.t - pad.b);
  const line = prices.map((p, i) => `${sx(i).toFixed(1)},${sy(p).toFixed(1)}`).join(' ');
  const ticks = [min, (min + max) / 2, max];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }} role="img"
      aria-label={`Sample price series over ${prices.length} days with ${positions.length} matched windows`}>
      {ticks.map(t => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="var(--outline-variant)" strokeWidth={0.5} />
          <text x={pad.l - 6} y={sy(t) + 3} fontSize={10} textAnchor="end" fill="var(--on-surface-variant)" fontFamily="JetBrains Mono">{t.toFixed(0)}</text>
        </g>
      ))}
      {/* Match window s covers moves s..s+m-1, i.e. prices s..s+m */}
      {positions.map((s, idx) => (
        <rect key={s} className="match-band" x={sx(s)} y={pad.t} width={Math.max(sx(s + m) - sx(s), 2)} height={H - pad.t - pad.b}
          style={{ fill: 'var(--warning)', fillOpacity: 0.22, stroke: 'var(--warning)', strokeOpacity: 0.7, animationDelay: `${Math.min(idx, 12) * 30}ms` }} strokeWidth={0.75}>
          <title>{`match: days ${s}–${s + m}`}</title>
        </rect>
      ))}
      <polyline points={line} fill="none" style={{ stroke: 'var(--brand)' }} strokeWidth={1.6} />
      {[0, 250, 500, prices.length - 1].map((d, k, arr) => (
        <text key={d} x={sx(d)} y={H - 6} fontSize={10} textAnchor={k === 0 ? 'start' : k === arr.length - 1 ? 'end' : 'middle'}
          fill="var(--on-surface-variant)" fontFamily="JetBrains Mono">day {d}</text>
      ))}
    </svg>
  );
}
