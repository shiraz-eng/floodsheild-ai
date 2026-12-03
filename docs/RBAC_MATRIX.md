# RBAC Matrix
Status: **[PROPOSED]** (extends the matrix in `REQUIREMENTS.md`, which stays the high-level source; this file adds org scope, RLS mapping and gap fixes). R read · C create · U update · V verify · — none. Tables: `DATABASE_SCHEMA.md`.

## 1. Principles
1. **Deny by default.** `anon` has no table privileges (applied: `revoke all ... from anon`). Every table has RLS enabled.
2. **Three layers:** (a) RLS = authoritative; (b) server actions/route handlers re-check role + org via `requireProfile()` and zod; (c) UI hides what the user can't do (convenience only).
3. **Role is not user-editable:** no UPDATE/INSERT policy on `profiles` for end users; role and memberships are written by service role (seed/admin script) only. No self-service sign-up that picks a role.
4. **Verification is government-only** at the DB (applied `guard_verification` trigger).
5. **Org scope:** an NGO user acts on rows tied to organizations they belong to (`is_member_of(organization_id)`, planned 0003); government sees all; individuals see only their own rows. Individual ≠ organization permission: e.g. citizen reads own request; NGO reads requests assigned to its org.
6. **Donors never see PII:** donors read only `needs` (de-identified) and their own pledges/distributions. No donor policy on `help_requests`/`damage_reports`.
7. **AI/planner cannot write operational rows** (assignments, alerts, statuses). It only writes `planner_runs` through the server.

## 2. Object × role
| Object | Citizen | Government | Rescue/NGO | Donor |
|---|---|---|---|---|
| profiles | R own | R own | R own | R own |
| organizations / memberships | — | R all | R own org | — |
| incidents, affected_areas | R | R | R | R |
| alerts (published) | R | C U V, withdraw | R | R |
| alerts (draft/withdrawn) | — | R C U | — | — |
| help_requests | C, R own | R, V | R/U status on org-assigned (all until 0006) | — |
| rescue_assignments | R own request's status | C (human decision), R, U | R/U status for own org | — |
| shelters | R verified only | R U V | R, U capacity (own org) | R verified |
| resources | — | R | C R U own org | — |
| damage_reports | C, R own | R V | C R U | — |
| needs | R verified, own area (0006 fix) | R V (verify only) | C R U (non-verification fields) | R verified |
| pledges | — | R | R | C, R own |
| distributions | — | R | C R U own org | R linked to own pledges |
| assistance_updates | R own-area verified needs `[PROPOSED]` | R | C R | R for pledged needs |
| planner_runs | R own (citizen-safe view) | R all | R own (ops view) | R own (needs summary) |
| audit_events | — | R | — | — |

## 3. RLS design per table (sketch; helpers `current_app_role()` applied, `is_member_of(uuid)` planned)
| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | `id = auth.uid()` | service only | service only | service only |
| alerts | published OR gov | gov | gov | gov (prefer withdraw) |
| shelters | verified OR gov/ngo | gov/ngo(org) | gov/ngo(org) | gov |
| help_requests | own OR gov OR ngo(org-assigned) | citizen, `requester_id=uid` | gov/ngo | none |
| damage_reports | own OR gov/ngo | citizen/ngo, own id | gov/ngo | none |
| needs | verified & citizen/donor OR gov/ngo | ngo | ngo (non-verif.), verification via gov-only trigger | none |
| pledges | own OR gov/ngo | donor on verified need | donor own status→withdrawn only | none |
| distributions | gov OR ngo(org) OR donor(linked pledge) | ngo(org) | ngo(org) | none |
| assistance_updates | gov/ngo OR donor(pledged) | ngo | none (append-only) | none |
| planner_runs | own OR gov | server (service role) | none | none |
| audit_events | gov | server/triggers | none | none |
Replace `FOR ALL` policies (`needs_write`, `shelters_write`, `alerts_gov_write`) with per-command policies so INSERT/UPDATE/DELETE can differ.

## 4. Known gaps in applied 0001 (to fix in 0006; tests first)
1. Citizens cannot read de-identified recovery needs in own area (matrix says R) — needs `area_id` + policy.
2. `needs_write` is `FOR ALL` for gov+ngo: gov can create/update needs beyond verification; NGO can delete.
3. `shelters_write`/`alerts_gov_write` allow DELETE; audit trail missing.
4. `assistance_updates` update/delete denied by absence of policy but untested; donors-via-pledge read untested.
5. NGO sees all help requests (no org scoping until memberships exist).
6. `pledges` has no update path for withdraw.

### Gap status after migrations 0002–0006 (PGlite-tested and applied to the dev project 2026-12-02; not yet exercised with real Supabase JWTs)
1. Fixed: `needs_read_citizen_area` (via `profiles.home_area_id`). 2. Fixed: `needs` insert = NGO only; update = gov/NGO, with trigger limiting government to verification fields; no DELETE. 3. Fixed: alerts have no DELETE; shelter DELETE gov-only. 4. Tested: assistance_updates immutability not yet covered by a dedicated test `[OPEN]`. 5. **Decision changed:** NGO users still *read* all help requests (they need the unassigned review queue, FR-4a); *updates* are scoped to unassigned requests or the NGO's own active assignment (`can_update_request`). `contact_info` is therefore visible to all NGO users — residual PII risk, `[OPEN]` for approval. 6. Fixed: donor may only withdraw own pledge; staff acknowledge/fulfil.
Citizens read request progress through `help_requests.status`; they do not read `rescue_assignments` rows (avoids exposing org/notes).

## 5. Escalation & leakage controls (→ tests in `TESTING.md`)
| Attack | Control | Test |
|---|---|---|
| User sets own role via REST | no UPDATE policy on `profiles` | RLS: citizen `update profiles set role='government'` → 0 rows/denied |
| Citizen sets `verification_status='verified'` | guard trigger | RLS test (exists) |
| Citizen reads other's request | `requester_id = uid` | RLS test (exists) |
| Donor reads help_requests/contact_info | no policy | RLS test (exists) |
| NGO of org A updates org B shelter | `is_member_of` | RLS test (planned) |
| Anon calls RPC/tables | revoke + no policy | Smoke: anon key returns 401/empty |
| Forged `requester_id` | WITH CHECK `= auth.uid()` | RLS test (exists) |
| Client skips server action validation | RLS still blocks; zod on server | API contract test |

## 6. Phase 6 additions
See `AUTHORIZATION.md`. Summary: access requires `account_status='approved'` (and an active membership for staff); `profiles` role/status are not user-writable; staff access arrives only through `access_requests` approved by a government coordinator; government reads memberships/audit only for its own organizations. Closed escalation paths (all tested in `tests/db/auth.test.ts`): metadata role injection, direct profile/membership/audit writes, self-approval, cross-agency approval, non-coordinator approval, suspended/revoked/pending access, forged requests. **Open:** the NGO read scope of `help_requests.contact_info` (RBAC §4 item 5) and the cross-organization responder-oversight capability of government coordinators remain for review in Phase 7/11.

> Phase 11: the permission map was reviewed against `tests/db` (104 tests as restricted identities) and `tests/ai/planner-route.test.ts`; no matrix change was needed. See `docs/security/SECURITY_AUDIT.md`.

## Map visibility (Phase 10.1)
Government/rescue: all shelters and affected areas. Citizen/donor: verified shelters and affected areas only. Private request/report coordinates: owner, government, accepted responder only (existing RLS); never on a shared map, never for donors. Needs: district level only.
