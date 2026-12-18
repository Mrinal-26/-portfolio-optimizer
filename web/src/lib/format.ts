/** Formatting helpers shared by the algorithm pages. */

export function fmtRate(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  return x >= 1000 ? x.toFixed(2) : x.toPrecision(6);
}

export function fmtInt(x: number): string {
  return Math.round(x).toLocaleString('en-US');
}

export function fmtPct(x: number, digits = 2): string {
  return `${x >= 0 ? '+' : ''}${(x * 100).toFixed(digits)}%`;
}

export function fmtMs(ms: number): string {
  if (ms < 1) return `${(ms * 1000).toFixed(1)} µs`;
  return `${ms.toFixed(2)} ms`;
}

/** Shorten a long number string: first `keep` digits … last `keep` digits. */
export function truncateMiddle(s: string, keep = 10): string {
  return s.length <= keep * 2 + 3 ? s : `${s.slice(0, keep)}…${s.slice(-keep)}`;
}

export function bigToHex(x: bigint): string {
  return x.toString(16);
}

/** Pretty asset ticker from "Apple Inc. (AAPL)" -> "AAPL". */
export function ticker(name: string): string {
  return name.match(/\(([^)]+)\)/)?.[1] ?? name;
}
