# 04 — `dataviz`: chart palettes, axes, legends, tooltips

All palettes were run through `scripts/validate_palette.js` (OKLab ΔE, CVD simulation, contrast vs surface). Results:

| Set | Hexes (fixed order) | Light (#FFFFFF) | Dark (#111A33) |
|---|---|---|---|
| Brief's sector idea (indigo, teal, pink, orange) | #4F46E5,#14B8A6,#EC4899,#F97316 | **FAIL** CVD: pink↔teal ΔE 3.7 (deutan); WARN contrast teal 2.49, orange 2.8 | — |
| **Sectors — light (adopted)** | Tech #4F46E5 · Banking #0D9488 · Energy #EA580C · Healthcare #A21CAF | **PASS all checks, `--pairs all`** | — |
| **Sectors — dark (adopted)** | #6366F1 · #0D9488 · #EA580C · #A21CAF | — | PASS; WARN contrast #A21CAF 2.72 → relief: the donut legend always shows name + % (labels present) |
| Unit colours (brief) | #8B5CF6,#F59E0B,#4F46E5,#14B8A6,#EC4899 | FAIL normal-vision floor violet↔indigo ΔE 11.4; CVD teal↔pink 3.8 | — |

Recommendations:
1. **Use the adopted sector set everywhere a sector appears** (Dashboard donut + bars, Builder dots, legend). Colour follows the entity, never its rank (today `DashboardPage` assigns by index in some places).
2. **Status colours are reserved.** Emerald/rose/amber must never be a sector or series colour — the brief's "Healthcare = emerald" style mapping is rejected for that reason.
3. **Unit colours are not a chart palette.** They fail as categorical series, so they're used only on labelled chips/accents (always with the "Unit N" text) and never as the sole identifier — acceptable as secondary decoration, not as data encoding.
4. **Algorithm Map charts:** series colours = brand indigo (measured), rose (naive / worse), emerald (KMP / better) and a dashed neutral for bounds. Text stays in text tokens (legend labels in secondary ink, not series colour).
5. **Axes and grid recessive:** grid lines in the border token, axis labels in secondary text, 10–11px tabular.
6. **Lines 2px, markers ≥ 6px hit area, tooltip on hover AND keyboard** (already implemented in `LineChart`; keep).
7. **Price chart (Pattern Scanner):** line in brand indigo, match bands in amber fill at 18% with a 1px amber edge — amber = "highlight", consistent with its meaning.
8. **Dark mode is selected, not flipped:** use the dark steps above, validated against #111A33.
