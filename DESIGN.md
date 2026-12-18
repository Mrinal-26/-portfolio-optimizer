---
name: Forex Arbitrage & Portfolio Engine
description: A bright trading desk where every result shows its working.
colors:
  desk-mist: "#F6F7FB"
  card-white: "#FFFFFF"
  raised-haze: "#EEF1F8"
  hairline: "#E2E6F0"
  sidebar-lilac: "#EEF0FB"
  ink: "#0F172A"
  ink-secondary: "#475569"
  ink-muted: "#5B6578"
  ledger-indigo: "#4F46E5"
  ledger-indigo-deep: "#4338CA"
  ledger-indigo-soft: "#E0E7FF"
  gradient-violet: "#7C3AED"
  gradient-pink: "#EC4899"
  gradient-pink-deep: "#BE185D"
  profit-emerald: "#10B981"
  profit-emerald-text: "#047857"
  profit-emerald-soft: "#D1FAE5"
  loss-rose: "#F43F5E"
  loss-rose-text: "#BE123C"
  loss-rose-soft: "#FFE4E6"
  risk-amber: "#F59E0B"
  risk-amber-text: "#A44A07"
  risk-amber-soft: "#FEF3C7"
  info-sky: "#0EA5E9"
  info-sky-text: "#0369A1"
  info-sky-soft: "#E0F2FE"
  sector-tech: "#4F46E5"
  sector-banking: "#0D9488"
  sector-energy: "#EA580C"
  sector-health: "#A21CAF"
  unit-1-violet: "#8B5CF6"
  unit-2-amber: "#F59E0B"
  unit-3-indigo: "#4F46E5"
  unit-4-teal: "#14B8A6"
  unit-5-pink: "#EC4899"
  night-navy: "#0B1226"
  night-card: "#111A33"
  night-raised: "#18233F"
  night-hairline: "#26324F"
  night-ink: "#E2E8F0"
  night-ink-secondary: "#94A3B8"
  night-ink-muted: "#8794AB"
  night-indigo: "#6366F1"
  night-indigo-text: "#A5B4FC"
  night-profit-text: "#34D399"
  night-loss-text: "#FB7185"
  night-risk-text: "#FBBF24"
  night-info-text: "#38BDF8"
typography:
  display:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  card-title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.08em"
  stat-number:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  mono:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
rounded:
  chip: "999px"
  control: "10px"
  verdict: "14px"
  card: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.ledger-indigo}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
    typography: "{typography.body}"
  button-outline:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ledger-indigo}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
  button-ghost:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
  card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.card}"
    padding: "20px"
  stat-card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "16px 16px 16px 20px"
    height: "128px"
  badge-profit:
    backgroundColor: "{colors.profit-emerald-soft}"
    textColor: "{colors.profit-emerald-text}"
    rounded: "{rounded.chip}"
    padding: "3px 9px"
  badge-loss:
    backgroundColor: "{colors.loss-rose-soft}"
    textColor: "{colors.loss-rose-text}"
    rounded: "{rounded.chip}"
    padding: "3px 9px"
  nav-item:
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.control}"
    height: "40px"
    padding: "0 14px 0 20px"
  nav-item-active:
    backgroundColor: "{colors.ledger-indigo-soft}"
    textColor: "{colors.ink}"
---

# Design System: Forex Arbitrage & Portfolio Engine

## Overview

**Creative North Star: "The Glass Trading Desk"**

A bright, clean desk where every number shows its working. The investor sits at a well-lit surface of white cards on a pale mist background; nothing competes with the figures. Brand lives in one place only, an indigo → violet → pink gradient on the logo, the sign-in hero and primary actions, so the rest of the desk can stay quiet and let meaning-colours speak.

Colour is information. Emerald means profit or a confirmed step, rose means loss or tampering, amber means risk or the step being worked on, sky means neutral information. Sector and syllabus-unit hues identify things and are always labelled. A dark "after hours" theme (deep navy, hairline-edged cards) mirrors every role with its own tested shades rather than an automatic inversion.

