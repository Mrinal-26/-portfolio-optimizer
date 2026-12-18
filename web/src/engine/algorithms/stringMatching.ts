/**
 * String matching on encoded price strings (Unit IV). Text T (length n), pattern P (length m)
 * over the alphabet {U, D, F} (Up / Down / Flat day).
 *
 *   Algorithm          Preprocessing        Matching (worst case)
 *   Naive              —                    O((n - m + 1) · m)
 *   KMP                O(m)  prefix table   O(n)
 *   Rabin-Karp         O(m)  pattern hash   O((n - m + 1) · m) worst, O(n + m) expected
 *   Finite automaton   O(m · |Σ|)           O(n)  (exactly one transition per character)
 *
 * Every function returns 0-based match positions and the number of character comparisons
 * performed while scanning the text (preprocessing comparisons are reported separately).
 */

export const DEFAULT_ALPHABET = ['U', 'D', 'F'];

export interface MatchResult {
  positions: number[];
  /** Character comparisons made while scanning T. */
  comparisons: number;
  /** Character comparisons made while preprocessing P. */
  preprocessComparisons: number;
}

export interface KmpResult extends MatchResult {
  /** π[q] = length of the longest proper prefix of P[0..q] that is also a suffix of it. */
  prefixTable: number[];
}

export interface RabinKarpResult extends MatchResult {
  modulus: number;
  radix: number;
  patternHash: number;
  /** Windows whose hash equalled the pattern hash. */
  hashHits: number;
  /** Hash hits that turned out NOT to be matches after character-by-character verification. */
  spuriousHits: number;
}

export interface AutomatonResult extends MatchResult {
  alphabet: string[];
  /** delta[q][a] = next state from state q on alphabet[a]; states 0..m. */
  transitions: number[][];
  /** Number of transitions taken (= n). */
  transitionsTaken: number;
}

// ── Naive ────────────────────────────────────────────────────

export function naiveMatch(T: string, P: string): MatchResult {
  const n = T.length;
  const m = P.length;
  const positions: number[] = [];
  let comparisons = 0;
  if (m === 0 || m > n) return { positions, comparisons, preprocessComparisons: 0 };
  for (let s = 0; s <= n - m; s++) {
    let j = 0;
    while (j < m) {
      comparisons++;
      if (T[s + j] !== P[j]) break;
      j++;
    }
    if (j === m) positions.push(s);
  }
  return { positions, comparisons, preprocessComparisons: 0 };
}

// ── Knuth–Morris–Pratt ───────────────────────────────────────

export function computePrefixFunction(P: string): { pi: number[]; comparisons: number } {
  const m = P.length;
  const pi = new Array<number>(m).fill(0);
  let k = 0;
  let comparisons = 0;
  for (let q = 1; q < m; q++) {
    while (k > 0) {
      comparisons++;
      if (P[k] === P[q]) break;
      k = pi[k - 1];
    }
    if (k === 0) {
      comparisons++;
      if (P[k] === P[q]) k++;
    } else {
      k++; // the comparison inside the while loop succeeded
    }
    pi[q] = k;
  }
  return { pi, comparisons };
}

/**
 * One KMP event, for the step player. i = text index, j = characters of P matched before the event.
 *  - compare:  T[i] vs P[j]; `equal` says whether they matched (j advances on a match)
 *  - fallback: mismatch with j > 0, so j drops to π[j-1] without moving i
 *  - found:    a full match ending at i; j drops to π[m-1] to keep overlapping matches
 */
export interface KmpStep {
  kind: 'compare' | 'fallback' | 'found';
  i: number;
  j: number;
  equal?: boolean;
  /** j after the event */
  next: number;
}

export function kmpMatch(T: string, P: string, options: { recordSteps?: boolean } = {}): KmpResult & { steps: KmpStep[] } {
  const n = T.length;
  const m = P.length;
  const positions: number[] = [];
  const steps: KmpStep[] = [];
  const rec = options.recordSteps === true;
  if (m === 0) return { positions, comparisons: 0, preprocessComparisons: 0, prefixTable: [], steps };
  const { pi, comparisons: pre } = computePrefixFunction(P);
  if (m > n) return { positions, comparisons: 0, preprocessComparisons: pre, prefixTable: pi, steps };

  let q = 0; // number of characters matched
  let comparisons = 0;
  for (let i = 0; i < n; i++) {
    // Fall back along the prefix table until T[i] can extend the match (or q = 0).
    for (;;) {
      comparisons++;
      const equal = P[q] === T[i];
      if (rec) steps.push({ kind: 'compare', i, j: q, equal, next: equal ? q + 1 : q });
      if (equal) {
        q++;
        break;
      }
      if (q === 0) break;
      const back = pi[q - 1];
      if (rec) steps.push({ kind: 'fallback', i, j: q, next: back });
      q = back;
    }
    if (q === m) {
      positions.push(i - m + 1);
      const back = pi[q - 1];
      if (rec) steps.push({ kind: 'found', i, j: q, next: back });
      q = back;
    }
  }
  return { positions, comparisons, preprocessComparisons: pre, prefixTable: pi, steps };
}

