# Security test results (2026-12-02; commands run in D:\FloodShield-AI)
| Command | Exit | Result |
|---|---|---|
| `pnpm typecheck` | 0 | clean |
| `pnpm lint` | 0 | clean |
| `pnpm format:check` | 0 | clean |
| `pnpm exec vitest run --exclude "tests/db/**"` | 0 | 19 files passed, 1 skipped; 240 tests passed, 2 skipped (live Gemini, need `RUN_LIVE_AI=1`) |
| `pnpm exec vitest run tests/db` | 0 | 5 files, 104 tests passed |
| `pnpm audit` | 0 | no known vulnerabilities |
| `NEXT_PUBLIC_DEMO_MODE= pnpm build` (real) | 0 | pass; client-bundle secret scan: no matches |
| `NEXT_PUBLIC_DEMO_MODE=true pnpm build` (demo) | 0 | pass (built after the CSP change; served for the browser check) |
| `E2E_BASE_URL=http://localhost:3000 pnpm exec playwright test` (demo prod server with CSP) | 0 | 44 passed, 50 skipped (real-mode/live specs need credentials) |
New tests: `tests/db/security-catalog.test.ts` (8), `tests/ai/planner-route.test.ts` (9), `tests/unit/frontend-security.test.ts` (2), `orchestrator.test.ts` abuse control (1), `gemini.test.ts` schema simplification (1). **Not run:** real-mode Playwright with live sign-in, ZAP/Semgrep/Gitleaks, remote DB advisors, load/concurrency tests. Note: one earlier full `pnpm test` run had 4 DB files fail under parallel load; they pass alone and in this run (suspected load-related, undiagnosed).
