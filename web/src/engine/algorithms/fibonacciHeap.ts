/**
 * Fibonacci heap (Unit V) — written from CLRS ch. 19.
 *
 *   Operation      Actual cost        Amortized cost
 *   insert         O(1)               O(1)
 *   minimum        O(1)               O(1)
 *   extractMin     O(t(H) + D(n))     O(log n)
 *   decreaseKey    O(c) (c = cuts)    O(1)
 *
 * Potential function (Unit I, amortized analysis): Φ(H) = t(H) + 2·m(H)
 *   t(H) = number of trees in the root list, m(H) = number of marked nodes.
 * We count links, cuts and cascading cuts plus a running "actual work" tally so the UI can show
 * that total actual work / operations stays near log n.
 */

export interface FibNode<T> {
  key: number;
  value: T;
  degree: number;
  mark: boolean;
  parent: FibNode<T> | null;
  child: FibNode<T> | null;
  left: FibNode<T>;
  right: FibNode<T>;
}

export interface FibHeapStats {
  inserts: number;
  extractMins: number;
  decreaseKeys: number;
  links: number;
  cuts: number;
  cascadingCuts: number;
  /** Unit-cost steps actually performed (root scans, links, cuts, child moves, ...). */
  actualWork: number;
  /** Largest root list consolidate ever had to scan. */
  maxRootListScanned: number;
}

const PHI = (1 + Math.sqrt(5)) / 2;

export class FibonacciHeap<T> {
  private min: FibNode<T> | null = null;
  private n = 0;
  private rootCount = 0;
  private markedCount = 0;

  readonly stats: FibHeapStats = {
    inserts: 0,
    extractMins: 0,
    decreaseKeys: 0,
    links: 0,
    cuts: 0,
    cascadingCuts: 0,
    actualWork: 0,
    maxRootListScanned: 0,
  };

  get size(): number {
    return this.n;
  }

  isEmpty(): boolean {
    return this.n === 0;
  }

  /** Φ(H) = t(H) + 2·m(H) */
  potential(): number {
    return this.rootCount + 2 * this.markedCount;
  }

  minimum(): FibNode<T> | null {
    return this.min;
  }

  insert(key: number, value: T): FibNode<T> {
    const node = { key, value, degree: 0, mark: false, parent: null, child: null } as unknown as FibNode<T>;
    node.left = node;
    node.right = node;
    this.addToRootList(node);
    if (this.min === null || key < this.min.key) this.min = node;
    this.n++;
    this.stats.inserts++;
    this.stats.actualWork += 1;
    return node;
  }

  extractMin(): FibNode<T> | null {
    const z = this.min;
    if (z === null) return null;
    this.stats.extractMins++;
    this.stats.actualWork += 1;

    // Move every child of z to the root list.
    if (z.child !== null) {
      const children: FibNode<T>[] = [];
      let c = z.child;
      do {
        children.push(c);
        c = c.right;
      } while (c !== z.child);
      for (const x of children) {
        this.addToRootList(x);
        this.stats.actualWork += 1;
      }
      z.child = null;
      z.degree = 0;
    }

    // Remove z from the root list.
    if (z.right === z) {
      this.min = null;
    } else {
      this.min = z.right;
    }
    z.left.right = z.right;
    z.right.left = z.left;
    z.left = z;
    z.right = z;
    this.rootCount--;
    if (z.mark) {
      z.mark = false;
      this.markedCount--;
    }
    this.n--;

    if (this.min !== null) this.consolidate();
    return z;
  }

  decreaseKey(x: FibNode<T>, k: number): void {
    if (k > x.key) throw new Error('decreaseKey: new key is greater than current key');
    this.stats.decreaseKeys++;
    this.stats.actualWork += 1;
    x.key = k;
    const y = x.parent;
    if (y !== null && x.key < y.key) {
      this.cut(x, y);
      this.cascadingCut(y);
    }
    if (this.min === null || x.key < this.min.key) this.min = x;
  }

  // ── internals ─────────────────────────────────────────────

  /** Splice x into the root list (to the right of min). */
  private addToRootList(x: FibNode<T>): void {
    x.parent = null;
    if (this.min === null) {
      x.left = x;
      x.right = x;
      this.min = x;
    } else {
      x.left = this.min;
      x.right = this.min.right;
      this.min.right.left = x;
      this.min.right = x;
    }
    this.rootCount++;
  }

  /** Repeatedly link roots of equal degree until every root has a distinct degree. */
  private consolidate(): void {
    const maxDegree = Math.floor(Math.log(Math.max(this.n, 1)) / Math.log(PHI)) + 2;
    const A: (FibNode<T> | null)[] = new Array(maxDegree + 1).fill(null);

    const roots: FibNode<T>[] = [];
    let w = this.min!;
    do {
      roots.push(w);
      w = w.right;
    } while (w !== this.min);
    this.stats.maxRootListScanned = Math.max(this.stats.maxRootListScanned, roots.length);

    for (const root of roots) {
      this.stats.actualWork += 1; // scanning one root
      let x = root;
      let d = x.degree;
      while (A[d]) {
        let y = A[d]!;
        if (y.key < x.key) {
          const t = x;
          x = y;
          y = t;
        }
        this.link(y, x);
        A[d] = null;
        d++;
        if (d >= A.length) A.push(null);
      }
      A[d] = x;
    }

    // Rebuild the root list from A and find the new minimum.
    this.min = null;
    this.rootCount = 0;
    for (const node of A) {
      if (!node) continue;
      this.addToRootList(node);
      if (node.key < this.min!.key) this.min = node;
    }
  }

  /** Make root y a child of root x (CLRS FIB-HEAP-LINK). */
  private link(y: FibNode<T>, x: FibNode<T>): void {
    y.left.right = y.right;
    y.right.left = y.left;
    if (x.child === null) {
      x.child = y;
      y.left = y;
      y.right = y;
    } else {
      y.left = x.child;
      y.right = x.child.right;
      x.child.right.left = y;
      x.child.right = y;
    }
    y.parent = x;
    x.degree++;
    if (y.mark) {
      y.mark = false;
      this.markedCount--;
    }
    this.stats.links++;
    this.stats.actualWork += 1;
  }

  /** Cut x from its parent y and move it to the root list. */
  private cut(x: FibNode<T>, y: FibNode<T>): void {
    if (x.right === x) {
      y.child = null;
    } else {
      x.left.right = x.right;
      x.right.left = x.left;
      if (y.child === x) y.child = x.right;
    }
    y.degree--;
    this.addToRootList(x);
    if (x.mark) {
      x.mark = false;
      this.markedCount--;
    }
    this.stats.cuts++;
    this.stats.actualWork += 1;
  }

  private cascadingCut(y: FibNode<T>): void {
    let node = y;
    let z = node.parent;
    while (z !== null) {
      if (!node.mark) {
        node.mark = true;
        this.markedCount++;
        return;
      }
      this.cut(node, z);
      this.stats.cascadingCuts++;
      node = z;
      z = node.parent;
    }
  }
}
