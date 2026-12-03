# Core dashboards (Phase 7) — status PARTIAL
Real mode uses database-backed server components + server actions; demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) keeps the synthetic demo store (`demo-page.tsx` beside each `page.tsx`). Migration `0009_domain_workflows.sql` (applied to floodshield-dev 2026-12-02) holds the state machines; see `DATABASE_SCHEMA.md`, `RBAC_MATRIX.md`, ADR-0031..0033 for the auth model.

## Pattern
`page.tsx` → `Switch` (`src/features/live/shell.tsx`: demo view or Suspense + real view) → service in `src/services/production/*` (RLS client, zod, `mapDbError` allow-list) → SQL function for every state change. Server actions: session → app permission (`permissions.ts`) → service; the database re-checks role/org/status. Redirect targets pass `safeNext()`; errors travel as short messages.

## Workflow coverage
| Workflow | Built (real mode) | Not built |
|---|---|---|
| A Alerts | gov draft/publish (authorization checkbox)/withdraw; citizen list+detail; notifications to approved accounts | alert edit UI, expiry job, shelter links |
| B Help request → verification | citizen submit (idempotent, "received" after DB confirm), my requests + timeline; gov list, verify/clarify/reject | attachments (deferred), citizen reply to clarification |
| C Rescue | gov assign verified request (human authorization); responder accept/decline/en route/complete, field reports; contact data only after acceptance | map/route, reassignment UI beyond re-assign form |
| D Shelters/resources | responder occupancy update, gov verification, freshness rule; resources create/allocate (row lock, no over-allocation) | shelter create/edit, release-allocation UI, capacity history view |
| E Donors | verified needs, pledge/withdraw, pledged vs delivered separated; responder records distributions and confirms delivery | donor impact page, distribution tracking per pledge UI |
| F Recovery | damage-report verification and need progress notify the reporter (DB triggers) | recovery pages (`/citizen/recovery`, `/government/recovery`, `/government/relief`) still demo-only |
Also: notifications pages (polling ~15 s, no Realtime), government incident update, audit log, analytics counts from authorized rows.

## Known limits
Polling is not live push. Concurrency of allocation is verified only as sequential saturation under a row lock (single-connection test DB). `src/types/database.ts` is not regenerated (services use the untyped client). `scripts/seed-scenario.ts` exists but has not been run. No browser/live verification of the real-mode pages has been done. Government cannot yet update shelter occupancy (responder permission only).
