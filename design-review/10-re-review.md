# 10 — Round 5 re-review (new screenshots, both themes)

Evidence: `design-review/after/light/*` (26 shots, 1440 + 390) and `design-review/after/dark/*` (21 shots: all of 1440; 390 stopped after Arbitrage because the test server was shut down by the system for low memory). Same "necessary AND suitable" test as 00-decisions.md.

| # | Finding | Reviewer | Decision | Action |
|---|---|---|---|---|
| 1 | Page-header unit label in bright teal/pink fill colour fails AA on white (teal 2.5:1) | Impeccable (contrast) | Accepted | Label = 55 % unit + 45 % ink → ≥ 5.4:1 light, ≥ 6.0:1 dark |
| 2 | White text on unit-chip badges fails for I (4.23), II (2.15), IV (2.49), V (3.53) | Impeccable | Accepted | Per-unit badge text: dark ink on II/IV/V, white on III, violet-600 fill for I |
| 3 | Muted text `#64748B` on page/raised/sidebar 4.19–4.45:1 (light) | Impeccable (computed, 74 pairs) | Accepted | `--ink-3` → `#5B6578` (≥ 5.17:1) |
| 4 | Amber text `#B45309` on raised/sidebar 4.42–4.44:1 (light) | Impeccable | Accepted | `--warning-text` → `#A44A07` (≥ 5.19:1) |
| 5 | White button text on the pink end of the brand gradient 3.53:1 | Impeccable | Accepted | Buttons use `--gradient-button` ending on pink-700 `#BE185D` (6.04:1); hero/logo keep the brief's gradient |
| 6 | Dark-theme top-bar button white on `#6366F1` 4.47:1 | Impeccable | Accepted | `--brand-solid #4F46E5` (6.29:1); hover = brightness, not a lighter fill |
| 7 | Bellman-Ford dist labels under nodes partly hidden by edge arrows | Impeccable / dataviz | Accepted | Card-coloured stroke halo behind the label (`paint-order: stroke`) |
| 8 | Active nav pill used a one-sided accent bar | Impeccable craft floor | Accepted | Pill is now a tint of the page's unit colour with a hairline ring |
| 9 | "−18.2 %" collided with its "PROFIT CHANGE" label (Risk) | break-ui | Accepted | Wrap + gap, 34 px value |
| 10 | Donut sweep ≈ 710 ms total, logo draw ≈ 1 s | remove-animations (budget) | Accepted (reduced) | 300 ms per segment, 80 ms apart (≤ 540 ms); logo 700 ms once |
| 11 | Page transition on every navigation (gate says delete in-app route motion) | remove-animations | **Rejected** | The brief explicitly asks for it (D2.1); it is 220 ms and never blocks input |
| 12 | Sector palette contrast WARN for Healthcare `#A21CAF` on navy (2.72) | dataviz | Rejected (relieved) | The donut legend always names each sector with its % |
| 13 | Analytics profit bars very unequal (NVDA vs XOM) | Taste | Rejected | That's the data |
| 14 | Translucent top bar, more panels, extra legends | — | Rejected | Not necessary (simplicity rules) |
| 15 | Chrome DevTools performance trace | MCP | Not available | Chrome DevTools MCP is not connected; planned substitute (rAF frame-time probe via Playwright) could not run after the test server was stopped — **unverified** |

Contrast summary after fixes (computed, WCAG 2.x): every text token on every surface in both themes ≥ 4.5:1; semantic text on its own soft tint: light 4.84–5.30, dark 5.50–7.88.
