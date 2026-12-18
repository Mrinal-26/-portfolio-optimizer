/**
 * Character diff via Longest Common Subsequence (Unit II, dynamic programming).
 * Used by Secure Orders to show exactly which characters of a received order were tampered with.
 *
 *   L[i][j] = length of the LCS of a[i..] and b[j..]
 *   L[i][j] = L[i+1][j+1] + 1              if a[i] = b[j]
 *           = max(L[i+1][j], L[i][j+1])    otherwise
 *
 * Complexity: O(n · m) time and space (orders are short, so this is instant).
 */

export interface DiffPart {
  text: string;
  /** same: in both; added: only in b (inserted/changed); removed: only in a (deleted/replaced). */
  kind: 'same' | 'added' | 'removed';
}

export interface DiffResult {
  parts: DiffPart[];
  lcsLength: number;
  /** Number of characters of b that are not part of the LCS. */
  changed: number;
  cells: number;
}

export function lcsDiff(aText: string, bText: string): DiffResult {
  // Compare code points, not UTF-16 units, so an emoji is never split into broken halves.
  const a = Array.from(aText);
  const b = Array.from(bText);
  const n = a.length;
  const m = b.length;
  const W = m + 1;
  const L = new Uint16Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i * W + j] = a[i] === b[j]
        ? L[(i + 1) * W + j + 1] + 1
        : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
    }
  }

  const parts: DiffPart[] = [];
  const push = (text: string, kind: DiffPart['kind']) => {
    const last = parts[parts.length - 1];
    if (last && last.kind === kind) last.text += text;
    else parts.push({ text, kind });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push(b[j], 'same');
      i++;
      j++;
    } else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) {
      push(a[i], 'removed');
      i++;
    } else {
      push(b[j], 'added');
      j++;
    }
  }
  if (i < n) push(a.slice(i).join(''), 'removed');
  if (j < m) push(b.slice(j).join(''), 'added');

  const lcsLength = L[0];
  return { parts, lcsLength, changed: m - lcsLength, cells: n * m };
}
