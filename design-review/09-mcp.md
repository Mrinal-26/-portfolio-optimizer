# 09 — MCP servers

Connected in this session (from the tool list):
- `claude_ai_Claude_Docs` — documents; not relevant to UI work.
- `claude_ai_vidIQ` — video tooling; not relevant.
- `plugin:figma` — connected, but no figma.com link was provided → not used (per brief item 5).
- `plugin:claude-platform:docs` — Claude API docs; not relevant.
- `ide` (`getDiagnostics`, `executeCode`) — IDE diagnostics; TypeScript diagnostics come from `tsc -b` instead.

**Not connected:** Chrome DevTools MCP, Context7 MCP.

Substitutes used:
- Console errors → `playwright-cli console`.
- Performance trace of StepPlayer playback → a rAF frame-time probe run inside the page through Playwright (`requestAnimationFrame` deltas recorded during 4× playback; dropped frame = delta > 1.5 × 16.7 ms).
- React 19 / Vite docs → not needed (no new APIs beyond `useId`, `useRef`, `useEffect`).
