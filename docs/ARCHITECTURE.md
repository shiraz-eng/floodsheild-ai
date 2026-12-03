# Architecture
Status: **[PROPOSED]** pending user approval, except items citing an Accepted ADR. Requirement IDs: `REQUIREMENTS.md`. Decisions: `DECISIONS.md`. Facts marked `[VERIFIED 2026-12-02]` came from vendor docs/search results read that day; `[UNVERIFIED]` means assumed. Design validation only: nothing here has been run as an application feature.

## 1. Shape: modular monolith (ADR-0003/0004, no microservices)
One Next.js 16 app (UI + server logic) + one Supabase project (Postgres, Auth, RLS). Postgres is the single source of truth; RLS is the real authorization boundary, server code is the second.

```mermaid
flowchart LR
  subgraph Browser
    UI[React UI / role dashboards]
    SW[Service worker + PWA shell]
    IDB[(IndexedDB: outbox + cache)]
  end
  subgraph Vercel[Next.js 16 on Vercel]
    RSC[Server Components + Server Actions]
    API[Route handlers: sync, planner]
    PROXY[proxy.ts: session refresh]
    MOD[Domain modules]
  end
  subgraph Supabase
    AUTH[Auth]
    PG[(Postgres + RLS)]
  end
  AI[(Gemini API)]
  UI --> RSC
  UI --> IDB --> API
  SW --- UI
  RSC --> MOD --> PG
  API --> MOD
  PROXY --> AUTH
  MOD -->|server key only| AI
  MOD -->|fallback if unavailable| RB[Rule-based planner]
```

## 2. Stack validation
| Layer | Choice | Status | Why / alternative / limits |
|---|---|---|---|
| App | Next.js 16 + TS + Tailwind 4 | Accepted ADR-0003 | One codebase, server-side secrets. `cacheComponents` is on: runtime data must sit under `<Suspense>`; `proxy.ts` replaces middleware (built and checked). Alt: Vite SPA + edge function |
| UI kit | shadcn/ui (copy-in components on Radix + Tailwind) | **Proposed ADR-0016** | Accessible primitives (NFR-1), no runtime dependency lock-in. Not installed; can be skipped for hand-written components if time is short |
| DB/Auth | Supabase Postgres + Auth + RLS | Accepted ADR-0004 | Free plan `[VERIFIED]`: 500 MB DB/project, 2 active projects, project **paused after ~1 week of low activity** (affects demo readiness → keep-alive/warm-up check). Alt: SQLite mock (ADR-0012 tier 3) |
| AI | Gemini behind `AIProvider` | Accepted ADR-0005; **model `[UNRESOLVED]`** | Free tier + paid tier exist; per-project limits; preview models have tighter limits `[VERIFIED]`. Exact model names, prices and quotas `[UNVERIFIED]` — check `ai.google.dev` pricing/rate-limits before Phase 6 adapter |
| Offline | Dexie (IndexedDB) + service worker | Accepted ADR-0006 | Explicit state machine; see `OFFLINE_ARCHITECTURE.md` |
| Map | Leaflet + static GeoJSON | Accepted ADR-0007 | OSM public tile server forbids bulk/offline download and heavy use `[VERIFIED]`; basemap choice **Proposed ADR-0021** (blank/bundled basemap default, tile provider optional) |
| Hosting | Vercel + hosted Supabase | Accepted ADR-0008 | **Vercel Hobby is personal/non-commercial only `[VERIFIED]`**: acceptable for a hackathon demo only if the project is non-commercial; otherwise Pro is required (price `[UNVERIFIED]`) |
| Tests | Vitest + Playwright (+ PGlite for RLS) | Accepted ADR-0011 | |

## 3. Modules and boundaries
Each module owns its tables, zod schemas, server functions and UI; modules call each other only through exported functions, never each other's tables.

| Module | Owns (tables) | Main reqs |
|---|---|---|
| `identity` | profiles, organizations, memberships | FR-1, FR-12, TS-5 |
| `incidents` | incidents, affected_areas | FR-1, FR-8 |
| `alerts` | alerts | FR-2 |
| `requests` | help_requests, rescue_assignments | FR-3, FR-4a, FR-9 |
| `shelters` | shelters, resources | FR-3, FR-4a/b, FR-11 |
| `needs` | needs, pledges, distributions | FR-5 |
| `recovery` | damage_reports, assistance_updates | FR-10a–e |
| `planner` | planner_runs | FR-6, NFR-8/9 |
| `sync` | (client outbox; server idempotency on entity tables) | FR-7, OF-1..4 |
| `audit` | audit_events | TS-2, TS-5 |

