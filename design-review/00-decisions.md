# 00 — Decision log

Test applied to every recommendation: **Necessary** (fixes a visible/code problem or directly serves the brief's goals) AND **Suitable** (fits this DAA project, no deps, simplicity rules, no rewrite of working code). Default: reject. Conflict order: must-not-change → accessibility/contrast → simplicity → algorithm clarity → taste → delight.

| # | Recommendation | Source(s) | Decision | Reason |
|---|---|---|---|---|
| 1 | Two themes: bright default + deep-navy dark, toggle in top bar, saved in localStorage | Brief D1, 01-1, 02 | **Accepted** | Core goal of the task |
| 2 | Token system: colour roles, type scale, 4-pt spacing, radius 16/10/999, two-layer shadow | 02, 01-2, 03-1 | **Merged → accepted** | One set of tokens; fixes "flat grey plane" (01-2) |
| 3 | Text-safe shades for every accent (amber text #B45309, emerald #047857, rose #BE123C, info #0369A1) | Brief, 01-4, 07-1 | **Accepted** | Accessibility (AA); validated contrast ≥ 5:1 |
| 4 | Replace ~95 hard-coded colours + SVG literals + `#1e293b` borders with tokens | 08-1/2/3 | **Accepted** | Otherwise themes don't switch |
| 5 | Unify `.glass-card`, `.stat-card`, `.card`, Analytics/ESG inline cards on one card token set | 01-5, 08-4 | **Accepted (tokens only)** | Same look via shared tokens; no JSX restructuring beyond swapping duplicated inline card styles for the class |
| 6 | ESG report rendered with surface tokens | 01-6, 08-5 | **Accepted** | Breaks in both themes otherwise |
| 7 | Sector palette = dataviz-validated set (Tech #4F46E5, Banking #0D9488, Energy #EA580C, Healthcare #A21CAF; dark Tech #6366F1) | 04-1/2 | **Accepted, overrides the brief's informal sector idea** | Brief's colours fail CVD (ΔE 3.7); status colours reserved |
| 8 | Unit colours exactly as the brief, used only on labelled chips/accents, never as a chart series | Brief, 04-3 | **Accepted with restriction** | Brief wins on colour choice; validator fails them as a *series* palette, so they never encode data alone |
| 9 | Coloured active nav pill that slides | Brief D2.2, 01-7, 06 | **Accepted** | Wayfinding + spatial consistency |
| 10 | Brand gradient on logo mark, auth hero, primary button | Brief D1, 06 | **Accepted** | The one gradient, brand area only |
| 11 | Focus ring: indigo box-shadow ring animating in 150 ms | 01-8, 06 | **Accepted** | Accessibility |
| 12 | Card hover lift 2px | Brief D2.4 vs 06 | **Merged: only clickable cards lift** (scenario cards, preset buttons); static cards don't | Lift on static cards fakes an affordance (accessibility/clarity beats taste) |
| 13 | Translucent blurred top bar | 03-2 | **Rejected** | Not necessary; adds cost and a reduced-transparency path for no clarity gain |
| 14 | Restructure uppercase labels | 01-3 | **Rejected** (tokens recolour them to secondary ink only) | Would change markup on every page |
| 15 | Page entrance (fade + 8px rise, 220 ms) + card stagger 40 ms ≤ 6 | Brief D2.1, 05-1 | **Accepted** | Prevents jarring page swaps |
| 16 | Number count-up on value change (stat cards, arbitrage profit) ≤ 600 ms, starts from the on-screen value | Brief D2.3, 05-3, 03-4 | **Accepted** | Shows real change; interruptible |
| 17 | Chart draw-in/grow/sweep on mount and on data change only | Brief D2.5, 05-7 | **Accepted** | Keyed on a data signature, never on re-render |
| 18 | Theme cross-fade only during the switch; icon rotates | Brief D2.6, 03-7, 06 | **Accepted** | Avoids permanent transitions on every element |
| 19 | prefers-reduced-motion: everything instant or a fade | Brief D2.7, 03, 05 | **Accepted** | Required |
| 20 | `.progress-fill` width → scaleX | 05 (improve-animations) | **Accepted** | Layout-property animation; cheap fix |
| 21 | Replace `.animate-fade` with the new page-enter animation | 05 | **Merged into #15** | Duplicate |
| 22 | Spring-like curve only for tiny pops (node pulse, check end) | 03-6, brief | **Accepted** | No overshoot on large surfaces |
| 23 | Builder list enter/exit + FLIP reorder, exit items keep height | Brief E3, 05-4, 07-2 | **Accepted** | The ★ for that page; shows the knapsack decision |
| 24 | Knapsack DP heatmap (collapsed, StepPlayer, backtrack path) with a size cap | Brief E7, 07-6 | **Accepted** | Allowed new element; capped so huge budgets stay fast |
| 25 | Bellman-Ford travelling dot + amber node pulse, rose cycle + soft glow, profit count-up, Johnson cell flash | Brief E6, 05-2/3 | **Accepted** | The page's ★; glow kept subtle (drop-shadow on the cycle only) because the brief asks for it explicitly |
| 26 | Pattern tokens U/D/F coloured (emerald/rose/slate), match bands sweep in | Brief E7, 04-7 | **Accepted** | Colour = meaning |
| 27 | Horizontal stepper, scrambling p/q digits driven by real prime search, check draw / single shake | Brief E8, 05-6, 07-5 | **Accepted** | ★ tied to real work; stepper shrinks at 390 |
| 28 | Risk scenario cards coloured + line morph (tween from current values) | Brief E4, 05-5, 03-4 | **Accepted** | Prevents jarring jump |
| 29 | Algorithm Map: unit chips/row accents, curve draw-in, hover highlights one series | Brief E9 | **Accepted** | ★ for that page |
| 30 | Auth: gradient brand panel, form card rise, logo draws once | Brief E1, 01-9 | **Accepted** | First screen graders see |
| 31 | Animate StepPlayer stepping beyond dot/pulse; hover lift on table rows; count-up on every number; looping pulses | 05 (rejected list) | **Rejected** | Keyboard-frequency / functional data / banned loops |
| 32 | Restyle unused legacy components | 08-6 | **Rejected** | Imported nowhere; listed as unused |

Accepted: 27 (some merged). Rejected: 4 standalone + parts of 12/14.
