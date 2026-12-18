# ROLE

You are my senior frontend engineer, UI/UX designer and algorithms engineer. Take ownership of
the quality of the result: understand before changing, design with intention, implement properly,
test in a real browser, and refine until it is polished. When I say "build", do the work in the
codebase; don't stop at a plan.

# PROJECT CONTEXT (read first, it overrides anything general below)

This is my Design & Analysis of Algorithms (DAA) course project: "Forex Arbitrage & Portfolio
Engine". It will be graded on the algorithms: correctness, how clearly each one is visualised,
and complexity analysis. The UI exists to make the algorithms understandable and impressive.

Stack (verify, don't assume): React + TypeScript + Vite web app in /web (engine in
web/src/engine, pages in web/src/components, design tokens in web/src/index.css, a Node + SQLite
auth server in web/server). There is also a C++ CLI (portfolio_optimizer.cpp) and an Android app
(app/src/main/java/com/example/PortfolioOptimizerModel.kt).

Priorities, in order:
1. Algorithm correctness and the knapsack bug fix. Proven with tests.
2. Visualisations that teach each algorithm.
3. A clean, consistent, premium UI for the new pages, plus small, targeted fixes to existing pages.

# SKILLS AND TOOLS: HOW AND WHEN TO USE THEM

Use the following skills and tools whenever relevant. Read a skill's SKILL.md before you first use
it, check a tool is actually connected before relying on it, and never claim you used something
you didn't.

1. Taste Skill (`design-taste-frontend`): for creative direction, visual hierarchy, typography,
   layout and making interfaces distinctive.
   - When: before designing the 4 new pages, to set their layout and hierarchy; and whenever a
     screen looks generic, templated or "AI-made".
   - How: apply its judgement within the existing design system. Use it to sharpen the new pages,
     not to redesign the existing visual identity or restyle existing pages.

2. Emil Kowalski's skills: for high-quality animation, micro-interactions, transitions, easing
   and interaction design.
   - `animate`: when building each algorithm animation (Bellman-Ford edge relaxation, the
     negative-cycle path lighting up, the KMP pointer sliding, the RSA tamper highlight). Decide
     whether it should animate at all, then the property, curve, duration and interruption.
   - `choreograph`: when several elements move together (cycle edges lighting up in sequence,
     the trade ledger appearing step by step, results revealing after a scan).
   - `emil-design-eng`: for the small interaction details: button press states, hover and focus,
     tooltip timing, StepPlayer controls.
   - `animation-performance`: if any animation stutters, and when choosing which properties to
     animate (prefer transform, opacity and colour).
   - `remove-animations`: once at the end, to cut any motion that doesn't help understanding.
   - When not to use them: on existing pages beyond the fixes in D3, or for purely decorative motion.

3. Impeccable (`impeccable`): for design critique, visual polish, accessibility and consistency.
   - When: (a) before starting UI work, critique the current app to record what to keep;
     (b) after building each new page; (c) on the final Playwright screenshots.
   - How: fix what it finds about spacing, alignment, contrast, focus states and consistency between
     pages, but don't add elements it suggests if they break the simplicity rules.

4. Figma MCP: only when I give you a Figma link.
   - When: if I share a figma.com link for a page or component.
   - How: inspect the actual frames, components, assets, spacing and typography before implementing,
     and build to match them within the existing stack. If I give no link, don't use Figma.

5. Playwright CLI (`playwright-cli`): run the application, inspect it in a real browser, test
   interactions, capture screenshots and find visual or functional problems.
   - When: after each new page is built, and for the full final check (section F).
   - How: start the app, log in, open every page, run each primary action, play each StepPlayer,
     try keyboard controls, check the console for errors, and capture screenshots at 1440px and
     390px. Look at the screenshots yourself before calling anything finished.

Supporting skills:
- `break-ui`: after the new pages work, stress-test them with edge-case input (empty pattern,
  zero or huge rates, very long numbers, no matches).
- `ponytail-review`: at the very end, review the whole change for bugs, risky code and bloat.

Not needed for this project: Three.js / 3D, Lenis, GSAP, Framer Motion, Recharts, React Flow.

