# 06 — Interaction details (`emil-design-eng`)

| Before | After | Why |
|---|---|---|
| Nav item: background swap | Shared active pill that slides (transform translateY, 220 ms ease-out) | Spatial consistency between old and new selection |
| `.btn-primary` flat indigo | Brand gradient fill, `:active scale(0.97)` 160 ms, hover brightness only | Press feedback; the one allowed gradient lives on the primary action |
| Focus: `outline: 2px solid --primary` (pale) | Indigo ring via `box-shadow: 0 0 0 3px color-mix(primary 35%)`, animated in 150 ms | Visible, theme-aware focus |
| Theme toggle (new) | Icon rotates 90° + cross-fade, colours fade 250 ms only while switching (`.theme-switching` class removed after 300 ms) | Avoid transition cost on every element at all times |
| Card hover (all cards) | **Only clickable cards** lift 2px; static cards don't | Hover lift on non-clickable cards fakes affordance |
| StepPlayer play button | Brand gradient circle, icon swap without animation | Pressed tens of times; keep it instant |
| Range sliders | `accent-color` brand → native filled track | Filled track without a custom gradient |
| Hover gating | All hover motion under `@media (hover:hover) and (pointer:fine)` | Touch fires false hovers |

Nothing necessary on tooltips beyond what exists (LineChart tooltip appears instantly on hover/keyboard — correct for a frequently-used tooltip).
