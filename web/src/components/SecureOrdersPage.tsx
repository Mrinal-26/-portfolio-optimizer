import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Asset } from '../engine/types';
import { generatePriceSeries } from '../engine/data/priceSeries';
import { generateKeysAsync, hashMessage, sha256BigInt, signPlain, signCRT, benchmarkSigning, modPow } from '../engine/algorithms/rsa';
import type { KeySize, KeygenProgress, RsaKeyPair, SignBenchmark } from '../engine/algorithms/rsa';
import { lcsDiff } from '../engine/algorithms/lcsDiff';
import { bigToHex, fmtMs } from '../lib/format';
import { CardTitle, LongNumber, PageHeader, Segmented, StatRow } from './algo/shared';

const KEY_SIZES: KeySize[] = [256, 512, 1024];
const BENCH_RUNS = 200;
const MAX_ORDER = 300;

interface Signed {
  order: string;
  digestHex: string;
  h: bigint;
  sigPlain: bigint;
  sigCrt: bigint;
  bench: SignBenchmark;
  key: RsaKeyPair;
}

interface Verification {
  text: string;
  hRecv: bigint;
  recovered: bigint;
  valid: boolean;
}

type StepStatus = 'done' | 'current' | 'locked';

function FlowStep({ status, children }: { status: StepStatus; children: ReactNode }) {
  return <div className={`flow-step is-${status}`}>{children}</div>;
}

/** Horizontal stepper: each connector fills with colour when the step before it is done. */
function Stepper({ steps }: { steps: { label: string; status: StepStatus }[] }) {
  return (
    <nav className="stepper" aria-label="Progress">
      {steps.map((st, k) => (
        <div key={st.label} style={{ display: 'contents' }}>
          {k > 0 && <div className={`stepper-line ${steps[k - 1].status === 'done' ? 'is-done' : ''}`} aria-hidden="true"><span /></div>}
          <div className={`stepper-step is-${st.status}`} aria-current={st.status === 'current' ? 'step' : undefined}>
            <span className="dot">{st.status === 'done' ? <span className="material-symbols-outlined" style={{ fontSize: 17 }}>check</span> : k + 1}</span>
            <span className="label">{st.label}</span>
          </div>
        </div>
      ))}
    </nav>
  );
}

/** Random digits shown while a prime is being searched for; refreshed on each real progress tick. */
const randomDigits = (n: number) => Array.from({ length: n }, (_, i) => String(i === 0 ? 1 + Math.floor(Math.random() * 9) : Math.floor(Math.random() * 10))).join('');

function VerdictIcon({ valid }: { valid: boolean }) {
  return (
    <svg className={`verdict-icon draw ${valid ? '' : 'bad'}`} viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="18" />
      <path pathLength={1} d={valid ? 'M10.5 18.5 L15.5 23.5 L25.5 12.5' : 'M12.5 12.5 L23.5 23.5 M23.5 12.5 L12.5 23.5'} />
    </svg>
  );
}

