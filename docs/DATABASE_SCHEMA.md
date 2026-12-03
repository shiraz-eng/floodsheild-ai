# Database Schema
Status: **[PROPOSED]** target design. "Applied" = exists on hosted dev project `floodshield-dev` (migrations 0001, 0002). "Planned" = designed only, **not executed**. Every table carries `simulated boolean not null default true` (TS-3); omitted from lists below for brevity. All timestamps `timestamptz`. IDs `uuid default gen_random_uuid()`.

## 1. Consolidation decisions
| Candidate | Decision |
|---|---|
| Users & profiles | `profiles` (applied), 1:1 with `auth.users` |
| Roles & permissions | `profiles.role` enum (single role per user, MVP). No permissions table: matrix lives in RLS + `RBAC_MATRIX.md` |
| Organizations & memberships | New `organizations`, `memberships` (planned 0003). Needed to separate org vs individual scope (NGO assignments) |
| Incidents & affected areas | `incidents` (applied) + `affected_areas` (planned; GeoJSON polygon per area, also used for "own area" reads) |
| Alerts, citizen reports, help requests | `alerts`, `help_requests` (applied). "Citizen report" = help request or damage report; no extra table |
| Verification records | **Merged**: `verification_status` + `verified_by` + `verified_at` columns on verifiable tables, history in `audit_events` |
| Rescue assignments | New `rescue_assignments` (planned) |
| Shelters & capacity | `shelters` (applied) |
| Volunteers & resources | **Merged** into `resources` (`kind` = volunteer/vehicle/supply; planned) |
| Relief distribution | New `distributions` (planned) |
| Damage & recovery reports | `damage_reports` + `assistance_updates` (applied) |
| Verified assistance needs | `needs` (applied; `type` relief/recovery) |
| Donor pledges | `pledges` (applied) |
| AI planner records | New `planner_runs` (planned) |
| Synchronization metadata | **Merged**: `idempotency_key` (applied) + `client_created_at`, `received_at` columns (planned). No separate sync table; client outbox lives in IndexedDB |
| Audit events | New `audit_events` (planned) |

## 2. ERD
```mermaid
erDiagram
  profiles ||--o{ memberships : has
  organizations ||--o{ memberships : has
  incidents ||--o{ affected_areas : covers
  incidents ||--o{ alerts : has
  incidents ||--o{ shelters : has
  incidents ||--o{ help_requests : has
  incidents ||--o{ damage_reports : has
  incidents ||--o{ needs : has
  incidents ||--o{ planner_runs : has
  profiles ||--o{ help_requests : submits
  profiles ||--o{ damage_reports : submits
  help_requests ||--o{ rescue_assignments : "assigned via"
  organizations ||--o{ rescue_assignments : handles
  organizations ||--o{ shelters : manages
  organizations ||--o{ resources : owns
  damage_reports ||--o| needs : "assessed into"
  needs ||--o{ pledges : receives
  profiles ||--o{ pledges : makes
  needs ||--o{ distributions : fulfilled_by
  pledges ||--o{ distributions : "traced to"
  needs ||--o{ assistance_updates : tracks
  profiles ||--o{ audit_events : acts
```

## 3. Entities
Legend: PK, FK→, NN=not null. `status` transitions are enforced by a transition check in server code **and** a DB trigger/CHECK where cheap `[PROPOSED]`.

### profiles (applied)
Purpose: identity + role. Fields: `id` PK FK→auth.users (cascade), `role app_role` NN, `display_name` NN. Access: self-read; role **never** user-updatable (no UPDATE policy). Retention: delete with auth user.

### organizations (planned 0003)
`id`, `name` NN, `kind` enum(`government_agency`,`rescue_team`,`ngo`) NN. Unique `(name)`. Read: members; gov read all.
### memberships (planned 0003)
`profile_id` FK→profiles, `organization_id` FK→organizations, `org_role` enum(`member`,`coordinator`) default `member`; PK `(profile_id, organization_id)`. Written only by service role/seed. Index `(organization_id)`.

### incidents (applied) / affected_areas (planned)
incidents: `name` NN; planned add `status` enum(`active`,`closed`) default `active`, `started_at`. affected_areas: `incident_id` FK, `name` NN, `geojson jsonb` NN (simulated polygon), `severity` enum(`low`,`moderate`,`high`) , index `(incident_id)`. Read: all authenticated.