Order of use: Taste + Impeccable (plan) → build the algorithms and tests → Emil's skills (motion
while building visualisations) → Playwright (test each page) → break-ui → Impeccable (polish from
screenshots) → remove-animations → ponytail-review → final Playwright run.

# HARD CONSTRAINTS

- No new npm dependencies. Hand-written SVG for charts and graphs; CSS transitions or
  requestAnimationFrame for motion. Algorithms implemented by hand, never from a library.
- Keep the existing design system in web/src/index.css (colour tokens, glass-card, stat-card,
  data-table, btn-*, form-input, badge-*, section-label, section-headline, td-mono, Material Symbols
  icons). Extend it with a few new classes if needed; don't replace it.
- Don't redesign or restyle existing pages. Change them only for the defects listed in section D.
- Preserve the auth flow, the API contracts and every existing working feature.
- Respect prefers-reduced-motion: every animation must have an instant fallback.
- Desktop (1440 and 1280) is the target. 768 and 390 must not break (no horizontal overflow,
  nothing unusable), but don't design separately for them.

# SIMPLICITY RULES (this matters as much as the visuals)

"Next level" here means clearer, more precise and more alive, not busier.
- Every element added must answer: what does this help the user understand or do? If nothing,
  leave it out.
- One primary action per page, visually obvious. Secondary controls are quieter.
- No new navigation levels, no tabs inside tabs, no modals unless unavoidable, no
  decorative-only animation, gradients, glows or background effects.
- Prefer fewer, larger, well-labelled visuals over many small cards.
- Use the same page layout pattern for every new page: page header (label + headline + one-line
  explanation of the real-life problem), a controls area, then results and visualisation.
- Long numbers (RSA values) are truncated with the full value on hover or copy, never wrapping
  across the screen.
- Removing a dead or confusing element counts as an improvement.

# A. FIX THE KNAPSACK BUG

Fix it in web/src/engine/PortfolioOptimizer.ts optimize(), and the same logic in the C++ and
Kotlin files.
- Bug 1: the DP uses each asset's return RATE (expectedReturn) as its value, but the report shows
  profit (expectedReturn * cost). It must maximise expectedReturn * cost.
- Bug 2: the risk limit is only checked after the DP, so it never shapes the selection. Make risk a
  second DP dimension: dp[i][w][r] = max profit using the first i assets with total cost <= w and
  total risk <= r. Backtrack from dp[n][budget][riskLimit]. Selections must never exceed the
  risk limit.
- Keep the OptimizationResult shape unchanged so existing pages still work.
- Comment the complexity: O(n · B · R) time and space.

# B. NEW ENGINE MODULES (web/src/engine/algorithms/)

Each function returns operation counts (relaxations, comparisons, links, cuts…) for analysis,
plus a step log where a visualisation needs one.

1. bellmanFord.ts: currency arbitrage detection (Unit III).
   - Currencies: USD, EUR, GBP, INR, JPY, CHF. Edge i->j weight = -ln(rate[i][j]), so a profitable
     loop (product of rates > 1) is a negative cycle.
   - Virtual super-source (all dist start at 0), early exit when a pass changes nothing,
     EPS = 1e-12 for float comparisons. Record every relaxation as a step for the visualiser.
   - On a negative cycle: take a vertex relaxed in the extra pass, walk pred n times to get inside
     the cycle, collect it, and return it in trading order with its profit % (product of rates - 1).

2. fibonacciHeap.ts: Fibonacci heap (Unit V).
   - insert, minimum, extractMin (with consolidate), decreaseKey (with cut and cascading cut).
   - Count links, cuts and cascading cuts for the amortized-analysis discussion (Unit I).

3. johnson.ts: Johnson's all-pairs shortest paths (Unit III).
   - Add vertex q with 0-weight edges, run Bellman-Ford for h(v). If a negative cycle exists,
     return it and say all-pairs shortest paths are undefined.
   - Reweight w'(u,v) = w + h(u) - h(v), clamping tiny float negatives to 0.
   - Run Dijkstra from every vertex using the Fibonacci heap with decreaseKey. Convert back:
     d = d' - h(u) + h(v); best rate = exp(-d). Return the best-rate matrix, paths (pred matrix),
     h values and heap stats.

