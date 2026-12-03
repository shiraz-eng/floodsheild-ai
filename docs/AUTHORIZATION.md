# Authorization (Phase 6)
Matrix of who may do what: `RBAC_MATRIX.md`. Authentication: `AUTHENTICATION.md`. Principle: **deny by default, enforced in the database first**; application checks are a second layer; UI hiding is cosmetic.

## 1. Layers
1. **Postgres RLS + column privileges (authoritative).** Every policy resolves the caller through `current_app_role()`, which returns NULL unless `profiles.account_status = 'approved'` and, for staff roles, an `active` membership exists. Pending/suspended/revoked users therefore read nothing but their own profile row, and revoked memberships stop working immediately.
2. **Server code** (`src/lib/auth/authorize.ts`): `requirePortalAccess(portal)` (layouts; redirects), `requireActionSession()` + `assertPermission()` + `assertOrgMember()` + `assertOwner()` (actions/handlers/services; throw `AppError`), refusals audited best-effort. Permission map: `permissions.ts`.
3. **Proxy** (`src/proxy.ts`): coarse signed-out redirect and cache headers. **Not authorization.**
4. **UI**: role-specific navigation, identity display. Never trusted.

## 2. Roles, status, organizations
- Roles: citizen, donor (public, restricted); government, rescue_ngo (staff, approval only). No administrator role. Single role per user.
- `account_status`: pending, approved, rejected, suspended, revoked. `memberships.status`: active, suspended, revoked; `org_role`: member, coordinator.
- A CHECK requires `role_granted_at` for staff roles, so a staff role cannot exist without a recorded grant.

## 3. Privilege changes (the only paths)
| Change | Mechanism | Who |
|---|---|---|
| New user -> citizen | `handle_new_user()` trigger | automatic |
| citizen -> donor | `choose_donor_role()` | the user, if no membership/help requests/damage reports (one-way) |
| citizen/donor -> government/rescue_ngo + membership | `approve_access_request()` | active **government coordinator**: same organization for government access; any government coordinator for responder access; never the applicant |
| suspend / reinstate / revoke | `set_account_status()` | coordinator of a shared organization (any government coordinator for responders); not self |
| remove membership (demotes to citizen when none left) | `revoke_membership()` | coordinator of that organization (any for responder orgs); not self |
| coordinator rights, first coordinator | service-role seed script only | operator |
Users cannot update `role`, `account_status` or any grant column (column privileges revoked for `authenticated`; only `display_name`, `home_area_id` are updatable), cannot insert/delete profiles, cannot write memberships/organizations/audit rows. All functions are `SECURITY DEFINER`, `search_path = public`, `EXECUTE` revoked from `PUBLIC`/`anon`.

## 4. Organization scoping
Staff act only inside organizations where they hold an active membership (`is_member_of`). Government reads memberships and audit events only for its own organizations (audit rows with no organization are visible to all government). **Deliberate cross-organization capability:** any approved government coordinator may approve/suspend/revoke **responder** (rescue/NGO) accounts and sees the organization directory; this oversight model needs approval review (risk below).

## 5. Tables introduced or tightened in 0007/0008
`access_requests` (own insert/select, coordinator select; no direct update/delete), `profiles` (self select + restricted self update), `memberships`/`organizations`/`affected_areas`/`audit_events`/`planner_runs` (no end-user writes), `audit_events` (organization-scoped government read, immutable). Existing owner-readable tables (help_requests, damage_reports, pledges, planner_runs) and public-read tables (alerts, incidents, affected_areas) now also require an approved account.
**Deferred to Phase 7:** per-feature review of domain-table INSERT/UPDATE policies as dashboards are built (e.g. NGO read scope of help requests incl. `contact_info`, shelter/need workflows), schema gaps from Phase 5 (migration 0009), pledge/distribution traceability policies.

## 6. Stale-state protection
Authorization is recomputed server-side per request from the database; nothing is cached across requests; client state (localStorage, demo store) is never an input. Sign-out clears local user state (`clearLocalUserState`).
**Future offline storage rule:** every record scoped by user id, key prefix registered in `src/lib/auth/client-state.ts`, wiped on sign-out/shared-device mode, unsent items kept only for the same user who agrees.

## 7. Audit
`audit_events` rows (actor, action, entity, organization, outcome, timestamp) for profile role/status changes, membership changes and access requests (DB triggers) and denied actions (server, service role). No passwords, tokens, justification text or metadata. Auth provider events (sign-ins) remain in Supabase's own logs.
