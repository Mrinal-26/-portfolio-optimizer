export function formatScore(value: number, decimals = 3): string {
  if (!Number.isFinite(value)) return '0';

  const fixed = value.toFixed(decimals);
  return fixed.replace(/\.?0+$/, '');
}