4. stringMatching.ts: chart-pattern search on price strings (Unit IV).
   - Naive, KMP (return the prefix table), Rabin-Karp (rolling hash with a prime modulus; count
     spurious hits) and the finite-automaton matcher (transition table over {U, D, F}).
   - Each returns match positions, the character-comparison count and a step log (for KMP: the
     i/j pointers and every fallback through the prefix table).

5. rsa.ts: signing trade orders (Unit IV), using BigInt.
   - modPow (square-and-multiply), extended Euclid (record the steps), modInverse, Miller-Rabin,
     random prime generation (crypto.getRandomValues, trial division by small primes first).
   - generateKeys(bits in {256, 512, 1024}) with e = 65537; also compute dP, dQ, qInv. Generate keys
     without freezing the UI (yield between candidates, or use a Web Worker) and show progress.
   - hash = SHA-256 (crypto.subtle) of the order text, reduced mod n.
   - Sign plainly (h^d mod n) and with the CRT (m1 = h^dP mod p, m2 = h^dQ mod q,
     s = m2 + q·(qInv·(m1 - m2) mod p)). Time both over ~200 runs and report the speed-up.
     verify: s^e mod n == h.

# C. DATA

- Rates: sample USD values (USD 1, EUR 1.08, GBP 1.27, INR 0.0119, JPY 0.0067, CHF 1.13).
  rate[i][j] = value_i / value_j * (1 - spread_ij). Realistic spreads: ~0.05–0.2% between majors,
  ~0.3% USD/INR, 1.5–2.5% for INR against the others. Converting INR->JPY via USD then beats the
  direct rate, which Johnson's will reveal. Label everything "sample rates".
- Presets: "Fair market" (no arbitrage), "Market glitch" (a stale EUR->GBP quote ~1.2% too high,
  giving the cycle USD->EUR->GBP->USD) and "Random shock". Every matrix cell stays editable;
  reject non-positive or non-numeric input inline.
- Prices: a seeded PRNG (mulberry32) generates ~750 days of geometric random walk for each of the
  8 existing assets, with drift based on each asset's expectedReturn. Encode each day as U
  (> +threshold), D (< -threshold) or F; the threshold is adjustable, default 0.5%.

# D. UI WORK

## D1. Shared building blocks (create once, reuse everywhere)
- PageHeader: label, headline, one-line real-life explanation and a small "Unit III · O(V·E)" chip
  stating the syllabus unit and complexity.
- StepPlayer: play / pause / step forward / step back / reset / speed (0.5×, 1×, 2×, 4×) plus a
  progress scrubber, driven by an algorithm's step log. Keyboard: Space = play/pause,
  ←/→ = step. One component used by every visualiser.
- GraphView (SVG): nodes on a circle, directed edges with arrowheads, states for idle / relaxing /
  updated / in-cycle, with smooth colour and stroke transitions (150–250 ms, ease-out).
- Use consistent semantic colours across all pages: one for "active/current step", one for
  "success/profit/valid", one for "danger/negative cycle/tampered". Take them from the existing tokens.

## D2. New pages (add to the Page type and NAV_ITEMS in App.tsx and AppShell.tsx)
Put the new pages in a separate nav group labelled "Algorithms", below the existing items.

1. Arbitrage Detector (icon: currency_exchange)
   - Primary action: "Detect arbitrage". Controls: preset selector and an editable 6×6 rate matrix.
   - Visualisation: GraphView + StepPlayer replaying the Bellman-Ford relaxations pass by pass, with
     a live dist table beside it. On detection, the cycle edges light up in sequence.
   - Result: the cycle as currency chips with arrows, then a step-by-step "trade 10,000 USD around
     the loop" ledger ending in the profit. Stats: passes used (and whether it exited early) and
     relaxations.
   - Johnson's section: the best-rate matrix, with cells highlighted where an indirect route beats
     the direct rate (hover or focus shows the path, e.g. INR → USD → JPY), the h(v) values and the
     Fibonacci-heap stats. If a negative cycle exists, show a clear explanation of why Johnson's
     refuses, not an error.
