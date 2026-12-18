export type Theme = 'light' | 'dark';

const KEY = 'theme';

export function getStoredTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // storage unavailable (private mode): the theme still applies for this session
  }
}

/**
 * Apply a theme to <html data-theme>. With `crossFade`, the switch fades for ~250 ms so there is no
 * hard brightness jump. Where the View Transitions API exists, the browser cross-fades two snapshots
 * of the page (one compositor animation). Otherwise colours transition per element, only while the
 * `.theme-switching` class is on, so normal interaction stays instant.
 */
export function applyTheme(theme: Theme, crossFade = false): void {
  const root = document.documentElement;
  if (!crossFade || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setTheme(theme);
    return;
  }
  if (typeof document.startViewTransition === 'function') {
    root.classList.add('theme-vt');
    const vt = document.startViewTransition(() => setTheme(theme));
    vt.finished.finally(() => root.classList.remove('theme-vt'));
    return;
  }
  root.classList.add('theme-switching');
  window.setTimeout(() => root.classList.remove('theme-switching'), 320);
  setTheme(theme);
}
