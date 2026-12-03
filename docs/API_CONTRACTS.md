# API Contracts
Status: **[PROPOSED]**. Only `/api/sync/*` and `/api/planner` are HTTP route handlers (needed by the offline client and fetch-based planner UI). Everything else is a **Server Action** with the same schema and rules, called from forms; the module `schema.ts` zod types are shared by both. Roles/RLS: `RBAC_MATRIX.md`; tables: `DATABASE_SCHEMA.md`.

## 1. Conventions
- **Base:** `/api/...` JSON, UTF-8. Auth: Supabase session cookie (SSR); no API keys from browser to our API besides the cookie.
- **Validation:** zod at the boundary; unknown fields rejected; strings trimmed and length-capped (title ≤ 120, description ≤ 2000, contact ≤ 200).
- **Errors:** `{ "error": { "code": "VALIDATION|UNAUTHENTICATED|FORBIDDEN|NOT_FOUND|CONFLICT|RATE_LIMITED|UNAVAILABLE|INTERNAL", "message": "...", "details"?: [...] , "requestId": "..." } }`. Status: 400 validation, 401, 403, 404, 409 conflict/duplicate-with-different-body, 422 state-transition not allowed, 429 + `Retry-After`, 503 dependency down. No stack traces or SQL in responses.
- **Pagination:** cursor `?limit=25&cursor=<opaque>` (max 100); response `{ items, nextCursor }`. Ordered by `(created_at desc, id)`.
- **Idempotency:** creating help requests, damage reports (and sync batches) requires `Idempotency-Key` (client UUID, = DB `idempotency_key`). Same key + same body → returns original record `200` with `duplicate:true`; same key + different body → `409`.
- **Rate limits** `[PROPOSED]` (store: in-memory per instance for demo; shared store is a **Proposed ADR-0019**): auth 10/min/IP; create endpoints 30/min/user; planner 5/min/user and a daily project budget; sync 20 batches/min/user.
- **Audit:** column "Audit" = writes an `audit_events` row. PII (`contact_info`) never logged.
- **Simulated:** every response row includes `simulated: true`; clients must render the label (TS-3).
- **Freshness:** list responses include `asOf` (server time) so UIs can show staleness (TS-6/TS-2).

## 2. Endpoints
Roles: C=citizen G=government N=rescue/NGO D=donor. "SA" = server action.

| Module | Method route / action | Purpose | Roles | Request → Response | Notes (idem/rate/audit) |
|---|---|---|---|---|---|
| auth | SA signIn / signOut | Session | all | `{email,password}` → redirect | rate 10/min/IP |
| incidents | GET `/api/incidents/active` | Active incident + areas | all | → `{incident, areas[]}` | |
| alerts | SA createAlert / updateAlert | Draft/edit | G | `{incidentId,title,body,location,source}` → alert | audit |
| alerts | SA publishAlert / withdrawAlert | Publish/withdraw | G | `{alertId}` → alert (`publishedAt`) | audit; 422 if not draft |
| alerts | SA verifyAlert | Set verification | G | `{alertId,status}` | audit |
| alerts | GET `/api/alerts?status=published` | List | all (draft: G) | → page | |
| requests | POST `/api/sync/requests` (and SA createRequest) | Submit help request | C | `{idempotencyKey,description,contactInfo?,clientCreatedAt}` → `{id,status:"received",receivedAt}` | **Idempotent**, rate, audit-lite |
| requests | GET `/api/requests` / `/api/requests/{id}` | List/get | C own, G, N | → request (+PII per role) | PII only to own/G/N |
| requests | SA setRequestStatus | under_review/assigned/resolved | N, G | `{id,status}` → request | 422 invalid transition; audit |
| requests | SA verifyRequest | Verification | G | `{id,status}` | audit |
| assignments | SA createAssignment | Assign org (human decision) | G | `{requestId,organizationId,note?}` | audit; planner cannot call |
| assignments | SA updateAssignment | accept/en_route/complete/decline | N(org) | `{id,status}` | audit |
| shelters | GET `/api/shelters` | List (citizens: verified only) | all | → page (`updatedAt`,`verified`) | availability shown only if verified+fresh |
| shelters | SA updateCapacity | Capacity/occupancy | N(org), G | `{id,capacity,occupancy}` | check occ ≤ cap; audit |
| shelters | SA verifyShelter | Verify | G | `{id,status}` | audit |
| resources | SA create/update/listResources | Org resources | N(org), G read | `{kind,label,quantity,status}` | |
| recovery | POST `/api/sync/damage-reports` (+SA) | Damage report | C, N | `{idempotencyKey,category,description,location,areaId?}` | Idempotent |
| recovery | SA createNeedFromReport | Assess → need | N | `{reportId,type:"recovery",title,description,area}` → need | audit |
| needs | GET `/api/needs` | List (donor/citizen: verified) | all | → page | de-identified |
| needs | SA verifyNeed | Verify need | G | `{id,status}` | audit |
| needs | SA addAssistanceUpdate | Advance status | N | `{needId,status,note}` | forward-only; audit |
| pledges | SA createPledge | Pledge | D | `{needId,amountLabel}` | 422 if need unverified; audit |
| pledges | GET `/api/pledges` | Own pledges + trace | D own, G, N | → page with need + distribution status | |
| distributions | SA createDistribution / update | Record delivery | N(org) | `{needId,pledgeId?,quantityLabel,status}` | audit |
| planner | POST `/api/planner` | Generate plan | all (role view) | `{incidentId}` → `PlannerOutput` (see `AI_ARCHITECTURE.md`) | rate+budget; audit; ≤ 15 s |
| sync | POST `/api/sync/batch` | Flush outbox | C, N | `{items:[{type,idempotencyKey,payload,clientCreatedAt}]}` → `{results:[{key,state:"received"|"duplicate"|"rejected"|"conflict",id?,reason?}]}` | per-item result; partial success OK |
| health | GET `/api/health` | Smoke check (no data) | public | `{ok:true, simulated:true}` | for deployment smoke test |

## 3. Data-minimization rules
- Donor/citizen list endpoints select explicit columns (no `select *`) from de-identified views/columns.
- `contact_info` returned only to the owner, government, and NGO users with an assignment; never in lists for others.
- Planner endpoints return citizen-safe content for citizens (no other users' data).

## 4. Contract tests (see `TESTING.md`)
Each row above gets: happy path, validation failure, wrong-role 403, unauthenticated 401, and (where marked) idempotent replay + invalid transition 422. Schemas generated from the same zod types to avoid drift.