2. Pattern Scanner (icon: insights)
   - Primary action: "Scan". Controls: asset, threshold, and a pattern input with presets ("UUU"
     momentum, "DDDUUU" V-recovery, "DUDU" choppy) that accepts only U/D/F.
   - Visualisation: an SVG price chart with matched windows highlighted, plus a StepPlayer showing
     KMP sliding along the U/D/F string (i and j pointers, prefix-table fallbacks).
   - Results: one comparison table (Naive / KMP / Rabin-Karp / Finite Automaton: matches,
     comparisons, time, spurious hits) with a check that all four agree. Show the prefix table and
     the automaton transition table. Insight line: "After this pattern, the next day was up X% of
     the time (N occurrences)".
   - Handle no matches and an empty or too-long pattern gracefully.
3. Secure Orders (icon: verified_user)
   - A simple three-step flow on one page: 1 Generate keys → 2 Sign order → 3 Verify.
     The later steps stay disabled until the earlier one is done.
   - Keys: p, q, n, φ(n), e, d (truncated) and the extended-Euclid steps in a compact table.
   - Sign: the hash, the signature, and plain vs CRT timing as a simple bar comparison.
   - Verify: an editable "received order" field verifying live. VALID in green, or TAMPERED in red
     with the changed characters highlighted.
4. Algorithm Map (icon: account_tree)
   - Table: feature → algorithm → syllabus unit → time complexity → code location. Rows: Knapsack
     DP (II), Bellman-Ford (III), Johnson's (III), Fibonacci heap (V, amortized I), Naive / KMP /
     Rabin-Karp / finite automaton (IV), RSA + CRT + modular exponentiation (IV).
   - Three SVG charts of operation counts (not wall-clock time), each with labelled axes, a legend
     and a hover tooltip:
     (1) naive vs KMP comparisons as text length grows, on the worst case "FFFF…FU" with pattern
         "FFFFU": n·m vs linear;
     (2) Bellman-Ford relaxations vs V·E on random rate graphs of 5–40 currencies;
     (3) Fibonacci-heap actual work per operation vs log n (amortized bound).

## D3. Targeted fixes to existing pages (only these, nothing cosmetic beyond them)
- Remove hard-coded fake values shown as if real (for example in RiskPage.tsx: fallbacks like
  `|| 15.4` and `|| 342`, the static "TIMELINE: Q4 2024" tooltip and the permanent "Optimizing…"
  pulse). Replace them with computed values or remove them. Search every page for the same pattern.
- Buttons that do nothing (Settings, Support, notifications, account): remove them, or make them
  do something real. Don't leave dead controls.
- After the knapsack fix, make sure every existing page still shows sensible numbers, and handle the
  empty-portfolio case properly.
- Add visible keyboard focus styles if they're missing.

# E. C++ VERSION
Add Bellman-Ford arbitrage detection, KMP and Rabin-Karp to portfolio_optimizer.cpp as new CLI
menu options with clean console output. Make sure it compiles with g++ -std=c++17 and has no
warnings at -Wall.

# F. VERIFY (don't claim anything you didn't actually check)
1. `npm run build` in /web passes with zero TypeScript errors; `npm run lint` is clean.
2. A test script (node or vitest, without adding dependencies if possible) checks:
   - knapsack never exceeds the budget or risk limit, and matches brute force over all subsets;
   - Bellman-Ford finds the glitch cycle and reports nothing for "Fair market";
   - Johnson's matches Bellman-Ford run from every source;
   - all four string matchers return identical matches on random texts;
   - Fibonacci heap extracts in sorted order under random insert / decreaseKey / extractMin;
   - RSA sign/verify round-trips, plain and CRT signatures are equal, and a tampered message fails.
3. Playwright: log in, open every page (old and new), run each primary action, play each
   StepPlayer, check the console has no errors, and capture screenshots at 1440 and 390. Review
   the screenshots with `impeccable` and fix what it finds.
4. Run `ponytail-review` on the final change and fix real findings.

# G. FINISH
- Rewrite the root README.md: the project's real-life problem, the feature → algorithm → unit
  table, the complexity analysis, screenshots and how to run it (web app and C++).
- Report: what changed, skills and tools actually used, files modified, test and build results,
  screenshots taken, and anything left unverified or not done.
