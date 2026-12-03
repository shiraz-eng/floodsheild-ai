# Security audit (Phase 11, 2026-12-02)
**Scope:** whole repository as installed: Next.js 16.4.6, React 19, Supabase SSR/JS, zod 4, Leaflet, `@google/genai` 3.6.1, pnpm. Review: proxy, auth actions, callback, all portal server actions, `/api/planner`, `/api/health`, migrations 0001–0010 (via tests), planner code, headers, env handling, dependencies. **Not covered:** remote dev database state (Supabase MCP not authorized; advisors not run this phase), live JWT behaviour of migration 0009, Supabase Auth dashboard settings, email delivery, hosting/CDN, load testing, penetration testing by a third party, OWASP ZAP/Semgrep/Gitleaks (not installed; approval needed).
**Frameworks used as checklists (not certification):** OWASP Top 10, API Top 10, ASVS (informal), OWASP LLM Top 10, CWE. Versions were not independently re-verified; no compliance is claimed.

## Verified controls (evidence)
- Authorization is server-side: portal layout + `requireActionSession` + `assertPermission` + DB functions/RLS; client state and `user_metadata` are not trusted (public signup always yields a citizen; tests in `tests/db/auth.test.ts`).
- Redirects use `safeNext` allow-list (unit tests); callback `next` is allow-listed; actions are POST-only with Next's origin check; planner checks Origin.
- Generic login/reset/register responses (no enumeration); suspended/revoked accounts lose access immediately (tested).
- RLS on every public table, anon has no table/function privileges, every SECURITY DEFINER function pins `search_path`, no PUBLIC/anon policies, unconditional policies only on two reference tables (new `security-catalog.test.ts`).
- No file uploads, no storage, no realtime, no payment processing, no raw HTML rendering (`dangerouslySetInnerHTML` absent), browser Supabase client unused.
- Secrets: repo pattern scan clean; `.env*` ignored except `.env.example`; client bundle scan clean; service role limited to audit and scripts.
- `pnpm audit` (production and all): no known vulnerabilities (not proof of none).
- Planner: see AI_SECURITY.md.

## Observations
- Server actions return short, mapped error messages; unmapped errors become a generic message (no stack/DB detail).
- `app_metadata`/MFA: no MFA exists; recommend enforcing for government/NGO accounts before real use (Supabase supports TOTP; not enabled here).
- Demo mode is a build flag: a production deployment must never set `NEXT_PUBLIC_DEMO_MODE=true` (checklist item).