## 4. Repository structure (extends what exists)
```
src/
  app/                 routes: (public) login, (app)/[role]/..., api/sync, api/planner
  modules/<name>/      schema.ts (zod) · queries.ts · actions.ts · components/
  components/          shared: SimulatedBanner, StatusBadge, ContentClassTag, FreshnessStamp
  lib/                 supabase/{server,proxy,browser}.ts · env.ts · roles.ts · auth.ts · errors.ts · idempotency.ts
  lib/ai/              provider.ts (interface) · gemini.ts · rules.ts · context.ts · validate.ts
  lib/offline/         db.ts (Dexie) · outbox.ts · sync-client.ts
supabase/migrations/   0001, 0002 (applied) · 0003+ planned
supabase/seed.sql      simulated scenario
scripts/               seed-users.ts · reset-fixtures.ts (planned)
tests/{unit,db,api,e2e}/
```
Existing files stay as built (`src/lib/*`, `src/proxy.ts`, role pages). Module folders are created when a phase needs them, not up front.

## 5. Patterns
- **Reads:** Server Components query via the user-scoped Supabase SSR client (RLS applies); runtime data wrapped in `<Suspense>` with skeleton/fallback (TS-7).
- **Writes:** Server Actions for forms (zod-validated, return typed result); route handlers only where a non-form client needs HTTP (offline sync, planner).
- **No global client store.** Server state is re-fetched (`router.refresh`/revalidation); local UI state via React; Dexie only for outbox and cached read-only snapshots with `fetchedAt`.
- **Service-role key** is used only in scripts and a tiny `lib/supabase/admin.ts` for audit writes and AI-run records; never imported by client code (lint rule `[PROPOSED]`).
- **Content classes** are separate components and data columns: `OfficialAlert`, `AiGuidance`, `UserReport` (TS-1); `SimulatedBanner` + per-record `simulated` flag (TS-3).

## 6. Cross-dashboard communication
All four dashboards read/write the same incident-scoped rows; there is no dashboard-to-dashboard messaging. State changes propagate through Postgres.
- MVP baseline: revalidate on navigation + 5–10 s polling for alert/request panels `[PROPOSED]` (meets PF-3 ≤ 5 s only if polling ≤ ~2 s or Realtime; **choose Realtime vs polling at Phase 3 — ADR-0017 Proposed**; Realtime respects RLS but its limits are `[UNVERIFIED]`, docs lookup failed offline during this session).
- Incident context: one `incident_id` selected server-side (single active incident in MVP) and shown in every dashboard header.

## 7. Configuration
Env table lives in `README.md` (single source). Adds planned vars: `AI_PROVIDER` (`gemini`|`rules`), `GEMINI_MODEL` (no default until verified), `PLANNER_TIMEOUT_MS` (12000), `PLANNER_DAILY_BUDGET` (calls/day cap). Validation at boot in `lib/env.ts`; secrets never `NEXT_PUBLIC_`.

## 8. Third-party dependencies and limits
Supabase (free-plan caps/pausing `[VERIFIED]`), Vercel (Hobby non-commercial `[VERIFIED]`; numeric limits `[UNVERIFIED]`), Gemini (limits per project; model/prices `[UNVERIFIED]`), OSM tiles (policy `[VERIFIED]`), npm packages already installed. No other integrations.

## 9. Requirement coverage (design level)
| ID | Where designed |
|---|---|
| FR-1, FR-12 | §3 identity/incidents; DEPLOYMENT (demo accounts) |
| FR-2 | alerts module; WORKFLOWS §1; API alerts |
| FR-3, FR-9 | requests/shelters; WORKFLOWS §2; status model in DATABASE_SCHEMA |
| FR-4a/b, FR-11 | requests/shelters/resources; WORKFLOWS §3–4 |
| FR-5 | needs; WORKFLOWS §5 |
| FR-6, NFR-8/9 | AI_ARCHITECTURE |
| FR-7, OF-1..4 | OFFLINE_ARCHITECTURE; WORKFLOWS §8 |
| FR-8 | incidents/affected_areas; map module (Phase 7), basemap ADR-0021 |
| FR-10a–e | recovery/needs; WORKFLOWS §6 |
| TS-1..7 | §5 content classes; RBAC_MATRIX; SECURITY_ARCHITECTURE |
| NFR-1/6 | shadcn/Radix primitives, responsive checks in TESTING |
| NFR-7 | DEPLOYMENT_ARCHITECTURE |
| PF-1..9 | TESTING (protocol), AI/OFFLINE docs for budgets |

## Maps (Phase 10.1)
Real Pakistan Leaflet maps with OSM tiles and bundled HDX boundaries; see `MAP_ARCHITECTURE.md`, `MAP_DATA_SOURCES.md`, `MAP_LAYER_SPECIFICATION.md`, ADR-0035. Real-mode map data flows server component → RLS client → validated serializable props → client map.
