# 01 — Impeccable: why the current UI reads as dull, and what's inconsistent

Source: `impeccable` (critique lens, craft floor). Evidence: `design-review/baseline/*.png` (1440 & 390), `web/src/index.css`, components.

1. **No colour carries meaning at a glance (all pages).** Surfaces are #0e0e10–#353436 greys, primary is pale blue-grey #bec6e0. Profit, danger and "current step" exist but are muted pastels (#34d399, #ffb4ab, #ffb95f) on near-black. Fix: a bright default theme with saturated semantic accents (emerald/rose/amber) and a vivid brand primary.
2. **Cards are separated by 1px #1e293b borders, not elevation (`index.css` .glass-card/.stat-card/.card, lines 348/359/763/848).** Everything is the same flat plane, so hierarchy relies on uppercase labels. Fix: white cards with a soft layered shadow; drop the hard border.
3. **Uppercase micro-labels everywhere (`.section-label`, `.stat-card-label`, `.form-label`, table headers).** At 10–12px uppercase with wide tracking they dominate and make every page look like the same form. Fix: keep them for table headers only where useful; in the new theme give them the secondary-text colour so the headline leads.
4. **Contrast problems at the edges.** `--outline` #909097 is used as text (e.g. matrix diagonal "1", KMP index row) on #131315 — fine in dark, but any reuse on a light surface would fail. Every text colour must be re-checked in both themes (target WCAG AA 4.5:1).
5. **Inconsistent card systems.** Old pages use `.glass-card`, inline `{ background: var(--surface-container), border… }` objects (Analytics `card`, ESG asides) and `.stat-card`; new pages use `.card`. Four looks for one concept. Fix: one card token set (`--card-bg`, `--card-shadow`, `--card-radius`) consumed by all four classes.
6. **The ESG "report" is a hard-coded light island (#f8fafc, #0f172a, #64748b) inside the dark app.** In a light theme it will disappear into the page. Fix: render it with surface tokens and a stronger elevation so it still reads as a document.
7. **Nav has no clear active affordance beyond a slightly lighter fill (#3a4a5f on #0e0e10).** Fix: tinted sidebar surface + coloured active pill.
8. **Focus rings use `--primary` (#bec6e0) — low-chroma, easy to miss.** Fix: brand-coloured ring with offset in both themes.
9. **The auth page's right panel is an empty dark gradient with three identical cards.** It's the first screen graders see. Fix: the brand gradient lives here (the one allowed gradient).

Nothing else necessary from this lens: spacing rhythm and alignment on the new algorithm pages are already consistent (verified in baseline 06–09).