export function SecureOrdersPage({ assets }: { assets: Asset[] }) {
  // Step 1 — keys
  const [bits, setBits] = useState<KeySize>(512);
  const [keys, setKeys] = useState<RsaKeyPair | null>(null);
  const [progress, setProgress] = useState<KeygenProgress | null>(null);
  const [scramble, setScramble] = useState<{ p: string; q: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Step 2 — order + signature
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [qtyText, setQtyText] = useState('100');
  const [assetName, setAssetName] = useState(assets[0]?.name ?? '');
  const asset = assets.find(a => a.name === assetName) ?? assets[0];
  const lastPrice = useMemo(() => {
    const p = generatePriceSeries(asset).prices;
    return (Math.round(p[p.length - 1] * 100) / 100).toFixed(2);
  }, [asset]);
  const [priceText, setPriceText] = useState<string | null>(null);
  const price = priceText ?? lastPrice;
  const [signing, setSigning] = useState(false);
  const [signed, setSigned] = useState<Signed | null>(null);

  // Step 3 — verification
  const [received, setReceived] = useState('');
  const [verification, setVerification] = useState<Verification | null>(null);

  const qty = Number(qtyText);
  const priceNum = Number(price);
  const qtyError = !Number.isInteger(qty) || qty < 1 || qty > 1_000_000 ? 'Quantity must be a whole number from 1 to 1,000,000.' : '';
  const priceError = price.trim() === '' || !Number.isFinite(priceNum) || priceNum <= 0 ? 'Price must be a positive number.' : '';
  const order = `${side} ${qtyError ? '?' : qty} x ${asset.name} @ ${priceError ? '?' : priceNum.toFixed(2)} USD`;
  const generating = progress !== null;

  useEffect(() => () => abortRef.current?.abort(), []);

  const onGenerate = async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setProgress({ phase: 'p', candidates: 0, rejectedByTrialDivision: 0, rejectedByMillerRabin: 0 });
    const digits = Math.round((bits / 2) * Math.LOG10E * Math.LN2);
    setScramble({ p: randomDigits(digits), q: randomDigits(digits) });
    try {
      const k = await generateKeysAsync(bits, pr => {
        setProgress(pr);
        // Scramble only the prime still being searched for: p settles once the search moves on to q.
        setScramble(sc => sc && { p: pr.phase === 'p' ? randomDigits(digits) : sc.p, q: randomDigits(digits) });
      }, ctrl.signal);
      setKeys(k);
      setSigned(null);
      setVerification(null);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) throw e;
    } finally {
      if (abortRef.current === ctrl) {
        setProgress(null);
        setScramble(null);
      }
    }
  };

  const onSign = () => {
    if (!keys || qtyError || priceError) return;
    const key = keys;
    const text = order;
    setSigning(true);
    // Let "Signing…" paint before the CPU-bound benchmark starts.
    setTimeout(async () => {
      const digest = await sha256BigInt(text);
      const h = await hashMessage(text, key.n);
      const bench = benchmarkSigning(h, key, BENCH_RUNS);
      setSigned({ order: text, digestHex: bigToHex(digest).padStart(64, '0'), h, sigPlain: signPlain(h, key), sigCrt: signCRT(h, key), bench, key });
      setReceived(text);
      setSigning(false);
    }, 30);
  };

  // Live verification of the received order (hashing is async; ignore stale results).
  useEffect(() => {
    if (!signed) return;
    let cancelled = false;
    const { key, sigPlain } = signed;
    void hashMessage(received, key.n).then(hRecv => {
      if (cancelled) return;
      const recovered = modPow(sigPlain, key.e, key.n);
      setVerification({ text: received, hRecv, recovered, valid: recovered === hRecv });
    });
    return () => { cancelled = true; };
  }, [received, signed]);

  const current = verification && verification.text === received ? verification : null;
  const diff = useMemo(() => (signed && current && !current.valid ? lcsDiff(signed.order, received) : null), [signed, current, received]);

  const step1: StepStatus = keys ? 'done' : 'current';
  const step2: StepStatus = !keys ? 'locked' : signed ? 'done' : 'current';
  const step3: StepStatus = signed ? 'current' : 'locked';

  return (
    <div className="algo-page stagger">
      <PageHeader label="Algorithms · Number theory" title="Secure Orders" unit="Unit IV" complexity="modPow O(log e)">
        A broker must be sure an order wasn't altered in transit. The sender signs a hash of the order with a private RSA key; anyone
        with the public key can check it. Change one character and the check fails. Keys are generated in your browser for demonstration only.
      </PageHeader>

      <Stepper steps={[
        { label: 'Generate keys', status: step1 },
        { label: 'Sign order', status: step2 },
        { label: 'Verify', status: step3 },
      ]} />

      {/* ── 1. Keys ── */}
      <FlowStep status={step1}>
        <section className="card" aria-label="Step 1: generate keys">
          <CardTitle title="Generate keys" icon="key" right={keys && <span className="badge badge-green">{keys.bits}-bit · {fmtMs(keys.generationMs)}</span>} />
          <div className="controls">
            <div className="field">
              <span className="form-label">Key size</span>
              <Segmented label="Key size" value={bits} onChange={setBits} options={KEY_SIZES.map(b => ({ value: b, label: `${b}-bit` }))} />
            </div>
            <div className="primary-action">
              <button type="button" className={`btn ${keys ? 'btn-ghost' : 'btn-primary'}`} onClick={() => void onGenerate()} disabled={generating}>
                <span className="material-symbols-outlined" aria-hidden="true">key</span>
                {generating ? 'Generating…' : keys ? `Generate new ${bits}-bit keys` : `Generate ${bits}-bit keys`}
              </button>
            </div>
          </div>
          {progress && scramble && (
            <div className="td-mono" aria-hidden="true" style={{ marginTop: 14, fontSize: 13, display: 'grid', gap: 6 }}>
              {([['p', scramble.p, progress.phase !== 'p'], ['q', scramble.q, false]] as const).map(([name, d, found]) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ color: 'var(--ink-2)', width: 18 }}>{name}</span>
                  <span className={found ? undefined : 'scramble'} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: found ? 'var(--success-text)' : undefined }}>
                    {d.slice(0, 18)}…{d.slice(-12)}
                  </span>
                  {found && <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--success-text)' }}>check_circle</span>}
                </div>
              ))}
            </div>
          )}
          {progress && (
            <p className="muted small" role="status" style={{ marginTop: 12 }}>
              Searching for prime <b>{progress.phase}</b>: {progress.candidates} random odd candidates tested ·{' '}
              {progress.rejectedByTrialDivision} failed trial division by primes &lt; 2000 · {progress.rejectedByMillerRabin} failed Miller-Rabin.
            </p>
          )}
          {keys && !generating && (
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="table-scroll">
                <table className="data-table compact" aria-label="Key pair">
                  <tbody>
                    {([
                      ['p', keys.p, 'random prime'],
                      ['q', keys.q, 'random prime'],
                      ['n = p·q', keys.n, 'public modulus'],
                      ['φ(n) = (p−1)(q−1)', keys.phi, 'Euler totient'],
                      ['e', keys.e, 'public exponent'],
                      ['d = e⁻¹ mod φ(n)', keys.d, 'private exponent'],
                    ] as [string, bigint, string][]).map(([k, v, note]) => (
                      <tr key={k}>
                        <th scope="row" className="td-mono" style={{ fontSize: 12, color: 'var(--on-surface)', textTransform: 'none' }}>{k}</th>
                        <td><LongNumber value={v} keep={12} /></td>
                        <td className="muted small rsp-hide-sm">{note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="muted small" style={{ marginTop: 8 }}>
                  {keys.primeStats.candidates} candidates tested: {keys.primeStats.rejectedByTrialDivision} rejected by trial division,{' '}
                  {keys.primeStats.rejectedByMillerRabin} by Miller-Rabin (40 rounds). dP, dQ and qInv for CRT signing are kept with the private key.
                </p>
              </div>
              <div>
                <p className="form-label" style={{ marginBottom: 6 }}>Extended Euclid <span style={{ textTransform: 'none', fontFamily: 'JetBrains Mono' }}>φ(n)·x + e·y = 1 → d</span></p>
                <div className="table-scroll" style={{ maxHeight: 260, overflowY: 'auto' }}>
                  <table className="data-table compact notation" aria-label="Extended Euclid steps">
                    <thead>
                      <tr><th scope="col">a</th><th scope="col">b</th><th scope="col">⌊a/b⌋</th><th scope="col">x</th><th scope="col">y</th></tr>
                    </thead>
                    <tbody>
                      {keys.euclidSteps.map((s, k) => (
                        <tr key={k}>
                          <td><LongNumber value={s.a} keep={6} /></td>
                          <td><LongNumber value={s.b} keep={6} /></td>
                          <td>{s.b === 0n ? <span className="muted">—</span> : <LongNumber value={s.q} keep={6} />}</td>
                          <td><LongNumber value={s.x} keep={6} /></td>
                          <td><LongNumber value={s.y} keep={6} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="muted small" style={{ marginTop: 8 }}>
                  (a, b) → (b, a mod b) down to b = 0, then x, y are back-substituted upwards: x = y′, y = x′ − ⌊a/b⌋·y′.
                  {' '}{keys.euclidSteps.length} rows: O(log e). d = y mod φ(n).
                </p>
              </div>
            </div>
          )}
        </section>
      </FlowStep>

      {/* ── 2. Sign ── */}
      <FlowStep status={step2}>
        <section className="card" aria-label="Step 2: sign the order">
          <CardTitle title="Sign the order" icon="draw" right={signed && (signed.sigPlain === signed.sigCrt
            ? <span className="badge badge-green">plain = CRT</span> : <span className="badge badge-red">plain ≠ CRT</span>)} />
          <fieldset disabled={!keys} style={{ border: 'none', minWidth: 0 }}>
            <legend className="sr-only">Order</legend>
            <div className="controls">
              <div className="field">
                <span className="form-label">Side</span>
                <Segmented label="Side" value={side} onChange={setSide} options={[{ value: 'BUY', label: 'BUY' }, { value: 'SELL', label: 'SELL' }]} />
              </div>
              <div className="field" style={{ width: 120 }}>
                <label className="form-label" htmlFor="so-qty">Quantity</label>
                <input id="so-qty" type="number" min={1} step={1} className="form-input" value={qtyText} aria-invalid={qtyError !== ''}
                  onChange={e => setQtyText(e.target.value)} />
              </div>
              <div className="field grow">
                <label className="form-label" htmlFor="so-asset">Asset</label>
                <select id="so-asset" className="form-input" value={asset.name} onChange={e => { setAssetName(e.target.value); setPriceText(null); }}>
                  {assets.map(a => <option key={a.name} value={a.name}>{a.name}</option>)}
                </select>
              </div>
              <div className="field" style={{ width: 130 }}>
                <label className="form-label" htmlFor="so-price">Price (USD)</label>
                <input id="so-price" type="number" min={0} step={0.01} className="form-input" value={price} aria-invalid={priceError !== ''}
                  onChange={e => setPriceText(e.target.value)} />
              </div>
              <div className="primary-action">
                <button type="button" className="btn btn-primary" onClick={onSign} disabled={!keys || signing || qtyError !== '' || priceError !== ''}>
                  <span className="material-symbols-outlined" aria-hidden="true">draw</span>
                  {signing ? `Signing and timing ×${BENCH_RUNS}…` : 'Sign order'}
                </button>
              </div>
            </div>
          </fieldset>
          {qtyError && <p className="form-error">{qtyError}</p>}
          {priceError && <p className="form-error">{priceError}</p>}
          <p className="muted small" style={{ marginTop: 10 }}>
            {keys ? <>Order text: <span className="td-mono" style={{ color: 'var(--on-surface)' }}>{order}</span></> : 'Generate keys first.'}
          </p>

          {signed && (
            <div className="grid-2" style={{ marginTop: 16 }}>
              <div className="table-scroll">
                <table className="data-table compact" aria-label="Hash and signature">
                  <tbody>
                    <tr><th scope="row" className="td-mono" style={{ fontSize: 12, textTransform: 'none' }}>SHA-256</th><td><LongNumber value={signed.digestHex} keep={14} /></td></tr>
                    <tr><th scope="row" className="td-mono" style={{ fontSize: 12, textTransform: 'none' }}>h = hash mod n</th><td><LongNumber value={signed.h} keep={14} /></td></tr>
                    <tr><th scope="row" className="td-mono" style={{ fontSize: 12, textTransform: 'none' }}>s = h^d mod n</th><td><LongNumber value={signed.sigPlain} keep={14} color="var(--state-active)" /></td></tr>
                  </tbody>
                </table>
                <p className="muted small" style={{ marginTop: 8 }}>
                  CRT: m1 = h^dP mod p, m2 = h^dQ mod q, s = m2 + q·(qInv·(m1 − m2) mod p). Both methods give the same s.
                </p>
              </div>
              <TimingBars bench={signed.bench} bits={signed.key.bits} />
            </div>
          )}
        </section>
      </FlowStep>

      {/* ── 3. Verify ── */}
      <FlowStep status={step3}>
        <section className="card" aria-label="Step 3: verify the received order">
          <CardTitle title="Verify the received order" icon="verified_user" />
          {!signed ? (
            <p className="muted">Sign an order first. Then edit the received copy here and watch the verdict change as you type.</p>
          ) : (
            <>
              <label className="form-label" htmlFor="so-received">Received order (edit it to simulate tampering)</label>
              <textarea id="so-received" className="form-input" rows={2} maxLength={MAX_ORDER} value={received}
                onChange={e => setReceived(e.target.value)} style={{ resize: 'vertical', fontSize: 13 }} />
              <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setReceived(signed.order)}>Reset to the signed order</button>
                <button type="button" className="btn btn-ghost" style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={() => setReceived(signed.order.replace(/\d/, d => String((Number(d) + 1) % 10)))}>Change one digit</button>
              </div>

              <div style={{ marginTop: 14 }} aria-live="polite">
                {current ? (
                  /* Re-keyed on each flip: VALID draws its check once, TAMPERED shakes once. */
                  <div key={current.valid ? 'valid' : 'tampered'} className={`verdict ${current.valid ? 'valid' : 'tampered shake'}`}>
                    <VerdictIcon valid={current.valid} />
                    <div style={{ minWidth: 0 }}>
                      <strong>{current.valid ? 'VALID' : 'TAMPERED'}</strong>
                      <div className="muted small">
                        {current.valid ? 's^e mod n equals the hash of the received order.' : 's^e mod n does not equal the hash of the received order.'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="muted small">Verifying…</p>
                )}
              </div>

              {diff && diff.changed > Math.max(8, 0.4 * Math.max(received.length, 1)) && (
                <p className="muted small" style={{ marginTop: 12 }}>
                  Most of the order differs from the signed one ({diff.changed} of {Array.from(received).length} characters are new), so a
                  character-by-character diff would not be readable.
                </p>
              )}
              {diff && diff.changed <= Math.max(8, 0.4 * Math.max(received.length, 1)) && (
                <div style={{ marginTop: 12 }}>
                  <p className="form-label" style={{ marginBottom: 6 }}>What changed ({diff.changed} {diff.changed === 1 ? 'character' : 'characters'}, LCS diff)</p>
                  <p className="td-mono" style={{ fontSize: 13, lineHeight: 1.9, padding: '8px 12px', background: 'var(--surface-low)', borderRadius: 8, border: '1px solid var(--outline-variant)', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                    {diff.parts.map((p, k) => (
                      <span key={k} className={p.kind === 'added' ? 'diff-added' : p.kind === 'removed' ? 'diff-removed' : undefined}
                        title={p.kind === 'added' ? 'not in the signed order' : p.kind === 'removed' ? 'missing from the received order' : undefined}>
                        {p.text}
                      </span>
                    ))}
                  </p>
                  <p className="muted small" style={{ marginTop: 6 }}>
                    Highlighted: characters that are not in the signed order. Struck through: characters that were removed. Found with a
                    longest-common-subsequence DP (Unit II, O(n·m)).
                  </p>
                </div>
              )}

              {current && (
                <div className="table-scroll" style={{ marginTop: 12 }}>
                  <table className="data-table compact" aria-label="Verification values">
                    <tbody>
                      <tr><th scope="row" className="td-mono" style={{ fontSize: 12, textTransform: 'none' }}>s^e mod n</th><td><LongNumber value={current.recovered} keep={14} /></td></tr>
                      <tr><th scope="row" className="td-mono" style={{ fontSize: 12, textTransform: 'none' }}>h(received)</th><td><LongNumber value={current.hRecv} keep={14} color={current.valid ? undefined : 'var(--state-danger)'} /></td></tr>
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </FlowStep>
    </div>
  );
}

function TimingBars({ bench, bits }: { bench: SignBenchmark; bits: number }) {
  const plain = bench.plainMs / bench.runs;
  const crt = bench.crtMs / bench.runs;
  const max = Math.max(plain, crt, 1e-9);
  return (
    <div>
      <p className="form-label" style={{ marginBottom: 10 }}>Time per signature, average of {bench.runs} runs</p>
      {[
        { label: 'Plain  h^d mod n', ms: plain, ops: bench.plainOps, mod: `${bits}-bit n` },
        { label: 'CRT  two half-size powers', ms: crt, ops: bench.crtOps, mod: `${bits / 2}-bit p, q` },
      ].map((r, k) => (
        <div key={r.label} style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13, marginBottom: 4 }}>
            <span className="td-mono" style={{ fontSize: 12 }}>{r.label}</span>
            <span className="td-mono" style={{ fontSize: 12 }}>{fmtMs(r.ms)}</span>
          </div>
          <div className="bar-track"><div className={`bar-fill ${k === 1 ? 'success' : ''}`} style={{ width: `${(r.ms / max) * 100}%` }} /></div>
          <div className="muted small" style={{ marginTop: 2 }}>{r.ops.squarings} squarings + {r.ops.multiplications} multiplications mod {r.mod}</div>
        </div>
      ))}
      <StatRow items={[
        {
          label: 'CRT speed-up', value: `${bench.speedup.toFixed(2)}×`, color: 'var(--state-success-text)',
          sub: bits < 1024 ? 'theory ≈ 4×; at small key sizes per-call overhead hides part of the gain' : 'theory ≈ 4× (half-size numbers, a quarter of the work)',
        },
      ]} />
    </div>
  );
}
