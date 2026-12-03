# Testing & Verification Conventions
Tooling (ADR-0011): Vitest (node + jsdom), PGlite for RLS, Playwright. Never report a result that was not run.

## Phase 5 recorded results (2026-12-02, Windows, Node 24.20.0, pnpm 9.15.9)
| Check | Command | Result |
|---|---|---|
| Lockfile install | `pnpm install --frozen-lockfile` | exit 0 |
| Types | `pnpm typecheck` | exit 0 |
| Lint | `pnpm lint` | exit 0 |
| Formatting | `pnpm format:check` | exit 0 |
| Unit/component/RLS | `pnpm test` | exit 0; 11 files, **133 tests** (33 RLS on PGlite, 22 token contrast/sync, 78 new: utilities, validation, errors, config/services, demo-data integrity, nav-config route existence, sync lifecycle, 17 jsdom component tests) |
| Build | `NEXT_PUBLIC_DEMO_MODE=true pnpm build` | exit 0; 44 routes generated |
| Browser | `pnpm test:e2e` (desktop 1280 + mobile 360) against `next start` | exit 0 on the final run: **42 passed, 2 skipped** (sidebar tests are desktop-only). One earlier run failed 1/44 right after a fresh server start (timing); 3 immediate reruns passed; assertion timeout raised 5→10 s; cause not further diagnosed |
| Screenshots/overflow | `pnpm capture:prototype` | exit 0: 35 pages, 0 console errors, no horizontal overflow at 375/768/1280/1440/1920 |
| Secret exposure | scan of `.next/static` for `SERVICE_ROLE`, `GEMINI`, `sb_secret_`, `DEMO_PASSWORD`, `service_role` | 0 matches in 51 client files |
| Route strings | search of `src/` for `/prototype` | 0 matches |
Browser tests need a production build with `NEXT_PUBLIC_DEMO_MODE=true` (flag is inlined at build). **Not run:** axe/WCAG scanner, screen readers, Firefox/WebKit, real devices, performance targets, live Supabase sign-in through the app UI, `seed:users`/`verify:live` (unchanged this phase).

## Layers added in Phase 5
`tests/unit/*` (node) · `tests/components/*.test.tsx` (jsdom; opt in with `// @vitest-environment jsdom`) · `tests/db/*` (RLS) · `tests/e2e/*` (Playwright). Notable assertions: every nav item resolves to a real route file; demo data has no dangling references and contains no emails/phones; demo enums align with `src/types/database.ts` except documented gaps; simulated sync never reports "received" before acknowledgment; production services throw instead of returning fake data; health endpoint and security headers; deferred portals show a deferred state.

## Levels
- **Unit** — pure logic (status transitions, sync lifecycle, planner output validation).
- **Integration** — role access (least privilege), alert→citizen→request→donor flow.
- **E2E demo script** — the §8 scenario, end to end, from seeded simulated data.
- **Accessibility** — keyboard, contrast, readable under stress (NFR-1).

## Must-have test themes (map to requirement IDs)
| Theme | IDs |
|---|---|
| Official vs AI vs user content visibly distinct | TS-1 |
| Source/timestamp/verification shown | TS-2, FR-9 |
| Simulated label present on all scenario data | TS-3, FR-8 |
| Planner returns evidence, uncertainty, human-review flag; escalates correctly | FR-6, TS-4, SM-5 |
| Role-based access; citizen PII not visible to donors | TS-5 |
| Offline: saved → pending → received → verified; never "received" before confirmation; duplicates/conflicts | OF-1..3, SM-6 |
| Fallback messaging when AI/data/connectivity down | TS-7 |
| Pledge traceable to need and distribution | FR-5, SM-4 |

## Conventions
- Tests named by requirement ID where practical.
- Deterministic fixtures only; AI calls mocked in automated tests.
- Definition of done: relevant tests run and pass (state command + result), lint/typecheck clean, docs/HANDOFF updated.
- Failures reported verbatim; skipped checks stated.

