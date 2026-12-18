/**
 * RSA digital signatures for trade orders (Unit IV — number-theoretic algorithms), using BigInt.
 *
 *   modPow          square-and-multiply           O(log e) multiplications
 *   extendedGcd     Euclid with back-substitution O(log min(a, b)) steps
 *   millerRabin     k rounds                      O(k · log³ n) bit operations
 *   sign (plain)    s = h^d mod n
 *   sign (CRT)      m1 = h^dP mod p, m2 = h^dQ mod q, s = m2 + q·(qInv·(m1 - m2) mod p)
 *                   — two half-size exponentiations, ≈ 3–4× faster than plain.
 *   verify          s^e mod n == h,  e = 65537
 */

export interface ModPowCount {
  squarings: number;
  multiplications: number;
}

export function modPow(base: bigint, exp: bigint, mod: bigint, count?: ModPowCount): bigint {
  if (mod === 1n) return 0n;
  let result = 1n;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) {
      result = (result * b) % mod;
      if (count) count.multiplications++;
    }
    e >>= 1n;
    if (e > 0n) {
      b = (b * b) % mod;
      if (count) count.squarings++;
    }
  }
  return result;
}

export interface EuclidStep {
  a: bigint;
  b: bigint;
  /** ⌊a / b⌋ (0 on the base case row where b = 0). */
  q: bigint;
  d: bigint;
  x: bigint;
  y: bigint;
}

/**
 * CLRS EXTENDED-EUCLID(a, b): returns (d, x, y) with d = gcd(a, b) = a·x + b·y.
 * `steps` is in call order (top row = the original call), each row showing the (d, x, y)
 * it returned after back-substitution.
 */
export function extendedGcd(a: bigint, b: bigint): { d: bigint; x: bigint; y: bigint; steps: EuclidStep[] } {
  const frames: { a: bigint; b: bigint }[] = [];
  let aa = a;
  let bb = b;
  while (bb !== 0n) {
    frames.push({ a: aa, b: bb });
    const r = aa % bb;
    aa = bb;
    bb = r;
  }
  // Base case: EXTENDED-EUCLID(a, 0) = (a, 1, 0)
  let d = aa;
  let x = 1n;
  let y = 0n;
  const steps: EuclidStep[] = [{ a: aa, b: 0n, q: 0n, d, x, y }];
  for (let i = frames.length - 1; i >= 0; i--) {
    const { a: fa, b: fb } = frames[i];
    const q = fa / fb;
    const nx = y;
    const ny = x - q * y;
    x = nx;
    y = ny;
    steps.push({ a: fa, b: fb, q, d, x, y });
  }
  steps.reverse();
  d = steps[0].d;
  return { d, x: steps[0].x, y: steps[0].y, steps };
}

export function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a < 0n ? -a : a;
}

export function modInverse(a: bigint, m: bigint): bigint {
  const { d, x } = extendedGcd(((a % m) + m) % m, m);
  if (d !== 1n) throw new Error('modInverse: arguments are not coprime');
  return ((x % m) + m) % m;
}

// ── random numbers & primes ──────────────────────────────────

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  // getRandomValues is limited to 65 536 bytes per call; our requests are far smaller.
  crypto.getRandomValues(out);
  return out;
}

export function bitLength(n: bigint): number {
  return n === 0n ? 0 : n.toString(2).length;
}

/** Uniform random BigInt with exactly `bits` bits. */
export function randomBits(bits: number): bigint {
  const bytes = randomBytes(Math.ceil(bits / 8));
  let x = 0n;
  for (const b of bytes) x = (x << 8n) | BigInt(b);
  const excess = bytes.length * 8 - bits;
  return x >> BigInt(excess);
}

/** Uniform random BigInt in [lo, hi]. */
function randomBetween(lo: bigint, hi: bigint): bigint {
  const range = hi - lo + 1n;
  const bits = bitLength(range);
  for (;;) {
    const r = randomBits(bits);
    if (r < range) return lo + r;
  }
}

/** Primes below 2000, from a sieve of Eratosthenes — used for cheap trial division. */
export const SMALL_PRIMES: number[] = (() => {
  const LIMIT = 2000;
  const sieve = new Uint8Array(LIMIT + 1);
  const primes: number[] = [];
  for (let i = 2; i <= LIMIT; i++) {
    if (sieve[i]) continue;
    primes.push(i);
    for (let j = i * i; j <= LIMIT; j += i) sieve[j] = 1;
  }
  return primes;
})();

