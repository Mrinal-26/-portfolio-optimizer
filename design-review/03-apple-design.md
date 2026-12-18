# 03 — `apple-design`: depth, materials, motion physics, typography

1. **Depth by elevation, not borders (all cards).** Bigger surfaces read thicker: page-level cards get the soft two-layer shadow; small chips get none. Matches 02's elevation tokens.
2. **Top bar as a translucent material (AppShell `.topbar`).** Content scrolls beneath it; `background: color-mix(surface 80%, transparent)` + `backdrop-filter: blur(12px) saturate(160%)`, with a solid fallback under `prefers-reduced-transparency`. Replaces the hard 1px divider with a material edge.
3. **Response on press, not release.** `.btn`, `.icon-btn`, nav items: `:active { scale(0.97) }` already exists for buttons; extend to nav items and segmented buttons (100–160 ms).
4. **Interruptibility.** Any motion that can re-trigger quickly (sidebar pill, KMP slide, number count-up, scenario line morph) must start from the current on-screen value. CSS transitions retarget correctly; JS tweens (count-up, morph) must read the current displayed value, not the old target.
5. **Spatial consistency.** The mobile nav drawer enters from the left and must exit to the left (already true). Page content enters with a small rise; nothing exits (instant swap) — exits are faster than entrances.
6. **No overshoot on non-gesture UI.** The brief's spring-like curve (0.34, 1.56, 0.64, 1) only for tiny "pops" (node pulse, checkmark end) — never on page or card entrances.
7. **Theme change: avoid an abrupt brightness jump** — cross-fade colours ~250 ms (only during the switch, not as a permanent transition on every element).
8. **Typography:** negative tracking on display sizes (−0.02em), 0 on body, tabular numerals for every figure; tighter leading on headings (1.15), 1.55 for body copy.

Nothing necessary on gestures/momentum: the app has no draggable surfaces besides range inputs (native).
