# Risk Register `[PROPOSED]`
L/I = likelihood/impact (H/M/L), judgment not measured.

| ID | Risk | L | I | Mitigation | Trigger |
|---|---|---|---|---|---|
| R-1 | AI gives wrong/overconfident guidance | M | H | Output only from supplied context; schema with evidence + uncertainty + human-review flag; no auto actions; deterministic fallback; label as advisory | Planner output lacks evidence |
| R-2 | AI key exposed / cost overrun (NFR-9 key never in frontend) | M | H | Key server-side only; rate limit; cached demo output; no key in repo | Key in client bundle/logs |
| R-3 | AI/provider outage during demo | M | M | Precomputed fallback with visible notice; test fallback path | API error/timeout |
| R-4 | Prompt injection via user report text | M | M | Treat reports as data; strip/delimit; planner cannot execute actions | Report text alters output format |
| R-5 | Citizen PII leakage across roles | M | H | Synthetic data only; server-side RBAC; de-identified needs for donors; negative tests | Donor query returns requester fields |
| R-6 | Simulated data mistaken for real | M | H | Persistent banner + per-record flag; no live-feed wording | Missing label in any view |
| R-7 | Offline falsely shows delivery | M | H | Explicit state machine; "Received" only on server ack; tests with network off | Status changes without ack |
| R-8 | Duplicate/conflicting syncs | M | M | Client idempotency keys; last-write visible conflict message | Two records for one submit |
| R-9 | Stale shelter/alert info presented as current | M | H | Timestamp + freshness threshold; hide "available" when stale/unverified | Old timestamp shown as available |
| R-10 | Scope creep across 4 modules (solo) | H | H | MVP cut order; Recovery thin slice; weekly scope check | Phase overrun >30% |
| R-11 | Stack/setup friction eats time (auth, RLS, PWA) | M | M | Use fewest services; fallback option D (local mock backend) | Foundation >1.5× estimate |
| R-12 | Browser offline/PWA quirks (storage eviction, iOS) | M | M | Test target browser(s); demo on known device | Data lost on reload |
| R-13 | Unapproved integration/claims creep | L | H | NFR-3; no live-system wording; review docs before public claims | Any "real-time"/"live" copy |
| R-14 | Accessibility under stress neglected | M | M | NFR-1 checks in each flow | Axe/keyboard failures |
| R-15 | Deadline unconfirmed (team = 1 dev + Claude Code, assumed) | H | M | Dependency-based milestones; end-to-end demo first; re-plan when deadline known | Open blocker |
| R-16 | Gemini model availability, pricing, quotas, key/budget unverified | H | M | Provider-independent layer; fallback-first build; verify before adapter work (Phase 6 gate); platform works with no key (NFR-8) | Key missing / quota or rate-limit errors |
| R-17 | Free-tier hosting/DB limits (e.g. inactivity pause, cold starts, quotas) hit before/during demo — assumed from general knowledge, unverified | M | H | Verify current plan limits before Phase 2 deploy; warm-up + health check before demo; local backup; recorded demo video | Slow first load, paused project |
| R-18 | Recovery slice adds ~8–14 h and a new status model | M | M | Reuse need/pledge model (FR-10e = FR-5 with type); collapse statuses if needed (cut order) | Phase 4 > 1.3× estimate |
| R-19 | Local backup not truly offline (Supabase local needs Docker, not installed) | M | M | Decide backup mode in Phase 2 (ADR-0012); test from clean checkout | Backup fails with no internet |
| R-20 | Performance targets unmeasured; hosted latency varies by network/region | M | M | Measurement protocol in TESTING.md; report internal vs external separately; no claims until measured | Any PF p95 over target |