## Test strategy by layer `[PROPOSED]` (architecture docs: no application tests exist for these yet)
| Layer | Tool | Scope | Status |
|---|---|---|---|
| Unit | Vitest | zod schemas, status-transition functions, planner validator, rule-based fallback, outbox state machine, backoff | not written |
| Authorization/RLS | Vitest + PGlite (`tests/db`) | every table × role × command in `RBAC_MATRIX.md` incl. negative cases; run on each migration | 11 tests pass (0001 subset); 0002 coverage unconfirmed; matrix gaps untested |
| API contract | Vitest against route handlers/actions with mocked Supabase or PGlite | each row of `API_CONTRACTS.md`: happy, validation, 401/403, idempotent replay, 422 | not written |
| E2E workflows | Playwright | `WORKFLOWS.md` §1–8 + §8 brief scenario; 360 px and 1280 px | 1 shell spec written, not run |
| Offline/sync | Playwright `setOffline` | `OFFLINE_ARCHITECTURE.md` §8 | not written |
| AI | Vitest, provider mocked | valid/invalid/slow/429/no-key → correct mode+reason; hostile report text; evidence refs resolve; no "available" without verified+fresh | not written |
| Performance | scripted + Playwright | protocol below | not measured |
| Accessibility | axe via Playwright `[tool proposed]` + keyboard pass | core flows | not run |
| Deployment smoke | script | checklist below + `/api/health`, anon select blocked, no key in bundle | not run |

## Requirement → test map (critical)
| Req | Test |
|---|---|
| TS-1 | Component test: alert, AI guidance, report render distinct labeled components |
| TS-3/FR-8 | Automated scan: every rendered scenario record shows SIMULATED; reset reproduces baseline |
| TS-4/FR-6 | Validator rejects output without evidence/uncertainty/humanReview; no executing action path |
| TS-5 | RLS: citizen/donor cannot read others' PII; role escalation denied |
| TS-6 | Unverified/stale shelter never "available" |
| TS-7/NFR-8 | AI off, offline, empty data → defined fallback text; other flows work |
| OF-1..3 | Offline E2E states; double submit → one row |
| FR-5/SM-4 | Pledge trace pledge→need→distribution; unverified need not pledgeable |
| FR-10a–e | Recovery E2E through 5 states |
| NFR-9 | Bundle + network grep for key strings |

## Phase completion gates `[PROPOSED]`
- **2:** typecheck/lint/build green; RLS tests incl. 0003+ policies; seed users run; empty app deployed; advisor reviewed.
- **3:** FR-2/3/4a/9 E2E + contract tests; PF-2..4 measured; `security-review` run.
- **4:** FR-5, FR-10a–e E2E; donor PII negative tests.
- **5:** OF-1..3 E2E; PF-7/8 measured.
- **6:** FR-6 tests incl. injection; fallback with no key; PF-5/6 measured.
- **7:** a11y, NFR-6 viewports, local-backup run from clean checkout, §8 scenario on hosted + local.

## Performance measurement protocol `[PROPOSED]` (targets: REQUIREMENTS PF-1..9; nothing measured yet)
- **Statistic:** ≥30 runs per metric; report p50 and p95; pass = p95 ≤ target. Warm and cold-start results reported separately.
- **Environments:** (a) hosted production build, (b) local `next start`. Record region, device, browser, date; no results quoted without these.
- **Network profile:** unthrottled office/home broadband and one throttled mobile profile (e.g. DevTools "Fast 4G"-class); the profile used must be recorded `[exact preset unverified]`.
- **Internal vs external:** API timing split into our server time (server timing header/logs) vs external (AI provider call, tile fetch). PF-2/3/4/6 are internal; PF-5 is end-to-end with the provider portion reported separately; PF-9 excludes tile/basemap fetch.
- **Representative seed payload (simulated):** 1 incident, 5 alerts, 20 shelters, 50 help requests, 20 damage reports, 20 needs, 15 pledges, 4 demo users. Planner context ≤ 30 records `[PROPOSED]`. Help-request body ≈ 1 KB text, no attachments.
- **Method:** Playwright for UI timings (alert propagation: timestamp at publish vs first render on citizen session; offline save/sync: network toggled via context offline); scripted HTTP loop for API timings; Lighthouse-style load check for PF-1. AI timeout/fallback tested by forcing: missing key, 429, timeout, offline.
- Results go in a dated table in `docs/PERF_RESULTS.md` (created when first measured). Until then: **no performance claim**.

## Deployment checks
Hosted URL reachable; 4 demo accounts log in; simulated banner visible; no secret in client bundle; local backup runs from clean checkout using README steps; env var table complete.

