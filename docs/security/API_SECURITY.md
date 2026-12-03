# API and server-action security
| Surface | AuthN | AuthZ | Validation | Limits | Notes |
|---|---|---|---|---|---|
| `POST /api/planner` | session | granted + `planner:run` | strict zod, 2 KB cap | 5/min/user, 30/day/user, 200/day shared | same-origin check, `no-store`, safe errors; tests `planner-route.test.ts` |
| `GET /api/health` | none | none | n/a | none | no data; mode flag only |
| `GET /auth/callback` | one-time code/token | n/a | type allow-list, `safeNext` | provider | never state-changing beyond sign-in |
| Auth actions | per action | `requireSignedIn`/coordinator checks | zod | IP+email buckets | SEC-AUTH-01 |
| Government/rescue/donor/citizen/ops actions | session | permission + org membership + DB function | zod, service layer | help: 10/h/user | direct-call bypass blocked by DB re-checks (workflow tests) |
Risk checks: SQL injection (all queries via Supabase client/RPC parameters); XSS (React escaping, CSP); CSRF (Next origin check, SameSite cookies, planner Origin check); SSRF (no server fetch of user URLs; Gemini endpoint fixed by SDK); open redirect (allow-list); mass assignment (explicit field mapping, strict schemas); path traversal (no file access by input). Residual: `?error=` message spoofing (SEC-FE-02).
