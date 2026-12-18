# 08 — Code risk of the restyle (`ponytail-audit`, scope: web/src/components + index.css)

What this code does: React pages styled by one global stylesheet plus many inline `style={{…}}` objects. Load assumed: one user, local.

**Must fix (for the restyle to work)**
1. **≈95 hard-coded colours in the five portfolio pages** (`DashboardPage`, `RiskPage`, `ESGPage`, `BuilderPage`, `AnalyticsPage`) and some in the algorithm pages (`#34d399`, `#ffb95f`, `#ffb4ab`, `#bec6e0`, `#64748b`, and `rgba(52,211,153,…)`-style tints). They will not change with `data-theme`. Fix: replace with semantic tokens (`var(--success)`, `--warning`, `--danger`, `--primary`, sector tokens) and tint tokens / `color-mix()`.
2. **`index.css` hard-codes `#1e293b` borders** in `.glass-card`, `.stat-card`, `.auth-feature`, `.card` (lines 348, 359, 763, 848). Fix: card tokens.
3. **SVG attributes with literal colours** (`stroke="#bec6e0"`, `fill="#131315"`, gradient stops `rgba(190,198,224,…)`) in `DashboardPage`, `AnalyticsPage`, `RiskPage`, `PatternScannerPage`. SVG presentation attributes accept `var()` only via `style`, so use `style={{ stroke: 'var(--…)' }}` or CSS classes.

**Should fix**
4. **Duplicated card styles:** `AnalyticsPage` `card` const and ESG inline card objects duplicate `.card`. Fix: use the class (tokens apply once).
5. **ESG report hard-codes a light palette** (`#f8fafc`, `#0f172a`, `#64748b`, `#e2e8f0`, `#f1f5f9`). In light mode it merges with the page; in dark it stays blinding white. Fix: tokens.

**Lean**
6. Unused legacy UI: `Sidebar.tsx`, `DashboardPanel.tsx`, `AnalyticsPanel.tsx`, `CodeViewerPanel.tsx`, `TerminalPanel.tsx` (+ `App.css`) are imported nowhere (grep verified). Not restyled; reported as unused.

Verdict: fix 1–3 as part of the token sweep.
