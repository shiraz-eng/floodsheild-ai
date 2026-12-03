# Security Architecture
Status: **[PROPOSED]** (ADR-0010 Accepted: four roles, server-side RLS, de-identified needs). Design-level; no penetration testing or runtime security results exist. See also `RBAC_MATRIX.md`, `AI_ARCHITECTURE.md`, `OFFLINE_ARCHITECTURE.md`.

## 1. Controls
| Area | Control |
|---|---|
| Authentication | Supabase Auth email+password for demo accounts; sessions via `@supabase/ssr` cookies (httpOnly), refreshed in `proxy.ts`; use `getUser()` (server-verified) for authorization, not just decoded session `[verify against current Supabase docs at build]`. No self-signup in demo; accounts created by service-role script. Password policy + leaked-password check on if available `[UNVERIFIED]` |
| Authorization | RLS (authoritative), server re-check (`requireProfile`, role/org), UI hiding is cosmetic. Role immutable by users. Least privilege grants; `anon` revoked |
| API security | zod validation, size caps, explicit column selects, error envelope without internals, `Idempotency-Key` |
| CSRF | Server Actions use Next's built-in origin checks; route handlers that mutate require same-origin + `SameSite=Lax` cookies and a custom header (`X-Requested-With`) `[PROPOSED]` |
| XSS | React escaping; never `dangerouslySetInnerHTML`; AI/user text rendered as plain text; CSP (`default-src 'self'`; allow Supabase origin; tile origin if used) via `next.config` headers `[PROPOSED]` |
| Injection | Parameterized queries via supabase-js; no string-built SQL; AI prompt-injection defenses (AI §6) |
| Secrets | `.env.local` gitignored; service-role/Gemini keys server-only; `NEXT_PUBLIC_` only for URL/publishable key; CI bundle grep (NFR-9); rotate any key that has appeared in chat/logs (one already did — HANDOFF) |
| PII | Minimized fields (`contact_info` optional); not in logs/planner/audit; donors de-identified; retention windows; synthetic data only |
| Rate limiting | Per-IP auth, per-user writes/planner (API §1); store `[PROPOSED ADR-0019]` |
| File uploads | **None in MVP** (no attack surface) |
| Audit | `audit_events` for sensitive actions; immutable; gov-readable |
| Offline data | Per-user scoping, wipe on logout, shared-device mode (Offline §6); residual risk: browser storage is readable by someone with device access |
| Demo isolation | Dedicated Supabase dev/demo project holding only synthetic data; demo accounts' emails use reserved `.test` domain; service-role key never deployed to client; reset script restricted to `simulated=true`; hosted demo never connected to a real-data project; SIMULATED banner everywhere |
| Dependencies | Lockfile committed, `pnpm audit` before releases `[PROPOSED]`; minimal dependency set |
| Headers | HSTS (Vercel default HTTPS), `X-Content-Type-Options`, `Referrer-Policy`, frame-ancestors none |

## 2. Lightweight threat model
Assets: citizen contact info, verification integrity, alert integrity, API keys, availability during demo. Actors: anonymous internet, malicious authenticated user, curious donor, compromised device, prompt-injecting reporter.

| ID | Threat | Mitigation | Test |
|---|---|---|---|
| T1 | Privilege escalation (user changes role) | No UPDATE policy on profiles | RLS negative test |
| T2 | Citizen self-verifies request/shelter | Guard trigger gov-only | RLS (exists) |
| T3 | Cross-user PII read (citizen/donor) | RLS own-row / no donor policy | RLS (exists) |
| T4 | Cross-org write (NGO A edits org B) | `is_member_of` policies | RLS (planned 0006) |
| T5 | Fake/modified official alert | gov-only writes, audit, visual distinction (TS-1) | RLS + UI check |
| T6 | Anonymous data access via anon key | `revoke` + no anon policies | Smoke: anon select returns nothing/401 |
| T7 | API key leak to browser | server-only env; bundle grep | Build-time grep + network check |
| T8 | Prompt injection via report text | untrusted delimiters, aggregates, schema + evidence validation, no tool/dispatch power | AI test with hostile fixtures |
| T9 | AI fabricates availability/alerts | evidence ref must resolve; TS-6 rule; fallback | Unit test on validator |
| T10 | Duplicate/replayed submissions | unique idempotency key | API + offline test |
| T11 | Offline data exposure on shared device | per-user scope, wipe on logout, shared-device mode | E2E test |
| T12 | Abuse/cost (planner spam, brute force) | rate limits, daily AI budget, auth limits | Contract test for 429 |
| T13 | XSS through user text | text-only rendering, CSP | E2E with `<script>` payload |
| T14 | CSRF on mutating route handlers | origin check + custom header | Contract test |
| T15 | Demo data mistaken for real | banner + per-record flag + labels | E2E + automated label check |
| T16 | Leaked service-role key | server-only, rotate, not in repo | secret scan (gitleaks-like `[PROPOSED]`) before commit |
| T17 | Supabase free project paused/unavailable at demo | warm-up check, fallback tiers (ADR-0012) | Deployment smoke test |

## 3. Known limitations (honest)
Local browser storage is not encrypted; rate limiter is per-instance in the demo; no WAF/DDoS beyond host defaults; no formal security review has been run (`security-review` skill planned before Phase 3 exit).

## 4. Phase 6 status (2026-12-02)
Implemented and tested locally: server-validated sessions (`getUser()`), deny-by-default authorization in DB and server, restricted registration, access-request approval functions, safe redirects, generic auth errors, in-memory rate limits, `no-store` on user-specific responses, security audit events, server-only secrets (client bundle scan: 0 hits), demo/real identity separation.
**Remaining risks for the Phase 11 audit:** hosted Auth settings, SMTP/email delivery, provider rate limits and cookie flags unverified; no CAPTCHA; in-memory limiter is per instance; account-enumeration timing not equalized; no CSP; any government coordinator can act on responder accounts across organizations; NGO read access to citizen `contact_info` is unscoped; audit rows without an organization are visible to all government users; no MFA; no formal penetration test or independent review has been run (self-review of migrations/RPCs only); the donor-choice signal travels in user-editable signup metadata (harmless by design: it only selects between two public roles, enforced by `choose_donor_role()`); `auth.users` trigger and GoTrue behavior are exercised only against a stub in PGlite until applied to the dev project.

## Phase 11 audit addendum (2026-12-02)
Audit results, threat model and findings: `docs/security/` (start at `SECURITY_AUDIT.md`, `VULNERABILITY_REGISTER.md`). Changes: CSP + HSTS in `next.config.ts` (scripts keep `'unsafe-inline'`; nonce-based CSP is a proposed future change), per-user AI daily limit, bounded URL-derived banner text, migration 0010 (applied to floodshield-dev 2026-12-02). Open: rotate exposed credentials; rate-limit client-IP trust; MFA for privileged accounts. Not a certification.

## Maps (Phase 10.1)
See `MAP_SECURITY.md`. CSP `img-src` gains only the configured tile origin; `connect-src` stays `'self'`.