Motion explains change: a dot travels the edge Bellman-Ford is relaxing, a number counts from its old value to its new one, a list item slides out when the optimizer drops it. Nothing loops, and every piece of UI motion finishes within 300 ms.

Rejected: dark-by-default trading-terminal look, neon glows, glassmorphism stacks, 3D, gradient text, decorative motion.

**Key Characteristics:**
- Light by default; dark theme is a selected palette, not an inversion.
- One gradient, brand area only.
- Every accent has a fill shade and a darker text shade (AA on its surface).
- Mono, tabular figures for every number the user compares.
- Motion ≤ 300 ms for UI, honours `prefers-reduced-motion`.

## Colors

A pale, cool desk with one confident indigo brand and four meaning-colours.

### Primary
- **Ledger Indigo** (#4F46E5): brand fill, primary buttons, links, focus rings, active nav. Text on light surfaces uses the same value (6.3:1 on white). Dark theme: fill #6366F1, text #A5B4FC.
- **Brand gradient** (#4F46E5 → #7C3AED → #EC4899): logo mark and sign-in hero only. Buttons use the same gradient ending on #BE185D so white text stays ≥ 4.5:1.

### Secondary (meaning colours)
- **Profit Emerald** (#10B981 fill, #047857 text, #D1FAE5 tint): gains, valid signatures, taken knapsack items, completed steps.
- **Loss Rose** (#F43F5E fill, #BE123C text, #FFE4E6 tint): losses, arbitrage cycles, tampered orders, skipped items.
- **Risk Amber** (#F59E0B fill, #A44A07 text, #FEF3C7 tint): risk limits, the active step in a replay.
- **Info Sky** (#0EA5E9 fill, #0369A1 text, #E0F2FE tint): neutral information, liquidity.

### Tertiary (identity colours, always labelled)
- **Sectors:** Tech #4F46E5, Banking #0D9488, Energy #EA580C, Healthcare #A21CAF (validated for colour-blind separation).
- **Syllabus units I–V:** #8B5CF6, #F59E0B, #4F46E5, #14B8A6, #EC4899. Only on labelled unit chips and nav icons, never as a chart series.

### Neutral
- **Desk Mist** (#F6F7FB): page background. **Card White** (#FFFFFF): cards. **Raised Haze** (#EEF1F8): inputs and inset areas. **Hairline** (#E2E6F0): borders. **Sidebar Lilac** (#EEF0FB): navigation rail.
- **Ink** (#0F172A), **Ink Secondary** (#475569), **Ink Muted** (#5B6578, ≥ 5.1:1 on every light surface).
- Dark theme: Night Navy #0B1226, card #111A33, raised #18233F, hairline #26324F, ink #E2E8F0 / #94A3B8 / #8794AB.

### Named Rules
**The Meaning-Only Rule.** A colour that is not the brand must mean profit, loss, risk, information, a sector or a syllabus unit. If it means nothing, it is ink or hairline.

**The Two-Shade Rule.** Fills use the bright shade; any text in that colour uses its `-text` shade. Never set text in a fill shade.

**The One Gradient Rule.** The brand gradient appears on the logo, the sign-in hero and primary buttons, nowhere else, and never on text.

## Typography

**Display / Body Font:** Inter (system-ui fallback), weights 400–900, tight negative tracking on large sizes.
**Mono Font:** JetBrains Mono with tabular figures for every comparable number, stat values, table cells and code.

### Hierarchy
- **Display** (800, 44px, 1.1, −0.03em): sign-in hero headline.
- **Headline** (800, 30px, 1.12, −0.03em): page titles.
- **Title** (700, 18px, −0.01em): section headlines.
- **Card title** (700, 15px, −0.01em): card headers, with an 18px brand-coloured icon.
- **Body** (400, 14px, 1.6, max 72ch): page descriptions and explanations.
- **Label** (700, 12px, uppercase, +0.08em): section labels and stat labels; on algorithm pages tinted with the unit colour mixed 55 % with ink.
- **Stat number** (JetBrains Mono 700, 30px, −0.02em, tabular): headline figures.

## Layout

Fixed 272px navigation rail on the left, content area to the right with 20–24px gutters. Cards sit on a 4/8px rhythm (gaps of 16–20px, card padding 20px). Breakpoints: ≤ 1024px collapses the rail into a drawer; ≤ 640px stacks grids to one column with 16px side gutters. Supported widths: 1440px desktop and 390px phone, with no horizontal page scroll.

## Elevation & Depth

Light theme is lifted: white cards float on the mist background with a soft two-layer shadow. Dark theme is layered: shadows disappear on navy, so cards get a 1px hairline and a faint top highlight.

**Shadow Vocabulary:**
- `card` — `0 1px 2px rgba(15,23,42,.06), 0 8px 24px -12px rgba(15,23,42,.16)`: every card.
- `hover` — `0 2px 4px rgba(15,23,42,.06), 0 16px 32px -14px rgba(79,70,229,.32)`: clickable cards on hover only.
- `pop` — `0 12px 32px -8px rgba(15,23,42,.22)`: tooltips and the mobile drawer.

**The Only-Clickable-Lifts Rule.** A card lifts 2px on hover only if clicking it does something.

## Shapes

Generous, friendly corners: cards 16px, verdict banners 14px, buttons, inputs and nav items 10px, badges and chips fully round. Borders are 1px hairlines; outline buttons use 1.5px brand borders.

## Components

**Buttons.** Confident and compact. Primary: brand gradient (button variant), white 14px/700 text, 10px radius, 10px 20px padding, soft indigo shadow. Outline: transparent with a 1.5px indigo border, tints indigo-soft on hover. Ghost: card fill, hairline border, secondary ink, brand-tinted border on hover. Danger: rose tint with rose text. All press to scale 0.97; disabled at 45 % opacity.

**Cards.** White, 16px radius, card shadow (hairline in dark). Stat cards are 128px tall; an 8px dot before the label carries the stat's meaning colour. No side stripes on rounded boxes.

**Badges and chips.** Pill shaped, uppercase 10.5px/700 badges on soft tints with the matching text shade. Unit chips pair a filled "Unit III" badge with the feature name.

**Inputs.** Raised Haze fill, hairline border, brand focus ring (3px at 45 %), rose border and ring when invalid. Range sliders use the accent colour of what they control (amber for the risk limit).

**Navigation.** 40px items with unit-coloured icons; the active item sits on a sliding pill tinted with its unit colour.

**Signature: step players.** Each algorithm page has a replay bar (play/pause, step, speed 0.5–4×) driving a graph or table where the active element is amber, confirmed results emerald and failures rose. The step caption sits on an amber tint with a full hairline border.

**Signature: knapsack cube.** In the Builder's "How the optimizer decided" panel, a 2D slice / 3D cube toggle. The cube (three.js, loaded only when opened, rendered on demand with no loop) shows the whole dp[i][w][r] table: the r = R layer solid, other risk layers faint, the backtracking path as emerald (take) and rose (skip) spheres drawn on top. Drag rotates; hover reads a cell.

## Do's and Don'ts

### Do:
- **Do** use the `-text` shade (e.g. #047857) for coloured text and the fill shade (#10B981) only for marks and fills.
- **Do** show status with an icon or label as well as colour.
- **Do** set every comparable number in JetBrains Mono with tabular figures.
- **Do** animate only transform, opacity, colour and SVG stroke; keep UI motion ≤ 300 ms with `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- **Do** start count-ups and morphs from the value currently on screen.
- **Do** load 3D only on demand (lazy chunk) and render it on input, not in a loop.

### Don't:
- **Don't** put the brand gradient on text, cards or charts.
- **Don't** use unit colours as a data series; they are identity chips only.
- **Don't** lift static cards on hover.
- **Don't** put a coloured bar down one side of a rounded box; use a dot, a tint or a full border.
- **Don't** reuse status colours (emerald, rose, amber) for categories.
