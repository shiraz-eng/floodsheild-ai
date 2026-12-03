# Threat model (STRIDE, Phase 11)
**Assets:** citizen identities, contacts and locations in help requests; official alerts (integrity); assignments and resources; donor pledges; audit history; AI context; credentials (Supabase service role, Gemini key).
**Actors:** anonymous visitor; citizen; donor; responder (NGO member); government member/coordinator; compromised or malicious insider; external AI provider; automated abuse.
**Trust boundaries:** browser ↔ Next server (server actions, `/api/planner`, `/auth/callback`); server ↔ Supabase (RLS client with the user's JWT; service role only in `src/lib/audit.ts` and scripts); server ↔ Gemini (only minimized synthetic-labelled context); email links ↔ app.
**Entry points:** 5 server-action files, 3 route handlers, proxy (session refresh, coarse redirect), email callback.

| STRIDE | Threat | Component | Controls | Residual |
|---|---|---|---|---|
| S | Credential stuffing/brute force | sign-in | generic errors, in-memory limits, Supabase limits | SEC-AUTH-01 |
| S | Self-registered user claims government role | signup | trigger always creates citizen; privileged roles only via approval functions (tested) | MFA for privileged accounts recommended before real use |
| T | Citizen self-verifies request / forges verification | help_requests | only `review_help_request`; guards and column privileges (tested) | low |
| T | Alert published without authority | alerts | permission + authorization checkbox + DB function role check (tested) | insider abuse: audit only |
| T | Over-allocation / race on resources, shelters | resources, shelters | row-locked functions, CHECK constraints (sequential saturation tested; PGlite is single-connection) | true concurrency untested |
| R | Denied or privileged actions not attributable | audit | DB triggers + `logSecurityEvent`; immutable audit_events (tested) | retention/backup policy undefined |
| I | Cross-org / cross-user reads | all tables | RLS per role/org/ownership, 104 DB tests as restricted identities | remote dev DB not re-inspected |
| I | PII to AI provider | planner | aggregates/titles only, no contacts/ids/report text, untrusted marker (tested) | provider data-use terms unresolved |
| I | Secrets in browser/bundle | env | server-only modules, client bundle scan clean | SEC-SEC-01 |
| D | Request flooding, AI cost exhaustion | actions, planner | per-user/IP limits, per-user + shared AI budgets, 2 KB body cap, timeouts | per-instance limiter |
| E | Prompt injection making AI act | planner | no write path (tested), strict schema, evidence refs from context, unsafe-language rules, human-authorization flags | cannot be fully excluded |
| E | IDOR via URL ids | detail pages/actions | RLS + `assertOrgMember`; DB functions re-check | low |
