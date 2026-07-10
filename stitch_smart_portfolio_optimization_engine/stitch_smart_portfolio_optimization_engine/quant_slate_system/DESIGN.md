---
name: Quant-Slate System
colors:
  surface: '#131315'
  surface-dim: '#131315'
  surface-bright: '#39393b'
  surface-container-lowest: '#0e0e10'
  surface-container-low: '#1b1b1d'
  surface-container: '#1f1f21'
  surface-container-high: '#2a2a2b'
  surface-container-highest: '#353436'
  on-surface: '#e4e2e4'
  on-surface-variant: '#c6c6cd'
  inverse-surface: '#e4e2e4'
  inverse-on-surface: '#303032'
  outline: '#909097'
  outline-variant: '#45464d'
  surface-tint: '#bec6e0'
  primary: '#bec6e0'
  on-primary: '#283044'
  primary-container: '#0f172a'
  on-primary-container: '#798098'
  inverse-primary: '#565e74'
  secondary: '#b7c8e1'
  on-secondary: '#213145'
  secondary-container: '#3a4a5f'
  on-secondary-container: '#a9bad3'
  tertiary: '#ffb95f'
  on-tertiary: '#472a00'
  tertiary-container: '#251400'
  on-tertiary-container: '#b47300'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#d3e4fe'
  secondary-fixed-dim: '#b7c8e1'
  on-secondary-fixed: '#0b1c30'
  on-secondary-fixed-variant: '#38485d'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#131315'
  on-background: '#e4e2e4'
  surface-variant: '#353436'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  data-tabular:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: -0.01em
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  gutter: 20px
  margin: 24px
---

## Brand & Style
The design system is engineered for **Modern Quantitative Finance**, targeting analysts and investors who require high-density data visualization without cognitive overload. The aesthetic is "Precision Corporate"—a blend of **Minimalism** and **Modern Professional** styles.

The brand personality is **algorithmic, transparent, and authoritative**. It evokes a sense of deep-tech reliability through a "Deep Navy & Slate" theme that prioritizes legibility and structural hierarchy. The UI avoids unnecessary ornamentation, focusing instead on clear data relationships and high-contrast status indicators to drive decision-making in a high-stakes fintech environment.

## Colors
The palette is rooted in a **Deep Navy (#0F172A)** and **Slate (#64748B)** foundation to establish a professional, institutional feel. 

- **Primary & Background:** The background uses a near-black Navy (#020617) to provide maximum contrast for data layers. Surfaces use #1E293B to create distinct "card" regions.
- **Semantic Data:** **Emerald (#10B981)** is strictly reserved for positive returns and growth metrics. **Rose (#F43F5E)** is used for risk, losses, and system warnings.
- **Accent:** **Gold (#F59E0B)** is used sparingly to denote 'Aggressive' profiles, high-yield opportunities, or premium algorithmic insights.
- **Neutral:** A range of slates (from #94A3B8 to #F8FAFC) provides hierarchy for secondary text and borders.

## Typography
This design system utilizes **Inter** for all primary UI elements due to its exceptional readability at small sizes and its neutral, systematic tone. 

To emphasize the "Quantitative" nature of the product, **JetBrains Mono** is introduced for tabular data, ticker symbols, and numerical values. This ensures that columns of numbers align perfectly (tabular figures), allowing for quick vertical scanning of portfolio weights and returns. 

For mobile screens, `display-lg` should scale down to 32px. Use `label-caps` for table headers and section metadata to maintain a clean, institutional hierarchy.

## Layout & Spacing
The layout follows a **Fixed-Fluid Hybrid** model. The dashboard uses a 12-column grid system with a maximum container width of 1440px for desktop to ensure data density doesn't become overwhelming.

- **Desktop:** 12 columns, 20px gutters, 24px side margins. Sidebar is fixed at 280px.
- **Tablet:** 8 columns, 16px gutters, 16px side margins. Sidebar collapses to icons.
- **Mobile:** 4 columns, 12px gutters, 12px side margins. Navigation moves to a bottom bar or hamburger menu.

Spacing is based on a **4px baseline grid**. Components typically use 16px (md) internal padding for cards and 8px (sm) for dense list items.

## Elevation & Depth
In this dark-themed system, depth is conveyed through **Tonal Layering** rather than heavy shadows. 

1. **Floor (Level 0):** The deepest Navy (#020617), used for the main application background.
2. **Surface (Level 1):** Primary card containers and the sidebar use #0F172A. They are defined by a **1px subtle border** using #1E293B.
3. **Overlay (Level 2):** Modals, tooltips, and dropdown menus use #1E293B with a slightly lighter border (#334155).

**Shadows:** Shadows are rarely used. When necessary (e.g., a floating action menu), use a "tinted" shadow: `0 10px 15px -3px rgba(0, 0, 0, 0.5)`. This keeps the UI feeling flat and professional.

## Shapes
The design system uses a **Soft (Level 1)** roundedness profile. This 4px (0.25rem) base radius provides just enough modern refinement to the "Quantitative" aesthetic without appearing overly casual or consumer-focused.

- **Buttons & Inputs:** 4px (rounded-sm)
- **Cards & Dashboard Modules:** 8px (rounded-lg)
- **Status Pills/Chips:** 100px (fully rounded/pill-shaped) to distinguish them from structural elements.

## Components
- **Buttons:** Primary buttons use a solid Slate-100 background with Navy text. Secondary buttons use a ghost style (1px border) with Slate-300 text.
- **Data Cards:** Every card must have a 1px border (#1E293B) and a title row using `label-caps` typography. Charts within cards should utilize the full width of the container.
- **Status Indicators:** The "Optimizing..." state uses a Gold (#F59E0B) pulse animation on a subtle progress bar.
- **Data Tables:** High-density tables should use `data-tabular` (JetBrains Mono). Rows alternate with a subtle #0F172A and #1E293B background on hover. Positive numbers in Emerald, negative in Rose.
- **Interactive Charts:** SVG-based line charts use a 2px stroke width. The "Aggressive" profile line uses the Gold (#F59E0B) color with a subtle outer glow for emphasis.
- **Chips/Pills:** Used for risk levels (Low, Medium, High). These should be small, bold uppercase text with a low-opacity background tint of their respective semantic color.