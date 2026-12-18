# 11 — Tool fixes, animation performance, Figma design system, 3D DP cube

## Tooling fixed
- **Impeccable:** updated to v4.13.11; design hook installed; doctor reports no drift. PRODUCT.md (owner confirmed the primary users are retail investors) and DESIGN.md + `.impeccable/design.json` written ("The Glass Trading Desk").
- **Figma:** MCP connected (Starter team, View seat). Design system built in a new draft file (see below).
- **Skills installed (with approval):** cloudai-x/threejs-skills (13 skills), vercel-react-best-practices, web-design-guidelines. Scanned: Markdown only, no scripts.

## Animation performance (animation-performance skill)
Probe: rAF frame times over 4 s while each motion runs; "dropped" = frame > 25 ms. Production build, Playwright Chromium.

| Motion | Before (real CPU) | After (real CPU) | After (CPU ÷4) | Cause fixed |
|---|---|---|---|---|
| Arbitrage replay 4× | p95 16.8, 4 dropped | p95 16.9, 3 dropped | p95 83 | Johnson + result cards re-rendered every step → memoised |
| KMP replay 4× | p95 16.9, 1 dropped | p95 16.9, 1 dropped | p95 100 | — (native style/paint work; JS ≈ 8 % of the profile) |
| DP heatmap replay 4× | p95 17.0, 1 dropped (÷4: p95 50) | p95 16.9, 1 dropped | p95 17.2 | (n+1)×cols rects re-rendered per step → memoised rows |
| Risk scenario morph | 0 dropped (÷4: 24 dropped) | 0 dropped | 5 dropped | Whole page re-rendered per frame → CSS `scaleY` transition |
| Theme switch | 8 dropped, max 50 ms | 3 dropped, max 51 ms | 9 dropped | Per-element paint transitions on `*` → View Transitions snapshot fade (fallback kept) |
| 3D cube replay 4× | — | p95 16.8, 0 dropped | — | Instances sorted in fill order; a step only changes `mesh.count` |

Rejected fix: clipping a pre-built "filled" grid (fewer React renders) — it made the browser repaint the whole SVG every frame (p95 33 ms). Replaced by memoised rows.

**Unverified:** Arbitrage and KMP at CPU ÷4. The remaining cost is native rendering ("(program)" in the CPU profile, JS ≈ 0.4 s of 5 s), which needs the DevTools Performance panel on a real mid-range phone. Chrome DevTools MCP is not connected.

## Reduced motion (F4) — verified
Emulated `prefers-reduced-motion: reduce`: every CSS animation runs 1 ms; nothing running 150 ms after navigation; theme switch is instant (no View Transition); the travelling dot jumps to its end; step players still step.

## Impeccable detector
Fixed: two `side-tab` findings (step caption 3 px amber bar → tinted fill with full border; stat-card 4 px strip → 8 px dot before the label; DESIGN.md, sidecar and Figma updated).
Left for the owner: `overused-font` (Inter ×3) — changing the typeface is a redesign decision; `bounce-easing` advisory on `--ease-pop`, used only for the one-shot node pulse.

## Figma (design system only)
File: https://www.figma.com/design/FCstzuJalbscVjb4O56XCk
- Variables: Primitives (51, hidden), Color · Light (35), Color · Dark (35), Size (9); scoped; WEB code syntax = the CSS variable. Starter plans allow one mode per collection, so Light and Dark are twin collections rather than modes.
- Styles: 8 text (Inter / JetBrains Mono), 3 shadows.
- Components: Button (Primary/Outline/Ghost/Danger × Default/Disabled), Badge (5 tones), Stat Card (4 accents), Nav Item (2 states), all bound to variables, with descriptions. Review frames in both themes.

## 3D (new dependency: three@0.187, lazy chunk 141 KB gzip)
Only where it explains something: the knapsack table is three-dimensional (items × budget × risk) and the 2D heatmap shows only r = R. Builder → "How the optimizer decided" → **3D cube (all r)**. Follows the step player; backtracking path drawn on top; hover reads a cell; rendered on demand; disposed on unmount; WebGL-off fallback. GSAP and React Three Fiber were not needed.