### alerts (applied)
Fields: `incident_id` FK NN, `title`,`body`,`location`,`source` NN, `status` check(draft|published|withdrawn), `verification_status`, `published_at`, `updated_at`, `created_by` FK→profiles. Planned add: `verified_by`, `verified_at`, `affected_area_id` FK null. Transitions: draft→published→withdrawn; edit after publish sets `updated_at` and writes audit event. Write: government only. Index `(incident_id, status, published_at desc)`. Retention: keep (public record).

### help_requests (applied)
Fields: `requester_id` FK NN, `idempotency_key` NN, `description` NN, `contact_info` (PII), `status request_status` default `received`, `verification_status`, timestamps. **Unique `(requester_id, idempotency_key)`** (duplicate prevention, OF-3). Planned add: `client_created_at`, `received_at default now()`, `area_id` FK null, `verified_by/at`. Status flow (server-owned values): `received → under_review → verified → assigned → resolved` (`pending` exists in enum for server-side queue only; client-side "saved/pending sync" are **never** stored server-side). Who moves it: NGO→under_review; gov/NGO→verified (verification_status itself gov-only); NGO→assigned/resolved. Access: requester own; gov/NGO all (NGO narrowed to org-assigned in 0006). Index `(incident_id,status)`, `(requester_id)`. Retention: PII cleared (contact_info nulled) N days after resolved `[PROPOSED: 30, unresolved]`.

### rescue_assignments (planned 0004)
`id`, `help_request_id` FK NN, `organization_id` FK NN, `assigned_by` FK→profiles NN (human, TS-4), `status` enum(`proposed`,`accepted`,`en_route`,`completed`,`declined`), `note`, timestamps. Unique `(help_request_id, organization_id) where status in ('proposed','accepted','en_route')`. Only gov inserts; org members update status. Indexes `(organization_id,status)`.

### shelters (applied)
Fields as built; planned add `organization_id` FK null, `verified_by/at`, `occupancy <= capacity` CHECK. Citizens/donors read verified only; availability shown only if `verification_status='verified'` and `updated_at` fresh (TS-6, freshness window `[PROPOSED: 6 h]`). NGO updates capacity (own org), gov verifies.

### resources (planned 0004)
`id`, `organization_id` FK NN, `kind` enum(`volunteer`,`vehicle`,`supply`) NN, `label` NN, `quantity int` check ≥0, `status` enum(`available`,`deployed`,`unavailable`), `updated_at`. No volunteer PII beyond a label (display name only). Access: org members + gov read; org members write.

### damage_reports (applied)
As built. Planned add: `received_at`, `client_created_at`, `area_id`, `verified_by/at`. Unique `(reporter_id, idempotency_key)`. Access: reporter own; gov/NGO read. Photos/files **excluded from MVP** (no upload surface).

### needs (applied)
De-identified: no requester fields. `type`, `title`,`description`,`area`, `source_report_id` FK→damage_reports null, `verification_status`, `assistance_status`. Planned add: `area_id`, `verified_by/at`, `created_by`. `assistance_status` flow: `reported→assessed→verified→assistance_planned→delivered` (forward-only; `verified` requires `verification_status='verified'`). Donor/citizen reads: verified only. Index `(incident_id,type,verification_status)`.

### pledges (applied)
`need_id` FK NN, `donor_id` FK NN, `amount_label` text (free text, no money). Insert only for verified needs (policy). Planned add: `status` enum(`pledged`,`acknowledged`,`fulfilled`,`withdrawn`) default `pledged`, `updated_at`. Index `(need_id)`, `(donor_id)`.

### distributions (planned 0004)
`id`, `need_id` FK NN, `pledge_id` FK null (traceability SM-4), `organization_id` FK NN, `quantity_label` NN, `delivered_at` null, `status` enum(`planned`,`in_transit`,`delivered`), `created_by`. NGO writes; donor reads rows linked to own pledges; gov reads all.

### assistance_updates (applied)
`need_id`, `status assistance_status`, `note`, `created_by`, `created_at`. Append-only (no update/delete policy). NGO inserts; read per policy (donors via pledged needs).

### planner_runs (planned 0005)
`id`, `incident_id` FK, `requested_by` FK, `role_view` app_role, `mode` enum(`ai`,`fallback`), `fallback_reason` enum(null,`no_key`,`timeout`,`rate_limit`,`provider_error`,`invalid_output`,`offline`), `provider` text, `model` text, `context_hash` text, `input_record_ids uuid[]`, `output jsonb` NN (validated schema), `latency_ms`, `created_at`. **No raw prompt with PII stored.** Access: requester own; gov all. Retention: 30 days `[PROPOSED]`.

