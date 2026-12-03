# Prototype Guide
## Run
```powershell
pnpm install
pnpm dev                 # http://localhost:3000/prototype
```
Production-like (what was tested): `pnpm build` then `pnpm exec next start -p 3100`. Needs no `.env.local` and no Supabase: prototype routes never call a backend.

## Use
Open `/prototype`, pick a portal. Data is shared between portals in the same browser (localStorage key `fs-proto-v1`): submit a help request as a citizen, then open Government → Reports. Header toggle "Online/Offline (simulated)" drives the offline flows; Offline Queue has switches for server error/conflict. Settings → "Reset prototype data" restores the scenario.
Scenario: fictional "Riverbend" flood, incident INC-004, 6 alerts, 6 shelters, 12 requests, 6 damage reports, 5 needs, 4 assignments; scenario clock fixed at 2 Dec 09:00.

## What is simulated (never real)
Server acknowledgment, sync failures/conflicts, AI planner output, rescue-team status updates, notifications, analytics trend series, shelter distances, map geometry. Nothing leaves the browser.

## Verify
```powershell
pnpm typecheck; pnpm lint; pnpm test            # 55 unit/RLS tests
pnpm build
pnpm exec next start -p 3100                    # in another terminal
pnpm capture:prototype                          # screenshots + overflow/console checks (5 widths)
$env:E2E_BASE_URL="http://localhost:3100"; pnpm exec playwright test tests/e2e/prototype.spec.ts --project=desktop
```
(First time: `pnpm exec playwright install chromium`.)

## Extending
Add a page: create `src/app/prototype/<portal>/<name>/page.tsx`, add it to `nav-config.ts`, reuse `PageHeader`/`Card`/`DataTable`. Add data: extend `data/types.ts` + `data/scenario.ts`; add an action in `store.ts` if it mutates. Do not import Supabase or `src/lib/auth` from prototype code.
For production, replace store reads with server queries and RLS-backed actions (see `docs/API_CONTRACTS.md`); the page structure, shell and components are intended to carry over. Rescue/NGO and Donor portals reuse shell, tokens, DataTable and status components.