## Phase 6 recorded results (2026-12-02, Windows, Node 24.20.0, pnpm 9.15.9)
| Check | Command | Result |
|---|---|---|
| Lockfile / types / lint / format | `pnpm install --frozen-lockfile`, `typecheck`, `lint`, `format:check` | all exit 0 |
| Unit + component + DB | `pnpm test` | exit 0; 14 files, **209 tests** |
| DB security (restricted identities, PGlite, migrations 0001–0008) | `tests/db/*` | **67 tests**: 33 prior RLS + 34 new `auth.test.ts` (signup creates citizen only and ignores metadata; no self role/status/grant change; no profile/membership/audit writes; access-request rules; approval authority matrix incl. self, member, other agency, responder; atomic approve; suspended/pending/revoked denial; org-scoped memberships/audit; donor-role limits; audit content without secrets; anon lockout) |
| Redirect + permission + validation unit tests | `tests/unit/auth-*.test.ts` | pass (26 redirect cases, permission map vs RBAC, registration cannot select staff roles, rate limiter) |
| Build | `NEXT_PUBLIC_DEMO_MODE=false pnpm build` and `=true pnpm build` | both exit 0 (55 routes) |
| Browser, real mode | `E2E_AUTH_MODE=real playwright test tests/e2e/auth.spec.ts` (server on :3200) | **38 passed, 10 skipped** (live-credential tests); covers signed-out redirect for 9 portal/account paths, stale-cookie session-expired, unsafe `next` ignored, password toggle/keyboard/focus, registration/forgot validation, callback failure safety, auth pages overflow/h1 (desktop + mobile) |
| Browser, demo mode | `playwright test` (server on :3100) | 3 consecutive runs: **44 passed, 50 skipped** (real-mode specs); one keyboard-test flake before it was made wait for hydration |
| Screenshots | `pnpm capture:prototype` | 35 pages, 0 console errors, no overflow |
| Secret scan | `.next/static` for `SERVICE_ROLE`, `GEMINI`, `sb_secret_`, `DEMO_PASSWORD`, `service_role` | 0 matches |
**Live run against floodshield-dev (after applying 0007/0008 with approval and re-seeding):** `pnpm verify:live` per-role visibility as expected; all 8 live sign-in tests + the generic wrong-credential test pass (the in-memory sign-in limiter correctly blocked early repeated runs with "Too many attempts"; a test-helper race was fixed). **Skipped / not run:** email verification and password reset delivery; hosted session expiry; axe/screen readers; non-Chromium browsers. Existing-test changes made for the hardened privileges: updates/deletes on `audit_events` and role updates on `profiles` now fail with *permission denied* (stricter than the earlier zero-row result), organizations count includes the new test agency.

## Phase 11 security tests
`tests/db/security-catalog.test.ts` (RLS, anon, search_path, grants, policies), `tests/ai/planner-route.test.ts` (route auth/origin/size/schema/rate limit), `tests/unit/frontend-security.test.ts` (CSP/HSTS, banner text), plus AI abuse-control and Gemini-schema tests. Live Gemini smoke: `tests/ai/live-smoke.test.ts` (skipped unless `RUN_LIVE_AI=1`). Results: `docs/security/SECURITY_TEST_RESULTS.md`.

## Map tests (Phase 10.1)
`tests/unit/maps-geo.test.ts`, `tests/db/map-coordinates.test.ts`, `tests/e2e/maps.spec.ts` (desktop + mobile; screenshots to `design/screenshots/maps/`). See `MAP_VERIFICATION.md`.

## Competition demo run (2026-12-03)
Real-mode browser run via `video/scripts/record-demo.ts` (results `video/raw/results.json`, report `docs/DEMO_TEST_REPORT.md`): see video/raw/results.json for the latest counts (earlier: 25 PASS, 4 FAIL, 3 BLOCKED), incl. 4 signed-out redirects, 7 wrong-portal denials, full request→verify→assign→accept→complete chain; FAIL: shelter finder, alert draft page, gov rescue page; BLOCKED: full map workspace, tablet, logout. After the permission fix `pnpm test` = 372 passed, 2 skipped (DB tests flaked on hook timeout when the machine was loaded; re-run passed).
