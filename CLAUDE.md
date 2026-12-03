# FloodShield AI

Flood-response coordination platform (citizens, government, rescue/NGO, donors) with a signature **AI Flood Action Planner**. Phase 6 auth built: real mode = Supabase sessions + server/RLS authorization (migrations 0007/0008 applied to the dev project); demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) = synthetic portals, no real permissions. Stack approved (ADR-0003..0007, 0010, 0011, 0028..0030); AI provider and hosting still open.

## Read first (on demand, not all at once)
- `HANDOFF.md` — current state and next step (read at session start)
- `docs/PROJECT_CONTEXT.md` — domain, roles, workflow, trust rules
- `docs/REQUIREMENTS.md` — requirement IDs (FR/NFR/TS)
- `docs/DECISIONS.md` — ADRs; check status before assuming any technology
- `docs/ROADMAP.md`, `docs/TESTING.md`, `docs/TOOLING.md`
- App foundation: `docs/APPLICATION_FOUNDATION.md` (structure, demo vs production boundary, conventions), `docs/DEVELOPMENT_SETUP.md`. Portals: `/citizen`, `/government` (+ deferred `/rescue`, `/donor`). Demo data code (`src/data/demo/`) must not import Supabase/auth; `server-env.ts`/`supabase/admin.ts` are server-only.
- AI Planner (Phase 8): `docs/AI_PLANNER.md`, `AI_SAFETY.md`, `AI_EVALUATION.md`; code in `src/lib/ai/` (advisory only, no write path, no Gemini adapter yet).
- Security audit (Phase 11): `docs/security/` (register, threat model, checklist); catalog tests in `tests/db/security-catalog.test.ts`.
- Auth: `docs/AUTHENTICATION.md`, `docs/AUTHORIZATION.md`. Authorize with `src/lib/auth/authorize.ts` (never client state, `user_metadata`, or the proxy). Roles/status change only via the approval functions or the service-role seed.
- UI design docs: `docs/design/` (page inventory, route map, components, verification report).
- Architecture (approved 2026-12-02; tunable values still proposed): `docs/ARCHITECTURE.md` → `DATABASE_SCHEMA`, `RBAC_MATRIX`, `API_CONTRACTS`, `WORKFLOWS`, `AI_ARCHITECTURE`, `OFFLINE_ARCHITECTURE`, `SECURITY_ARCHITECTURE`, `DEPLOYMENT_ARCHITECTURE`. Read only the one relevant to the task.
- Source of truth: `docs/source/FloodShield_AI_Concept_Brief.pdf`

## Non-negotiables
- Use only Accepted-ADR technology; scaffolding starts in Phase 2 on user go-ahead. Provider/hosting choices need an ADR.
- Simulated data is always labeled simulated; never present it as live/real-time.
- Official warnings, AI guidance and user reports must be visually and structurally distinct.
- AI is advisory; dispatch/emergency decisions need human authorization.
- Offline items never show "received" until delivery is confirmed.
- No real personal data, secrets or `.env` in the repo.
- Don't fabricate details or test results; mark unknowns `[UNRESOLVED]` and proposals `[PROPOSED]`.

## Commands
`pnpm dev` · `pnpm typecheck` · `pnpm lint` · `pnpm format:check` · `pnpm test` · `pnpm build` · `pnpm check` · `pnpm test:e2e` (needs a build with `NEXT_PUBLIC_DEMO_MODE=true` + `next start`). Next.js 16: read `node_modules/next/dist/docs/` before using Next APIs (e.g. `proxy.ts`, Cache Components → wrap runtime data in `<Suspense>`).

## Workflow
- Small, targeted reads; no subagents unless clearly needed.
- Don't duplicate content across docs — link to the requirement/ADR ID.
- Before finishing a session: update `HANDOFF.md`.
- Commit only when asked. Don't push.
- Detailed rules live in `.claude/rules/` (path-scoped where possible).

## Maps (Phase 10.1)
Map code: `src/components/maps/`, `src/features/maps/`, `src/lib/maps/`. Docs `docs/MAP_*.md`, ADR-0035. Never put private request coordinates on shared maps or send coordinates to the AI; zones are simulated and must be labelled. Migration 0011 is local only until approved.
