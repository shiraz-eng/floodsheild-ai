# AI Flood Action Planner (Phase 8)
Status: built, **PARTIAL** — Gemini adapter written but never run live, no human qualitative review. Design: `AI_ARCHITECTURE.md`; safety: `AI_SAFETY.md`; evaluation: `AI_EVALUATION.md`; ADR-0005 (provider-independent, Gemini preferred, deterministic fallback).

## Flow (`src/lib/ai/orchestrator.ts`)
per-user limit → authorized context (`context.ts`, RLS client, role-scoped) → per-user 60 s cache (key `userId:contextFingerprint`) → daily budget → provider (timeout, one bounded retry for network/provider errors, 429 never retried) → `validatePlan` → on any failure the deterministic `rules.ts` plan with a `fallbackReason` → metadata-only audit.
No records → no external call (`insufficient_context`). `AI_PROVIDER=rules` (default) → rule-based only.

## Modes (shown in the UI, never hidden)
`ai` ("AI-generated"), `rule_fallback` ("Rule-based fallback — not AI-generated", with reason), `mock` (tests only; refused in production). The Gemini adapter (`src/lib/ai/gemini.ts`, `@google/genai` 3.6.1, JSON output + response schema, key server-side only) is used when `AI_PROVIDER=gemini` with `GEMINI_API_KEY` and `GEMINI_MODEL` set; otherwise the fallback reason is `no_key` / `unsupported_model`. **It has only been tested against a fake client; no live call has been made.**

## API
`POST /api/planner` body `{ incidentId?: uuid }` only (strict; role, prompts, free text are rejected). Same-origin check, session required, status granted, permission `planner:run`, 2 KB cap, `Cache-Control: private, no-store`. Response: `PlannerOutput` v1 (`src/lib/ai/types.ts`): situationSummary, keyObservations, immediateActions, nextSteps (id, rationale, preconditions, evidence, humanAuthorizationRequired, suggestedActor), missingInformation, uncertainty, limitations, evidenceReferences (server-derived), executionMode, fallbackReason, promptVersion, contextAsOf, scenarioType, roleView, disclaimer.

## What a provider would receive (data-handling)
Only the serialized `PlannerContext` inside `<data untrusted="true">`: ≤30 records of ref, kind, title, server-built summary, verification, timestamps, freshness, simulated flag, small numeric facts; aggregate counts. **Never**: names, contacts, exact locations, user ids, citizen report text, tokens. Provider data-use terms are `[UNRESOLVED]`; non-synthetic data must not be sent before that review.

## Config (server-only; `.env.example` must be edited by you)
`AI_PROVIDER` (rules|gemini|mock), `GEMINI_API_KEY`, `GEMINI_MODEL` (no default), `AI_TIMEOUT_MS` (12000), `AI_MAX_OUTPUT_TOKENS` (1500), `AI_USER_LIMIT_PER_MIN` (5), `AI_DAILY_LIMIT` (200). Invalid values fall back to safe defaults. Limits are in-memory per instance `[PROPOSED]`.

## Storage / audit
No prompts or outputs are stored. Audit = console JSON line + `logSecurityEvent` (`planner.run:<mode>[:reason]`): request id, actor, incident, role, mode, prompt version, model, latency, token usage, outcome. `planner_runs` (0005) is intentionally unused; no migration 0010.

## Phase 9 (offline) integration points
Cache key is already context-hash based; `offline` is a client-side state (no request made, no stale plan shown); no service worker added.

## Remaining to finish Phase 8
1. You provide model id, key (in `.env.local`), budget and data-handling review.
2. Live smoke test with synthetic data only (needs your go-ahead; the strict JSON schema may need adjusting if Gemini rejects `additionalProperties`).
3. Browser/Playwright verification of planner pages in real and demo mode; human qualitative review of the 20 cases.
