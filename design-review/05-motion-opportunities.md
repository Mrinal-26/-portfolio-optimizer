# 05 — Motion: `find-animation-opportunities` + `improve-animations`

Tokens to use (brief D2, extended from the existing `--ease-out`): fast 150 ms, base 220 ms, slow 320 ms; `--ease-out: cubic-bezier(0.2, 0.8, 0.2, 1)`; `--ease-pop: cubic-bezier(0.34, 1.56, 0.64, 1)` (small pops only).

## Opportunities that pass the gate (frequency → purpose → speed → function)
| # | Location | Today | Purpose | Motion |
|---|---|---|---|---|
| 1 | `App.tsx` page content | Instant swap | Preventing a jarring change | `opacity 0→1, translateY(8px→0)`, 220 ms ease-out, keyed on page; cards stagger 40 ms, max 6 |
| 2 | Bellman-Ford step (GraphView) | Edge recolours only | Explanation | dot travels along the relaxed edge for min(step interval, 260 ms); node scale 1→1.12→1 pop 220 ms on improvement |
| 3 | Arbitrage result | Static profit | Explanation (cause → effect) | count-up 10,000 → final, ≤ 600 ms ease-out, fires when the cycle replay completes |
| 4 | Builder selected-assets list | Items appear/vanish | State indication (knapsack decision) | enter: opacity + translateX(−8px), 220 ms; exit: 150 ms; FLIP reorder 220 ms |
| 5 | Risk scenario line | Jumps | Preventing a jarring change | rAF tween of the 12 path points, 320 ms ease-out, from the current on-screen values |
| 6 | Secure Orders verdict | Swaps text | Feedback | VALID: checkmark stroke draw 320 ms; TAMPERED: one shake translateX ±4px, 280 ms |
| 7 | Charts (donut, lines, bars) | Static | Preventing a jarring change on data change | draw/grow ≤ 600 ms on mount and on data change only (keyed on a data signature) |

## Rejected
- **Animating StepPlayer stepping with ←/→** beyond the dot/pulse: keyboard-driven, high frequency → state change only.
- **Hover lift on every table row** — tens/day, functional data; colour change only.
- **Count-up on every number on every render** — only on value change, only on stat cards and the arbitrage profit.
- **Looping "live" pulses** (old `animate-pulse-gold`, `optimizing-pulse`) — banned by the brief; already unused in live pages.

## Fixes to existing motion (`improve-animations`)
| Sev | Location | Finding | Fix |
|---|---|---|---|
| MED | `index.css` `.progress-fill { transition: width 250ms }` | animates a layout property | `transform: scaleX()` with `transform-origin: left` |
| LOW | `.animate-fade` (`fadeIn 0.3s ease-out`) | built-in ease, duplicate of the new page entrance | replace with the page-enter keyframe + tokens |
| LOW | `.form-input` `transition: border-color 0.2s` | ring appears abruptly | box-shadow ring transition 150 ms ease-out |
| LOW | `@keyframes pulse-gold/gold-pulse` | infinite loops | only referenced by unused legacy files; leave, never use |
