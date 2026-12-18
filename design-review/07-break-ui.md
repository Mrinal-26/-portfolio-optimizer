# 07 — `break-ui`: what breaks under worst-case data (restyle-relevant)

Most data-driven breaks were fixed in the previous round (invalid rates, empty pattern, long received orders, emoji in diffs). What the restyle must not re-break:

| # | Severity | Case | Risk in the new theme | Requirement |
|---|---|---|---|---|
| 1 | Broken (risk) | Light theme + text that used `--outline` (#909097) on white | 3.2:1 → fails AA | Every text token re-checked in both themes |
| 2 | Ugly | Long asset names ("Johnson & Johnson (JNJ)") in Builder list with the new enter/exit animation | absolutely-positioned exit items can overlap wrapped rows | Exit items keep their measured height; text wraps, never truncates names |
| 3 | Ugly | Stat cards with count-up and a 6-digit value ($24.20M → $1,284.55M) | width jitter as digits change | tabular-nums + fixed min-width on the value |
| 4 | Fragile | Empty portfolio (budget 0) | entrance animations on an empty state; donut with zero segments | empty states render without chart animations |
| 5 | Ugly | 390px: horizontal stepper on Secure Orders | three labelled steps + connectors overflow | labels shrink to numbers + short words; no overflow |
| 6 | Fragile | Huge DP table (budget 500, risk 30) in the new knapsack view | 9×501 cells → 4,509 SVG rects; step player 4,509 steps | cap cell size, render via one `<rect>` per cell only up to ~5k; step through rows faster (fill rate scales) |

Nothing else necessary.
