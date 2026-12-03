# Authentication (Phase 6)
Status: implemented 2026-12-02; migrations 0007/0008 applied to the dev project and sign-in/sign-out/role-portal enforcement verified live in a browser. **Email delivery, dashboard settings and provider rate limits are unverified** (see "Approval gates"). Authorization: `AUTHORIZATION.md`. Decisions: ADR-0031..0033.

## 1. Model
Supabase Auth (GoTrue) owns identities, passwords and sessions; FloodShield stores no passwords. Role, status and organization membership live in `public.profiles` / `public.memberships` and are written only by (a) the signup trigger (always an approved **citizen**), (b) narrow `SECURITY DEFINER` functions, (c) the service role (seed script). `auth.users.raw_user_meta_data` / `user_metadata` are user-editable and are **never** used for roles or status.

## 2. Flows
| Flow | Route | Notes |
|---|---|---|
| Register (citizen or donor) | `/register` | zod-validated; same response whether or not the address exists (no enumeration); email confirmation link to `/auth/callback`; donor choice only requests the public donor role via `choose_donor_role()` |
| Email verification / recovery landing | `/auth/callback` (GET) | exchanges the one-time `code` (PKCE) or `token_hash` (+`type`) for a session; redirect target passes `safeNext()`; failures go to `/login?error=link` |
| Sign in | `/login` | generic error for unknown user / wrong password / unconfirmed; per-email and per-IP in-memory limits |
| Forgot / reset password | `/forgot-password`, `/reset-password` | request always returns the same message; reset needs the short-lived recovery session from the callback, else "link expired" |
| Sign out | server action (POST) | `auth.signOut()` clears cookies, clears local user state, redirects to `/login?signedout=1` |
| Session expired | `/session-expired` | shown by the proxy when an auth cookie exists but the server no longer validates it |
| Staff access request | `/account/access` | citizens/donors request government or responder access for an organization; approval is a separate audited action |
| Pending / denied | `/account/pending`, `/account/denied?reason=` | informational; access is decided on every request |
| Account settings | `/account` | verified role/status/orgs, display-name change (only `display_name`/`home_area_id` are updatable), password via reset link |

## 3. Sessions
- Cookies via `@supabase/ssr` 0.12 (`getAll/setAll`); refreshed in `src/proxy.ts` (Next 16 `proxy.ts`).
- Server identity = `supabase.auth.getUser()` (validated with the Auth server), never the unverified cookie/`getSession()`.
- `getSession()` (`src/lib/auth/session.ts`) is memoized **per request**, then reads profile + memberships; a suspension/revocation takes effect on the next request.
- Authenticated and account responses carry `Cache-Control: private, no-store` (proxy); the callback sets `no-store`.
- Cookie flags (httpOnly/secure/sameSite) are the `@supabase/ssr` defaults; not customized. `[UNVERIFIED]` against the hosted project's production settings.

## 4. Redirect safety
`safeNext()` (`src/lib/auth/redirects.ts`) allows only same-origin relative paths whose first segment is `citizen|government|rescue|donor|account`; rejects absolute URLs, `//`, backslashes, control characters, encoded tricks, look-alike prefixes (`/citizens`). Tested with 26 cases. Email links use `siteUrl()` (`NEXT_PUBLIC_SITE_URL`, https or localhost only), which **must be on the Supabase redirect allow-list**.

## 5. Abuse protection
Own forms: in-memory fixed-window limiter (per instance; best-effort) on sign-in (8/10 min per email, 40/10 min per IP), registration (4/h per email, 20/h per IP), reset (3/h per email, 15/h per IP), access requests (5/h per user). Supabase Auth applies its own provider-side limits `[UNVERIFIED: values not checked in the dashboard]`. No CAPTCHA (deferred). Timing differences between existing/non-existing accounts are not eliminated.

## 6. Environment
| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser/server clients (publishable key) |
| `NEXT_PUBLIC_SITE_URL` | base of email links; allow-list it in Supabase Auth |
| `NEXT_PUBLIC_DEMO_MODE` | `true` = synthetic demo portals with **no** real session; anything else = real mode (default) |
| `SUPABASE_SERVICE_ROLE_KEY` | server/scripts only: seed script and best-effort denied-access audit writes |
| `DEMO_PASSWORD` | seed script only |

## 7. Demo mode vs real mode (separate identity systems)
Demo mode (explicit build flag) serves the Phase 5 synthetic scenario with a demo identity and no real permissions; the `/account` area still requires a real sign-in. Real mode requires a validated session, approved account, role/portal match (and active membership for staff) before any portal renders. The demo store and demo role links are not reachable in real mode. In real mode the 35 portal screens still render the **simulated scenario** (banner says so) until live data lands in Phase 7.

## 8. Demo accounts (synthetic, development project only)
`pnpm seed:users` creates/resets `citizen@`, `government@` (coordinator of "Simulated Flood Authority"), `ngo@` (member of "Simulated Rescue Team Alpha"), `donor@` + `demo.floodshield.test`; password = `DEMO_PASSWORD` (never committed). `pnpm seed:users --remove` deletes them; re-running resets passwords/roles/memberships. Requires migrations 0001–0008. The government demo user is the bootstrap approver (coordinator); coordinator rights can only be set by this service-role script, never by the approval functions.

## 9. Approval gates / not verified
0007/0008 were applied to `floodshield-dev` with approval. Changing Auth dashboard settings (Site URL, redirect allow-list, email confirmation, SMTP, leaked-password protection) remains the user's action. **Email delivery, hosted Auth behavior, hosted rate limits and cookie settings were not verified.**
