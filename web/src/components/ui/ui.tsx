import { useState } from 'react';
import { applyTheme, getStoredTheme } from '../../lib/theme';
import type { Theme } from '../../lib/theme';
import { useCountUp } from './useCountUp';

/**
 * Brand mark: a three-currency loop (triangle) with an upward chevron for profit, as one stroke.
 * With `draw`, the stroke draws itself once (stroke-dashoffset, pathLength = 1).
 */
export function LogoMark({ draw = false }: { draw?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path className={draw ? 'draw' : undefined} pathLength={1}
        d="M16 5 L27 24 L5 24 Z M11.5 19 L16 14.5 L20.5 19" />
    </svg>
  );
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => getStoredTheme());
  const dark = theme === 'dark';
  const toggle = () => {
    const next: Theme = dark ? 'light' : 'dark';
    applyTheme(next, true);
    setTheme(next);
  };
  return (
    <button type="button" className="topbar-icon-btn theme-toggle" data-dark={dark} onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}>
      <span className="material-symbols-outlined">{dark ? 'dark_mode' : 'light_mode'}</span>
    </button>
  );
}

/** A number that counts from its previous value to the new one (tabular figures, no width jump). */
export function CountUp({ value, format, duration = 600, from }: {
  value: number;
  format: (v: number) => string;
  duration?: number;
  from?: number;
}) {
  const shown = useCountUp(value, duration, from);
  return <span className="num" aria-label={format(value)}><span aria-hidden="true">{format(shown)}</span></span>;
}
