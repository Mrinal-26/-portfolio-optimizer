import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Asset } from '../../engine/types';
import { sectorColor } from '../../lib/sectors';

interface Row { asset: Asset; leaving: boolean }

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The knapsack's chosen assets. When the optimal set changes (budget / risk sliders):
 * joining assets slide + fade in, leaving ones fade out (150 ms), and the survivors glide to
 * their new place (FLIP, 220 ms) — so you can watch the DP's decision change.
 */
export function AllocatedList({ assets }: { assets: Asset[] }) {
  const [rows, setRows] = useState<Row[]>(() => assets.map(asset => ({ asset, leaving: false })));
  const [prevAssets, setPrevAssets] = useState(assets);

  // Derive the next rows during render when the input changes (no extra effect pass).
  if (prevAssets !== assets) {
    setPrevAssets(assets);
    const names = new Set(assets.map(a => a.name));
    const next: Row[] = assets.map(asset => ({ asset, leaving: false }));
    rows.forEach((row, idx) => {
      if (!names.has(row.asset.name) && !row.leaving) next.splice(Math.min(idx, next.length), 0, { asset: row.asset, leaving: true });
    });
    setRows(next);
  }

  // Drop leaving rows once their exit has played.
  useEffect(() => {
    if (!rows.some(r => r.leaving)) return;
    const t = window.setTimeout(() => setRows(rs => rs.filter(r => !r.leaving)), reduceMotion() ? 0 : 160);
    return () => window.clearTimeout(t);
  }, [rows]);

  // FLIP: animate each surviving row from its previous position to its new one.
  const els = useRef(new Map<string, HTMLDivElement>());
  const lastTop = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const animate = !reduceMotion();
    els.current.forEach((el, name) => {
      const top = el.offsetTop;
      const before = lastTop.current.get(name);
      if (animate && before !== undefined && before !== top && !el.classList.contains('leaving')) {
        el.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }],
          { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
      }
      lastTop.current.set(name, top);
    });
  }, [rows]);

  if (rows.length === 0) {
    return (
      <p style={{ fontSize: 12, color: 'var(--ink-2)' }}>
        No combination fits these constraints. Raise the budget or risk limit, or lower the liquidity floor.
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-live="polite">
      {rows.map(({ asset, leaving }) => (
        <div
          key={asset.name}
          ref={el => { if (el) els.current.set(asset.name, el); else els.current.delete(asset.name); }}
          className={`alloc-item ${leaving ? 'leaving' : ''}`}
          aria-hidden={leaving || undefined}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
            padding: '10px 12px', background: 'var(--card-bg)', borderRadius: 12, boxShadow: 'var(--shadow-card)', border: 'var(--card-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <span className="sector-dot" style={{ background: sectorColor(asset.sector) }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{asset.name}</div>
              <div style={{ fontSize: 11, color: 'var(--ink-2)' }}>{asset.sector} · risk {asset.risk}</div>
            </div>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div className="num" style={{ fontSize: 14, color: 'var(--ink)' }}>${asset.cost.toFixed(1)}M</div>
            <div className="num" style={{ fontSize: 11, color: 'var(--success-text)', fontWeight: 700 }}>
              +${(asset.expectedReturn * asset.cost).toFixed(2)}M
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