### audit_events (planned 0005)
`id`, `actor_id` FK null, `action` text NN, `entity_type`, `entity_id`, `before jsonb`, `after jsonb`, `ip_hash` text null, `created_at`. Insert via server/triggers only; read: gov. Immutable (no update/delete policy). Logged: verification changes, alert publish/edit/withdraw, assignment changes, pledge create, role/membership changes, planner runs, sign-in failures `[PROPOSED]`. Never logs `contact_info`.

## 4. Migration order
| # | Content | State |
|---|---|---|
| 0001 | Types, 9 core tables, guard trigger, RLS | **Applied** |
| 0002 | Function hardening | **Applied** |
| 0003 | organizations, memberships, affected_areas; incidents.status; `is_member_of(org)` helper | **Applied to dev 2026-12-02** (PGlite-tested first) |
| 0004 | rescue_assignments, resources, distributions; shelters.organization_id; pledge status/withdraw | Applied to dev |
| 0005 | planner_runs, audit_events + `audit_change()` triggers (strip `contact_info`/`description`) | Applied to dev |
| 0006 | Sync columns, `verified_by/at` stamped by guard trigger, `profiles.home_area_id`, **RLS gap fixes** (see RBAC_MATRIX §4) | Applied to dev |
Deviations from the entity text above: `rescue_assignments` unique index is on `help_request_id` alone (one active assignment per request, stricter than the per-org wording); the audit trigger is attached to alerts, shelters, help_requests, damage_reports, needs, pledges, rescue_assignments, distributions; `memberships` writes are service-role only and are not audited yet.
Rules: forward-only SQL files in repo; apply to dev via MCP/CLI after PGlite tests pass; seed idempotent; fixtures reset script (planned) truncates only `simulated=true` rows.

## 5. Data retention summary `[PROPOSED]`
Demo data: synthetic, reset on demand. PII fields (`contact_info`): minimized, nulled after resolution window. Audit/planner logs: 30–90 days. Real personal data is never loaded (non-negotiable).

## 6. Phase 6 migrations (written and PGlite-tested 2026-12-02; **applied to floodshield-dev 2026-12-02 with approval**)
| # | Content |
|---|---|
| 0007 `auth_foundation` | enums `account_status`, `membership_status`, `access_request_status`; `profiles` + status/grant/timestamp columns, CHECK (staff role needs `role_granted_at`), name length CHECK; `memberships` + status/approval columns; `handle_new_user()` trigger on `auth.users` (always citizen); hardened `current_app_role()`, `is_member_of()`, `current_home_area()`; `is_gov_coordinator()`, `can_decide_access_request()`; table `access_requests` (+ prepare trigger snapshotting names, role/org-kind check, one open request per user+org); functions `approve_access_request`, `reject_access_request`, `withdraw_access_request`, `set_account_status`, `revoke_membership`, `choose_donor_role`, `list_requestable_organizations` |
| 0008 `auth_rls` | RLS + policies for `access_requests`; `profiles` self-update limited to `display_name`/`home_area_id` by column privileges; write privileges revoked from `authenticated` on tables without write policies; approved-account requirement added to alerts/incidents/areas and owner-readable tables; organization-scoped `memberships_read` and `audit_events` read; `audit_events.outcome`/`organization_id`; `audit_security_change()` triggers on profiles (role/status changes), memberships, access_requests |
Non-destructive (adds columns/objects; recreates policies). Existing seeded privileged profiles are backfilled with `role_granted_at = now()` and **government/responder demo users need an `active` membership** (re-run `pnpm seed:users`) or they lose access. `src/types/database.ts` was hand-extended and must be regenerated after the remote apply.

## Geographic columns (migration 0011, local only, NOT applied remotely)
Nullable `latitude`/`longitude` (domains `pk_lat`/`pk_lon`, Pakistan bounding box, pair CHECK), `province_code` (`PKnn`), `district_code` (`PKnnnn`), `location_precision` (`exact|approximate|district`) on `shelters`; area codes on `alerts`, `affected_areas`; private coordinates on `help_requests` and `damage_reports` (default `approximate`); `needs` gets `district_code` only. `affected_areas.geojson` constrained to Polygon/MultiPolygon (NOT VALID). No policy changes. No PostGIS.