// ── Rabin–Karp ───────────────────────────────────────────────

function charValue(c: string, alphabet: string[]): number {
  const idx = alphabet.indexOf(c);
  return idx >= 0 ? idx : c.charCodeAt(0);
}

/**
 * Rolling hash h(window) = Σ value(c_i) · d^(m-1-i)  (mod q).
 * Small primes (e.g. 13) make collisions — spurious hits — visible; large primes almost remove them.
 */
export function rabinKarpMatch(T: string, P: string, q = 13, alphabet: string[] = DEFAULT_ALPHABET): RabinKarpResult {
  const n = T.length;
  const m = P.length;
  const d = Math.max(alphabet.length, 2);
  const positions: number[] = [];
  const base = { modulus: q, radix: d, patternHash: 0, hashHits: 0, spuriousHits: 0 };
  if (m === 0 || m > n) return { positions, comparisons: 0, preprocessComparisons: 0, ...base };

  // h = d^(m-1) mod q
  let h = 1;
  for (let i = 0; i < m - 1; i++) h = (h * d) % q;

  let p = 0;
  let t = 0;
  for (let i = 0; i < m; i++) {
    p = (d * p + charValue(P[i], alphabet)) % q;
    t = (d * t + charValue(T[i], alphabet)) % q;
  }

  let comparisons = 0;
  let hashHits = 0;
  let spuriousHits = 0;
  for (let s = 0; s <= n - m; s++) {
    if (p === t) {
      hashHits++;
      let j = 0;
      while (j < m) {
        comparisons++;
        if (T[s + j] !== P[j]) break;
        j++;
      }
      if (j === m) positions.push(s);
      else spuriousHits++;
    }
    if (s < n - m) {
      // Roll: drop T[s], add T[s+m]. Add q before % to keep the value non-negative.
      t = (d * (t - ((charValue(T[s], alphabet) * h) % q) + q) + charValue(T[s + m], alphabet)) % q;
    }
  }
  return { positions, comparisons, preprocessComparisons: 0, ...base, patternHash: p, hashHits, spuriousHits };
}

// ── Finite automaton ─────────────────────────────────────────

/**
 * Build δ over the alphabet in O(m·|Σ|) using the prefix function:
 *   δ(q, a) = q + 1                 if q < m and P[q] = a
 *   δ(q, a) = δ(π[q-1], a)          otherwise (q > 0)
 *   δ(0, a) = 0                     otherwise
 */
export function buildTransitionTable(P: string, alphabet: string[] = DEFAULT_ALPHABET): { delta: number[][]; comparisons: number } {
  const m = P.length;
  const { pi, comparisons: piComparisons } = computePrefixFunction(P);
  let comparisons = piComparisons;
  const delta: number[][] = [];
  for (let q = 0; q <= m; q++) {
    const row: number[] = [];
    for (let a = 0; a < alphabet.length; a++) {
      if (q < m) {
        comparisons++;
        if (P[q] === alphabet[a]) {
          row.push(q + 1);
          continue;
        }
      }
      row.push(q === 0 ? 0 : delta[pi[q - 1]][a]);
    }
    delta.push(row);
  }
  return { delta, comparisons };
}

export function automatonMatch(T: string, P: string, alphabet: string[] = DEFAULT_ALPHABET): AutomatonResult {
  const n = T.length;
  const m = P.length;
  const positions: number[] = [];
  if (m === 0) return { positions, comparisons: 0, preprocessComparisons: 0, alphabet, transitions: [], transitionsTaken: 0 };
  const { delta, comparisons: pre } = buildTransitionTable(P, alphabet);
  const index = new Map(alphabet.map((c, i) => [c, i] as const));
  let state = 0;
  let taken = 0;
  for (let i = 0; i < n; i++) {
    const a = index.get(T[i]);
    taken++;
    // A character outside the alphabet cannot be part of any match: reset.
    state = a === undefined ? 0 : delta[state][a];
    if (state === m) positions.push(i - m + 1);
  }
  // The automaton never compares characters while scanning: it does one table lookup per character.
  return { positions, comparisons: taken, preprocessComparisons: pre, alphabet, transitions: delta, transitionsTaken: taken };
}
