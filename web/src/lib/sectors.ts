/**
 * One colour per sector, everywhere it appears (dataviz-validated categorical set; see
 * design-review/04-dataviz.md). Colour follows the sector, never its rank.
 */
export const SECTOR_COLOR: Record<string, string> = {
  Technology: 'var(--sector-tech)',
  Banking: 'var(--sector-banking)',
  Energy: 'var(--sector-energy)',
  Healthcare: 'var(--sector-health)',
};

export const sectorColor = (sector: string): string => SECTOR_COLOR[sector] ?? 'var(--ink-3)';
