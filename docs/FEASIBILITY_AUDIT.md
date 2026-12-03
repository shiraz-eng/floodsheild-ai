# Feasibility Audit — Phase 1
Date: 2026-11-30. Product source of truth: `docs/source/FloodShield_AI_Concept_Brief.pdf`. All recommendations **[PROPOSED]**; scores and hours are judgments, not measurements or benchmarks.

## Verdict: CONDITIONAL GO
Feasible as a simulated-data, one-developer-plus-Claude-Code MVP. Updated 2026-11-30 after decisions (Recovery slice in MVP, Gemini-preferred provider-independent AI layer, hosted + local-backup demo). Conditions:
1. Deadline unconfirmed: re-plan if a hard date appears (milestones are dependency-based).
2. AI key/budget unconfirmed: platform and planner must work on the rule-based fallback alone (NFR-8).
3. MVP cut order (`MVP_SCOPE.md`) respected; Recovery thin slice approved.
4. No live-prediction or live-system claims (NFR-3).

## Phase 0 readiness
Present and consistent: CLAUDE.md, AGENTS.md, HANDOFF.md, README.md, PROJECT_CONTEXT, REQUIREMENTS, ROADMAP, DECISIONS, TESTING, TOOLING, `.claude/` rules/settings.
PDF location resolved: `docs/source/` is authoritative (ADR-0014). Git has no commits (files untracked).

## Feasibility by capability
| Capability | Feasibility | Key dependency / note |
|---|---|---|
| Role dashboards on shared incident | High | Auth + role model |
| Official alerts + verification | High | Simple CRUD + status |
| Citizen guidance, shelters, help requests | High | Verified/fresh gating (TS-6) |
| Rescue/shelter/relief coordination | Medium | Scope creep risk; keep to capacity, assignments, request review |
| Donor pledge/distribution traceability | High | Need→pledge→distribution foreign keys |
| Recovery module | Medium | Brief MVP list omits it; thin slice proposed |
| AI Flood Action Planner | Medium | Needs API key/cost; mitigated by schema + fallback; operates on simulated context only |
| Offline save-and-sync | Medium | Hardest item; idempotency + state machine; browser storage quirks |
| Simulated flood map | High | Static GeoJSON; tile source choice |
| Security/privacy (RBAC, PII) | Medium | Needs server-side enforcement and negative tests |
No external integrations are assumed or required.

## Stack comparison (1–5, judgment; higher is better)
| Option | Cost | Reliability | Maintainability | Dev speed | Notes |
|---|---|---|---|---|---|
| **A. Next.js + Supabase + Dexie PWA (recommended)** | 4 (free tiers) | 4 | 4 | 4 | Server routes keep AI key private; RLS for roles; more setup than D |
| B. Vite SPA + Supabase + edge function | 4 | 3 | 4 | 4 | Lighter, but AI key needs separate edge function |
| C. Firebase (Auth+Firestore) | 4 | 4 | 3 | 4 | Built-in offline; weaker relational/role rules, trust-field queries |
| D. Local SQLite/JSON mock backend | 5 | 3 | 2 | 5 | Fastest, least realistic auth; **fallback** |

Recommendation: A, hosted on Vercel + hosted Supabase with a local backup (ADR-0008/0012). If foundation exceeds 1.5× estimate (R-11), fall back to D for the demo. If offline sync becomes the dominant risk, reconsider C.

## Effort (estimate, Must scope, solo)
Assumptions: TS/React-familiar developer, synthetic data, no integrations, ~6 focused hours/day not assumed (calendar unknown).
Foundation 14–22 h · core flow 25–35 · donors + recovery slice 22–32 · offline 15–25 · planner 14–24 · map, hosting/backup, docs, perf measurement, hardening 24–38 → **≈114–176 h**, plus 30–40% buffer ≈ 150–245 h. See `ROADMAP.md`.

## Responsible-AI controls (design level)
Distinct components for official/AI/user content; evidence + uncertainty + human-review required in planner schema; no auto-dispatch; persistent SIMULATED labeling; "Received" only after ack; PII minimized, donors see de-identified needs; fallback messaging for AI/data/connectivity failures. Details: REQUIREMENTS TS-1..7, RISK_REGISTER.

## Unsupported assumptions / not validated
- Stack scores and hours are estimates; no prototype built.
- Supabase/Vercel/Next.js/Gemini capabilities, free-tier limits, pricing and quotas assumed from general knowledge; **not verified** against current docs.
- AI key and budget unconfirmed; deadline unconfirmed (team = one developer + Claude Code, assumed).
- Performance targets PF-1..9 are proposals; none measured.
- Latency/time targets in acceptance criteria are unset (need approval).
- Tools missing locally if chosen: `supabase` CLI, `docker` (for local Supabase), `gh`.

## Blockers
Deadline (unconfirmed, non-blocking for Phase 2); Gemini key/budget and current model/pricing/quota verification (blocks only Phase 6 adapter, not the platform); hosting plan-limit verification (before Phase 2 deploy); local-backup mode and Docker (ADR-0012); target demo device/browser.

## Decisions requiring approval
ADR-0003..0008, 0010, 0011 (Proposed) · Recovery thin slice · AI provider · local vs hosted demo · PDF location.
