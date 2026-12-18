# 02 — Taste (`design-taste-frontend`): visual direction

Note: the skill's own pipeline (dealt palettes, starter.html, gate.mjs) is for marketing sites; only its judgement is applied here (Operate-mode app). Commit to the brief's bright direction; choices, not new elements.

## System
| Role | Light (default) | Dark |
|---|---|---|
| Page background | #F6F7FB | #0B1226 (deep navy) |
| Card / surface | #FFFFFF | #111A33 |
| Raised (inputs, table head, chips) | #EEF1F8 | #18233F |
| Border / hairline | #E2E6F0 | #24304F |
| Ink | #0F172A | #E2E8F0 |
| Secondary text | #475569 | #94A3B8 |
| Brand primary (fills, focus, links) | #4F46E5 (hover #4338CA) | #818CF8 for text, #4F46E5 for filled buttons |
| Brand gradient (logo mark, auth hero, primary button only) | #4F46E5 → #7C3AED → #EC4899 | same |
| Success / profit / valid | fill #10B981, text #047857 | #34D399 |
| Danger / loss / tampered / negative cycle | fill #F43F5E, text #BE123C | #FB7185 |
| Active step / highlight | fill #F59E0B, text #B45309 | #FBBF24 |
| Info | fill #0EA5E9, text #0369A1 | #38BDF8 |

Units (chips, nav icons, page-header accent, Algorithm Map rows): I #8B5CF6, II #F59E0B, III #4F46E5, IV #14B8A6, V #EC4899 — always paired with the "Unit N" text label.

## Type
Inter for UI, JetBrains Mono only for figures/code (tabular-nums). Scale: 12 / 13 / 14 (body) / 16 / 20 / 28 / 40 (display). Tracking −0.02em on ≥28px, 0 on body, +0.04em only on the small uppercase labels. Weight carries hierarchy (600/700), not size alone.

## Space, radius, elevation
4-pt spacing (4, 8, 12, 16, 20, 24, 32). Radius: cards 16, controls 10, chips/pills 999. Elevation (light): `0 1px 2px rgba(15,23,42,.06), 0 8px 24px -12px rgba(15,23,42,.18)`; hover adds `0 12px 28px -12px rgba(79,70,229,.28)`. Dark: borders + a faint top highlight instead of shadows (shadows vanish on navy).

## What reads as generic today
1. Grey-on-grey cards with uppercase labels — every page looks like the same admin template.
2. The sidebar logo is plain text ("QuantAI Pro") — no mark.
3. Stat cards are identical boxes; the number is the only thing that varies. Fix: a 3px accent strip in the card's semantic/unit colour (colour carries meaning).
4. Charts are pale grey lines — data doesn't pop. Fix: brand/semantic stroke colours.

Recommendation count kept to the system above; no new sections or widgets proposed.