/**
 * Miller–Rabin probabilistic primality test (CLRS MILLER-RABIN / WITNESS).
 * Error probability <= 4^-rounds for a composite n.
 */
export function millerRabin(n: bigint, rounds = 40): boolean {
  if (n < 2n) return false;
  for (const p of [2n, 3n, 5n, 7n]) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  // n - 1 = 2^t · u with u odd
  let u = n - 1n;
  let t = 0;
  while ((u & 1n) === 0n) {
    u >>= 1n;
    t++;
  }
  for (let i = 0; i < rounds; i++) {
    const a = randomBetween(2n, n - 2n);
    let x = modPow(a, u, n);
    if (x === 1n || x === n - 1n) continue;
    let witness = true;
    for (let j = 1; j < t; j++) {
      x = (x * x) % n;
      if (x === n - 1n) {
        witness = false;
        break;
      }
    }
    if (witness) return false; // a proves n composite
  }
  return true;
}

export interface PrimeSearchStats {
  candidates: number;
  rejectedByTrialDivision: number;
  rejectedByMillerRabin: number;
}

/**
 * Test ONE random `bits`-bit candidate: odd, top two bits set (so p·q has exactly 2·bits bits),
 * trial division by the small primes first (cheap), then Miller-Rabin (expensive).
 */
function tryPrimeCandidate(bits: number, stats?: PrimeSearchStats): bigint | null {
  let c = randomBits(bits);
  c |= 1n; // odd
  c |= 1n << BigInt(bits - 1); // exact bit length
  c |= 1n << BigInt(bits - 2); // top two bits set
  if (stats) stats.candidates++;

  for (const p of SMALL_PRIMES) {
    const bp = BigInt(p);
    if (c === bp) break;
    if (c % bp === 0n) {
      if (stats) stats.rejectedByTrialDivision++;
      return null;
    }
  }
  if (millerRabin(c, 40)) return c;
  if (stats) stats.rejectedByMillerRabin++;
  return null;
}

/** Random `bits`-bit prime (blocking). */
export function randomPrime(bits: number, stats?: PrimeSearchStats): bigint {
  for (;;) {
    const p = tryPrimeCandidate(bits, stats);
    if (p !== null) return p;
  }
}

// ── keys, hashing, signing ───────────────────────────────────

export const PUBLIC_EXPONENT = 65537n;
export type KeySize = 256 | 512 | 1024;

export interface RsaKeyPair {
  bits: KeySize;
  p: bigint;
  q: bigint;
  n: bigint;
  phi: bigint;
  e: bigint;
  d: bigint;
  dP: bigint;
  dQ: bigint;
  qInv: bigint;
  /** Extended-Euclid steps used to compute d = e^-1 mod φ(n). */
  euclidSteps: EuclidStep[];
  primeStats: PrimeSearchStats;
  generationMs: number;
}

/** Assemble the key pair from two primes, or null if gcd(e, φ) ≠ 1 (then new primes are drawn). */
function buildKeyPair(bits: KeySize, p: bigint, q: bigint, primeStats: PrimeSearchStats, t0: number): RsaKeyPair | null {
  const e = PUBLIC_EXPONENT;
  if (p === q) return null;
  const phi = (p - 1n) * (q - 1n);
  if (gcd(e, phi) !== 1n) return null;
  const eg = extendedGcd(phi, e); // phi·x + e·y = 1  =>  d = y mod phi
  const d = ((eg.y % phi) + phi) % phi;
  return {
    bits,
    p,
    q,
    n: p * q,
    phi,
    e,
    d,
    dP: d % (p - 1n),
    dQ: d % (q - 1n),
    qInv: modInverse(q, p),
    euclidSteps: eg.steps,
    primeStats,
    generationMs: performance.now() - t0,
  };
}

/** Blocking key generation (used by the tests and the analysis code). */
export function generateKeys(bits: KeySize): RsaKeyPair {
  const t0 = performance.now();
  const primeStats: PrimeSearchStats = { candidates: 0, rejectedByTrialDivision: 0, rejectedByMillerRabin: 0 };
  for (;;) {
    const key = buildKeyPair(bits, randomPrime(bits / 2, primeStats), randomPrime(bits / 2, primeStats), primeStats, t0);
    if (key) return key;
  }
}

