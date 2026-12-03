# Deployment Architecture
Status: ADR-0008 (Vercel + hosted Supabase) and ADR-0012 (backup tiers) **Accepted**; details `[PROPOSED]`. Current reality: Supabase dev project `floodshield-dev` exists with migrations 0001/0002 + seed applied; **no Vercel project, no deployment**. Costs below are estimates with assumptions, not quotes.

## 1. Environments
| Env | Frontend | DB/Auth | AI | Data |
|---|---|---|---|---|
| Local dev | `pnpm dev` | hosted `floodshield-dev` (tier 2) or local mock/Docker (tier 3) | rules only, or key in `.env.local` | synthetic |
| Hosted demo | Vercel (Hobby for non-commercial hackathon `[VERIFIED terms]`; Pro if commercial) | hosted Supabase **demo** project (separate from dev once stable) `[PROPOSED]` | Gemini key as Vercel env var (server) or unset → fallback | synthetic |
| Backup | `next start` locally; or recorded video | per ADR-0012 tiers | rules | synthetic |

## 2. Environment variables
Single table in `README.md`. Strategy: `.env.example` (no secrets) committed; `.env.local` local; Vercel env vars per environment (Production/Preview); `NEXT_PUBLIC_*` only URL + publishable key; `SUPABASE_SERVICE_ROLE_KEY` is **not** set in Vercel unless the server audit/planner-run writer needs it (decide in Phase 3; if so, scoped to server only). Boot validation in `lib/env.ts`; app shows setup notice if unconfigured (built).

## 3. Migration & seed strategy
- SQL migrations in `supabase/migrations`, forward-only, numbered. Flow: write → PGlite RLS tests pass → apply to dev via Supabase MCP/CLI → record in HANDOFF. CLI/Docker not installed; MCP `apply_migration` used so far.
- `seed.sql` (idempotent) + `seed-users.ts` (accounts) + planned `reset-fixtures.ts` (delete/re-insert `simulated=true` rows, reproducible UUIDs) → same baseline in every tier (FR-12/NFR-2).
- Demo accounts: `citizen@`, `government@`, `ngo@`, `donor@demo.floodshield.test`; password from `DEMO_PASSWORD` env, never in repo; documented in README. **Blocker now:** `seed:users` fails with Invalid API key (service-role key in `.env.local` rejected).
- Simulated scenario: "Riverbend Flood" incident, affected areas GeoJSON, 5 alerts, 20 shelters, 50 requests, 20 damage reports, 20 needs, 15 pledges (PF workload, TESTING) — all labeled simulated.

## 4. Build & release pipeline `[PROPOSED]`
Git → (GitHub optional; `gh` not installed) → Vercel Git integration or `vercel` CLI. Gate before deploy: `pnpm typecheck && lint && test && build`, bundle secret grep. Preview deployments use the demo Supabase project, never real data. Rollback: Vercel instant rollback `[UNVERIFIED]`/redeploy previous commit.

## 5. Logging & monitoring
Server logs via Vercel runtime logs; structured `console.error` with `requestId`; no PII/keys. Error monitoring: Vercel logs + Supabase advisors/logs for MVP; no third-party APM. `/api/health` for smoke checks. Supabase advisor run after each migration (done for 0001/0002).

## 6. Backup & recovery
Data is synthetic and reproducible from `seed.sql` + scripts → recovery = rerun seed/reset. Supabase free plan has no point-in-time recovery `[UNVERIFIED]`; do not rely on it. **Free projects pause after ~1 week of low activity `[VERIFIED]`** → pre-demo warm-up check (ping + login) and restore if paused (MCP `restore_project` exists).

## 7. Local demonstration fallback (ADR-0012)
1. Hosted app + DB. 2. `next start` locally → hosted DB. 3. Fully offline: **mode undecided** — (a) local Supabase via Docker (not installed; heavy) or (b) mock backend (SQLite/JSON + stub auth) behind the same data-access interface; recommendation `[PROPOSED ADR-0020]`: (b) only if demo venue has no internet, otherwise skip. 4. Recorded video. Smoke checklist in `TESTING.md` §Deployment.

## 8. Cost estimate (assumptions; ranges, not verified quotes)
| Item | Demo-period assumption | Est. |
|---|---|---|
| Vercel | Hobby, non-commercial hackathon, low traffic | $0 (if commercial use: Pro, price `[UNVERIFIED]`) |
| Supabase | Free plan: 500 MB DB, 2 active projects `[VERIFIED]`; synthetic data ≪ 500 MB | $0; Pro if no-pause needed `[price UNVERIFIED]` |
| Gemini | Free tier for dev, caps per project; paid if exceeded; ≤ planner daily budget × small context (≤ 30 records) | $0 on free tier; paid cost `[UNVERIFIED — depends on chosen model]` |
| Domain | Optional | $0 (use `*.vercel.app`) |
| Tiles | Blank/bundled basemap | $0 |
Total expected for a short hackathon demo: **$0 on free tiers**, with the stated pause/quota/commercial-use risks (RISK_REGISTER R-17).

## 9. Not done
No Vercel project, no deployment, no env vars set remotely, no perf or quota measurement.
