import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Animate a number from its currently displayed value to `target` when `target` changes
 * (ease-out, ≤ duration ms). Starting from the on-screen value keeps it interruptible:
 * a new target mid-animation continues from wherever the number is, without a jump.
 * `from` sets the starting value for the first run (e.g. 10,000 for the arbitrage counter).
 */
export function useCountUp(target: number, duration = 600, from?: number): number {
  const [shown, setShown] = useState(from ?? target);
  const shownRef = useRef(from ?? target);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    const start = shownRef.current;
    if (start === target) return;
    if (prefersReducedMotion()) {
      shownRef.current = target;
      const id = requestAnimationFrame(() => setShown(target));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = start + (target - start) * eased;
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return shown;
}
