# ROLE

You are my senior UI/UX designer, motion designer and frontend engineer. Give this app a bright,
vibrant visual identity and meaningful animation, while keeping every feature and algorithm
working exactly as it does now. Take ownership of the result: look at the real app in a browser,
make the changes, check the screenshots and refine. Don't stop at a plan.

# CONTEXT

This is my DAA (algorithms) course project, "Forex Arbitrage & Portfolio Engine": a React +
TypeScript + Vite app in /web. The algorithms, tests and pages already work. The problem: the
UI is a dull, near-monochrome dark theme (greys and pale blue-greys, tokens in
web/src/index.css) with almost no animation. I want it to look clearly, visibly better: bright,
colourful, lively and premium, without becoming cluttered or complicated.

This prompt OVERRIDES any earlier instruction to "keep the existing design system" or "don't
restyle existing pages". Restyling is now the task.

# WHAT MUST NOT CHANGE

- Algorithm logic in web/src/engine/** and its tests. Run the tests before and after; results must
  be identical.
- Features, page structure, navigation items, auth flow, API calls, data.
- No new npm dependencies. Use CSS (transitions, keyframes), the Web Animations API and
  requestAnimationFrame. No 3D, no Three.js.

# SIMPLICITY RULES (bright and lively, but never cluttered)

- Change how things look and move, not what's on the page. Don't add new panels, cards, widgets,
  tabs or controls. The only new UI allowed: the theme toggle (D1) and the knapsack DP view (E7).
- Colour must carry meaning (status, syllabus unit, profit/loss, active step), not be sprinkled
  randomly. At most one gradient, and only in the hero or brand area.
- Each page gets at most one "wow" moment (listed in section E). Everything else is quick and quiet.
- No infinite or looping decorative animation. The only looping motion allowed is a spinner while
  something is actually loading.
- Every animation must finish fast enough that it never makes the user wait (UI motion ≤ 300 ms;
  algorithm playback is controlled by the StepPlayer speed).

# SKILLS AND TOOLS: HOW AND WHEN TO USE THEM

Read a skill's SKILL.md before first using it. Never claim you used something you didn't.

1. Taste Skill (`design-taste-frontend`): for creative direction, colour, typography, hierarchy and
   making the interface distinctive.
   - When: at the start, to turn the palette below into a full visual direction; and whenever a
     screen still looks generic or dull.
   - How: commit to the bright direction below. Use it to make choices (type scale, spacing,
     elevation, colour roles), not to add new elements.

2. Impeccable (`impeccable`): for critique, polish, accessibility and consistency.
   - When: (a) critique the current screenshots first and list what makes it dull; (b) after
     restyling each page; (c) on the final screenshots of both themes.
   - How: fix contrast, spacing, alignment, hierarchy and inconsistencies it finds. Ignore
     suggestions that break the simplicity rules.

3. Emil Kowalski's skills: for animation, micro-interactions, transitions and easing.
   - `animate`: for every motion in sections D and E. Decide purpose, property, curve, duration,
     interruption and exit before writing it.
   - `choreograph`: for the staggered and sequenced moments (page entrance, cards revealing, cycle
     edges lighting up, the trade ledger, the DP table filling).
   - `emil-design-eng`: for button press, hover, focus, tooltip and toggle details.
   - `animation-performance`: animate only transform, opacity, color, stroke-dashoffset and filter;
     fix any dropped frames.
   - `remove-animations`: at the end, cut any motion that doesn't earn its place.

4. Playwright CLI (`playwright-cli`): run the app in a real browser.
   - When: BEFORE changing anything (baseline screenshots of every page), after each page is
     restyled, and for the final check.
   - How: log in, visit every page in both themes, run each primary action, play each StepPlayer,
     capture screenshots at 1440px and 390px, check the console for errors, and look at the
     screenshots yourself.

5. Figma MCP: only if I give you a figma.com link. Then inspect it and match it. Otherwise skip it.

Supporting: `break-ui` (stress-test the restyled pages with long or empty data) and
`ponytail-review` (final review of the change for bugs and bloat).

6. `dataviz`: for every chart. Use it to choose and validate the chart palettes in both
   themes (its colour validator), legends, axes, tooltips and stat tiles.
7. `apple-design`: a second opinion on motion physics, depth, materials and typography details.
8. `find-animation-opportunities` and `improve-animations`: read-only audits of where motion
   should and shouldn't go, and of the motion that already exists.
9. Other MCP servers: first list which MCP servers are actually connected. Use them only if they
   are. Chrome DevTools MCP: performance traces of StepPlayer playback and the console. Context7
   MCP: current docs for React 19 / Vite APIs if you need them. Figma MCP: see item 5. If one isn't
   connected, say so and use the nearest available alternative (e.g. Playwright for the console).

# DESIGN REVIEW PANEL: GATHER OPINIONS FIRST, THEN BUILD

Don't build from one point of view. Treat the skills and tools as a review panel: collect each
opinion independently, combine them into one plan, build it, then have the panel review the
result. Save the notes in /design-review/ at the repo root (not inside web/src).

## Round 1: evidence (before any change)
Use Playwright to capture baseline screenshots of every page at 1440px and 390px, and note the
console errors. Every reviewer below works from these screenshots and the code, not from guesses.

## Round 2: independent opinions
Run each reviewer separately and write its findings to its own file. Each file gives the top 5–10
recommendations, each tied to a specific page or component, why it matters, and what to change.
Each reviewer must stay in its lane:
- 01-impeccable.md: what makes the current UI dull or inconsistent; hierarchy, spacing,
  contrast and accessibility problems.
- 02-taste.md (`design-taste-frontend`): the visual direction, turning the palette in D1 into
  a full system (colour roles, type scale, spacing, elevation, radius), and what reads as generic.
- 03-apple-design.md: depth, materials, motion physics and typography refinements.
- 04-dataviz.md (`dataviz`): chart palettes for both themes, validated with its colour validator;
  axis, legend and tooltip rules.
- 05-motion-opportunities.md (`find-animation-opportunities` + `improve-animations`): where motion
  should go, where it shouldn't, with exact durations and easings, plus fixes to existing motion.
- 06-interaction.md (`emil-design-eng`): press, hover, focus, tooltip, toggle and StepPlayer control
  details.
- 07-break-ui.md (`break-ui`): what breaks with long names, empty states, huge numbers and narrow
  screens.
- 08-code-risk.md (`ponytail-audit`, limited to web/src/components and index.css): risks of the
  restyle, such as hard-coded colours, duplicated styles and anything likely to break when themes
  switch.
- 09-mcp.md: which MCP servers are connected and what each one reported (e.g. a Chrome DevTools
  performance trace), or "not connected".

## Round 3: one decision log
Merge everything into /design-review/00-decisions.md: a table with recommendation, source,
accepted / rejected / merged, and the reason.

Opinions are advice, not orders. Accept a recommendation ONLY if it passes BOTH tests:
- Necessary: it fixes a real problem visible in the screenshots or the code, or it directly serves
  one of the goals of this task (bright colours, meaningful animation, clearer algorithms, readable
  and accessible UI). "Nice to have", "more polish", "could also add" and personal-style
  preferences are not necessary.
- Suitable: it fits THIS project: a DAA course project, a React + Vite app, no new
  dependencies, the simplicity rules, the existing features and layout, and it can be done
  without rewriting working code.
The default answer is REJECT. If you aren't sure, reject it and note why. Merge duplicate advice
from different reviewers into a single item. A reviewer with nothing relevant to say should report
"nothing necessary", not invent suggestions. It's fine for most recommendations to be rejected:
fewer, well-chosen changes beat many small ones. Never build something just because a skill
suggested it.

When accepted recommendations conflict, decide in this order:
1. The "What must not change" section (algorithms, features, auth) always wins.
2. Accessibility and contrast (Impeccable, dataviz).
3. The simplicity rules: reject anything that adds panels, widgets or decorative motion.
4. Does it make the algorithm or the data easier to understand?
5. Visual taste and distinctiveness.
6. Delight.
Two reviewers agreeing is a strong signal; one reviewer alone needs a clear reason. Post a short
summary of the accepted plan in the chat, then continue building without waiting for me, unless
a decision would change what's on a page rather than how it looks or moves.

## Round 4: build
Implement the accepted decisions in this order: tokens and theme (D1) → global motion (D2) →
page by page (E). After each page, take a Playwright screenshot and compare it with the baseline.
Use `animate` and `choreograph` while writing each motion, and `animation-performance` to keep it
smooth.

## Round 5: panel re-review
Re-run Impeccable, Taste, dataviz and break-ui on the new screenshots in BOTH themes, plus a
Chrome DevTools trace if connected. Append the findings to 10-re-review.md. Apply the same
"necessary and suitable" test (Round 3) to every finding, fix only the ones that pass,
then run `remove-animations` and `ponytail-review`, and do the final Playwright run (section F).
Repeat Round 5 once more if the re-review found significant problems.

# D. GLOBAL CHANGES

## D1. Bright theme (new default) + dark theme (toggle)
Rebuild the tokens in web/src/index.css as two themes: `:root` / `[data-theme="light"]` (default)
and `[data-theme="dark"]`. Add a sun/moon toggle in the top bar that saves the choice in
localStorage. The dark theme should also become more colourful (same accents, deep navy surfaces
instead of flat grey), not just a copy of the old one.

Starting palette (refine it with the Taste skill, but keep it bright and keep the meanings):
- Background #F6F7FB, surfaces #FFFFFF, raised surfaces #EEF1F8, borders #E2E6F0.
- Ink (text) #0F172A, secondary text #475569.
- Brand primary: vivid indigo #4F46E5, hover #4338CA. Brand gradient (logo, auth hero and the
  primary button only): #4F46E5 → #7C3AED → #EC4899.
- Semantic: profit/valid/success emerald #10B981; loss/danger/tampered/negative cycle rose
  #F43F5E; active step/highlight amber #F59E0B; info sky #0EA5E9.
- One colour per syllabus unit, used on unit chips, page-header accents, nav icons and Algorithm
  Map rows: Unit I slate-violet #8B5CF6, Unit II amber #F59E0B, Unit III indigo #4F46E5,
  Unit IV teal #14B8A6, Unit V pink #EC4899.
- Charts: a categorical set built from the colours above. Sectors in the portfolio pages get
  consistent colours everywhere they appear.
Contrast: all text must meet WCAG AA (4.5:1; 3:1 for large text). Use bright colours for fills,
icons, borders and backgrounds; use darker shades for text on white (e.g. amber text → #B45309,
emerald text → #047857).

Then sweep every component (about 130 hard-coded hex/rgba colours in web/src/components,
especially ESGPage, DashboardPage, BuilderPage, RiskPage and AnalyticsPage) and replace them with
tokens, so both themes work everywhere. Check first whether Sidebar.tsx, DashboardPanel.tsx,
AnalyticsPanel.tsx, CodeViewerPanel.tsx and TerminalPanel.tsx are imported anywhere. If they aren't,
don't restyle them; list them in your report as unused.

Typography and surfaces: keep Inter + JetBrains Mono (numbers). Clear type scale, tabular numbers
for figures. Cards: white, 14–16px radius, soft layered shadow instead of heavy borders, generous
padding. The sidebar gets a light tinted surface with a coloured active-item pill.

## D2. Global motion system
Define motion tokens in CSS: durations (fast 150 ms, base 220 ms, slow 320 ms) and easings
(out: cubic-bezier(0.2, 0.8, 0.2, 1); spring-like: cubic-bezier(0.34, 1.56, 0.64, 1) for small
pops only). Then:
1. Page transitions: the new page fades in and rises 8px (220 ms). Cards stagger in (40 ms apart,
   at most 6 staggered items, the rest appear together).
2. Sidebar: the active-item pill slides to the newly selected item.
3. Number count-up: stat values animate from old to new value when they change (≤ 600 ms, ease-out,
   tabular figures so the width doesn't jump).
4. Cards: hover lifts 2px with a deeper shadow; buttons press to scale 0.97; inputs show a coloured
   focus ring that animates in.
5. Charts: lines draw in (stroke-dashoffset), bars grow from the baseline, donut segments sweep
   in. Only on first appearance and when the data changes, never on every re-render.
6. Theme toggle: colours cross-fade (~250 ms); the sun/moon icon rotates.
7. prefers-reduced-motion: every effect above becomes instant or a simple fade. Test it.

# E. PAGE-BY-PAGE (one "wow" moment each, marked ★)

1. Auth page: a bright gradient brand panel; the form card rises in.
   ★ The logo mark draws itself once on load.
2. Dashboard: colourful stat cards (unit or semantic accent strip, count-up values) and a
   sector-coloured allocation chart.
   ★ The allocation donut sweeps in segment by segment.
3. Portfolio Builder: sliders with coloured filled tracks; the selected assets list reorders
   smoothly when the optimizer result changes.
   ★ Assets joining or leaving the optimal portfolio animate in and out (slide + fade), so you can
   see the knapsack's decision change as you move the budget and risk sliders.
   E7 (the only new element besides the theme toggle): a compact "How the optimizer decided"
   section, collapsed by default, showing a heatmap of dp[i][w] at the chosen risk limit. It fills
   cell by cell through the StepPlayer, then traces the backtracking path back to the chosen assets.
4. Risk Simulator: the scenario buttons become coloured cards (bull = emerald, volatile = amber,
   severe = rose).
   ★ The simulated line morphs smoothly between scenarios instead of jumping.
5. Predictive Analytics / ESG: apply the new tokens, chart colours and entrance motion. Nothing extra.
6. Arbitrage Detector: currency nodes become coloured circles with flag-style labels.
   ★ During Bellman-Ford playback, a small dot travels along each edge as it's relaxed, and the node
   briefly pulses amber when its distance improves. When a negative cycle is found, the cycle edges
   light up rose in trading order, the loop gets a soft glow, and the profit counter counts up from
   10,000 to the final amount. Johnson's matrix: a cell flashes emerald when an indirect route beats
   the direct one.
7. Pattern Scanner: U, D and F become coloured tokens (emerald, rose, slate) in the encoded string.
   ★ The KMP window slides along the string with each step; matched windows sweep in as
   highlighted bands on the price chart.
8. Secure Orders: the three steps become a horizontal stepper that fills with colour as each step
   completes.
   ★ While keys are generating, the p and q digits scramble until the primes are found (this reflects
   real work: it stops when Miller-Rabin succeeds). VALID: an emerald checkmark draws itself.
   TAMPERED: the card shakes once (≤ 300 ms) and the changed characters turn rose.
9. Algorithm Map: unit-coloured chips and row accents.
   ★ The complexity curves draw in, and hovering a curve highlights it while fading the others.

# F. VERIFY (report honestly; don't claim what you didn't check)

1. `npm run build` passes, `npm run lint` is clean, and the existing algorithm tests pass with
   identical results.
2. Playwright: every page in BOTH themes at 1440px and 390px; before and after screenshots side
   by side; no console errors; every primary action and StepPlayer still works.
3. Contrast: check text and background pairs in both themes meet WCAG AA; list any that you fixed.
4. Reduced motion: emulate prefers-reduced-motion and confirm nothing slides, shakes or scrambles.
5. Performance: no dropped frames during StepPlayer playback at 4× speed (check with the
   performance panel or rAF timing).

# G. REPORT

- A summary of the design review: which reviewers ran, the key opinions, which conflicts came up
  and how they were resolved (link to /design-review/00-decisions.md).
- Before and after screenshots of every page (light theme), plus the dark theme.
- The final palette and motion tokens.
- The list of animations added, each with its purpose.
- Files changed, test, build and contrast results, skills actually used, and anything not done or
  not verified.