export interface KeygenProgress extends PrimeSearchStats {
  /** Which prime is being searched for. */
  phase: 'p' | 'q';
}

/**
 * Non-blocking key generation: identical algorithm, but it yields to the browser every ~12 ms so
 * the page stays responsive, and reports progress after every candidate batch.
 */
export async function generateKeysAsync(bits: KeySize, onProgress?: (p: KeygenProgress) => void, signal?: AbortSignal): Promise<RsaKeyPair> {
  const t0 = performance.now();
  const primeStats: PrimeSearchStats = { candidates: 0, rejectedByTrialDivision: 0, rejectedByMillerRabin: 0 };
  let lastYield = performance.now();
  const findPrime = async (phase: 'p' | 'q'): Promise<bigint> => {
    for (;;) {
      if (signal?.aborted) throw new DOMException('Key generation cancelled', 'AbortError');
      const p = tryPrimeCandidate(bits / 2, primeStats);
      if (p !== null) return p;
      if (performance.now() - lastYield > 12) {
        onProgress?.({ phase, ...primeStats });
        await new Promise(resolve => setTimeout(resolve, 0));
        lastYield = performance.now();
      }
    }
  };
  for (;;) {
    const p = await findPrime('p');
    onProgress?.({ phase: 'q', ...primeStats });
    const q = await findPrime('q');
    const key = buildKeyPair(bits, p, q, primeStats, t0);
    if (key) return key;
  }
}

/** SHA-256 of the text (Web Crypto), as a BigInt. */
export async function sha256BigInt(text: string): Promise<bigint> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  let x = 0n;
  for (const b of new Uint8Array(digest)) x = (x << 8n) | BigInt(b);
  return x;
}

/** h = SHA-256(order) mod n */
export async function hashMessage(text: string, n: bigint): Promise<bigint> {
  return (await sha256BigInt(text)) % n;
}

export function signPlain(h: bigint, key: RsaKeyPair, count?: ModPowCount): bigint {
  return modPow(h, key.d, key.n, count);
}

/** Garner / CRT signing: two exponentiations with half-size moduli and exponents. */
export function signCRT(h: bigint, key: RsaKeyPair, count?: ModPowCount): bigint {
  const m1 = modPow(h, key.dP, key.p, count);
  const m2 = modPow(h, key.dQ, key.q, count);
  let diff = (key.qInv * (m1 - m2)) % key.p;
  if (diff < 0n) diff += key.p;
  return m2 + key.q * diff;
}

export function verify(signature: bigint, h: bigint, key: Pick<RsaKeyPair, 'e' | 'n'>): boolean {
  return modPow(signature, key.e, key.n) === h;
}

export interface SignBenchmark {
  runs: number;
  plainMs: number;
  crtMs: number;
  speedup: number;
  plainOps: ModPowCount;
  crtOps: ModPowCount;
}

/** Time plain vs CRT signing over `runs` repetitions each. */
export function benchmarkSigning(h: bigint, key: RsaKeyPair, runs = 200): SignBenchmark {
  const plainOps: ModPowCount = { squarings: 0, multiplications: 0 };
  const crtOps: ModPowCount = { squarings: 0, multiplications: 0 };
  signPlain(h, key, plainOps);
  signCRT(h, key, crtOps);

  // Warm up the JIT, then time plain and CRT in alternating blocks so that background noise
  // (GC, other tabs) hits both methods equally.
  for (let i = 0; i < 10; i++) {
    signPlain(h, key);
    signCRT(h, key);
  }
  const BLOCK = 10;
  let plainMs = 0;
  let crtMs = 0;
  for (let done = 0; done < runs; done += BLOCK) {
    const k = Math.min(BLOCK, runs - done);
    let t0 = performance.now();
    for (let i = 0; i < k; i++) signPlain(h, key);
    plainMs += performance.now() - t0;
    t0 = performance.now();
    for (let i = 0; i < k; i++) signCRT(h, key);
    crtMs += performance.now() - t0;
  }

  return { runs, plainMs, crtMs, speedup: crtMs > 0 ? plainMs / crtMs : 0, plainOps, crtOps };
}
