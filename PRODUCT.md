# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Retail investors (confirmed by the owner, 2026-12-13) building a small stock portfolio under a fixed budget and risk limit, and checking currency rates for arbitrage before converting money. They work at a desk on a laptop or desktop, sometimes check results on a phone (390 px), and are not algorithm experts: they need to trust a result without reading code.

## Product Purpose

The Forex Arbitrage & Portfolio Engine picks the best mix of assets for a budget and risk limit, finds profitable currency cycles, scans price history for patterns, and signs orders so tampering is visible. Success: the investor understands *why* the engine chose what it chose, and acts on it with confidence.

## Positioning

Every answer is explained, not just stated: the optimizer, arbitrage detector, pattern scanner and order signer can each be replayed step by step, with the real algorithm (0/1 knapsack with a risk dimension, Bellman-Ford and Johnson's, KMP and other string matchers, RSA with CRT) written by hand and visible.

## Operating Context

- Pages: Dashboard, Portfolio Builder, Risk, Analytics, ESG, Arbitrage Detector, Pattern Scanner, Secure Orders, Algorithm Map, plus sign-in.
- The data is bundled sample market data (assets, FX rates, price series); no live brokerage connection.
- Built as a course project in Design & Analysis of Algorithms; the Algorithm Map page maps features to syllabus units I–V.

## Capabilities and Constraints

- Stack: React + TypeScript + Vite in `/web`; algorithm engine in `web/src/engine/**` with tests that must stay identical; companion C++ CLI (`portfolio_optimizer.cpp`) and Kotlin model.
- No new npm dependencies; animation uses CSS, the Web Animations API and requestAnimationFrame only; no 3D.
- Light theme by default, dark theme via a toggle saved in localStorage.
- Must work at 1440 px and 390 px.

## Brand Commitments

Product name: "Forex Arbitrage & Portfolio Engine" (page title and sign-in). App-shell brand: "QuantAI Pro" with "Forex Arbitrage & Portfolio Engine" beneath it. Logo: a triangle currency loop with a profit chevron.

## Evidence on Hand

Sample data only. No testimonials, user counts, returns or performance claims exist; do not invent any.

## Product Principles

1. Explain the decision: every result can be replayed or traced.
2. Colour carries meaning (profit, loss, risk, sector, syllabus unit), never decoration.
3. Honest numbers: no fake values, no dead controls.
4. Calm by default: motion only where it shows a change or explains a step.

## Accessibility & Inclusion

WCAG 2.x AA contrast in both themes; `prefers-reduced-motion` honoured; status never shown by colour alone.
