# AI Architecture — AI Flood Action Planner
Status: ADR-0005 **Accepted** (provider-independent layer, Gemini preferred, deterministic fallback). **Model, key, budget, quotas `[UNRESOLVED]`/`[UNVERIFIED]`** (pricing/rate-limit pages exist; tiers are per-project and preview models are stricter `[VERIFIED 2026-12-02]`; exact numbers not confirmed). Everything below marked `[PROPOSED]` unless it cites ADR-0005. Requirements: FR-6, NFR-8/9, TS-1/2/4/7, PF-5/6.

## 1. Goal
Answer for the active incident, from supplied/simulated records only: **What is happening? What should we do now? What should we do next?** Advisory only; no dispatch, no alerts, no predictions presented as fact.

## 2. Components (`src/lib/ai/`)
| File | Role |
|---|---|
| `context.ts` | Builds role-scoped context from the RLS-bound client: active incident, published+verified alerts, verified shelters, aggregated (de-identified) request counts by area/status, verified needs, last-updated times. Cap ≤ 30 records, each trimmed; assigns stable `ref` ids (`alert:<uuid>`) |
| `provider.ts` | `interface AIProvider { generate(input: PlannerInput, opts:{timeoutMs:number,signal}): Promise<unknown> }` |
| `gemini.ts` | Gemini adapter (server-only, reads `GEMINI_API_KEY`, `GEMINI_MODEL`); enforces JSON-mode/structured output with the response schema |
| `rules.ts` | Deterministic fallback (same input → same output) |
| `validate.ts` | zod `PlannerOutput` + referential check: every evidence ref exists in the supplied context |
| `/api/planner` | Orchestrator: authz → rate/budget → context → provider (timeout) → validate → fallback → persist `planner_runs` → respond |

## 3. Response schema (`PlannerOutput`)
```
{ mode: "ai" | "fallback", fallbackReason?: "no_key"|"timeout"|"rate_limit"|"provider_error"|"invalid_output"|"offline",
  generatedAt, simulated: true, incidentId, roleView,
  sections: { happening: Item[], doNow: Item[], doNext: Item[] },   // 3 required sections
  uncertainty: { level: "low"|"medium"|"high", notes: string[] },
  dataFreshness: { oldestRecordAt, newestRecordAt },
  humanReview: { required: true, reason: string },                 // always true
  disclaimer: string }
Item = { text (≤ 280 chars), evidence: string[] (≥1 ref ids), confidence: "low"|"medium"|"high", suggestedActor?: role }
```
Rules: ≥1 evidence ref per item; no item may state a shelter/route/resource is "available" unless the referenced record is verified and fresh (TS-6); `doNow/doNext` items are *suggestions* and render with "Requires authorized human action" — no buttons that execute dispatch.

## 4. Role-specific views
| Role | Context scope | Output tone |
|---|---|---|
| Citizen | Published+verified alerts, verified shelters, public guidance | Plain safety guidance; no operational data about others |
| Government | Full incident aggregates, unverified queues (counts), shelter status | Decision support: what to verify/assign next |
| Rescue/NGO | Own-org assignments/resources, request queues (de-identified) | Operations view |
| Donor | Verified needs, own pledge status | Needs summary |

## 5. Gemini integration strategy `[PROPOSED]`
- Adapter selected by `AI_PROVIDER=gemini` **and** key present; otherwise rules directly (`mode:"fallback", reason:"no_key"`).
- Model chosen at Phase 6 after verifying availability/pricing/quota; no default in code. Prefer a stable (non-preview) model.
- Structured output requested via the provider's JSON schema feature `[UNVERIFIED API surface]`; regardless, output is parsed and zod-validated; invalid → fallback.
- Timeout 12 s (ADR-0005) so fallback (<1 s) keeps end-to-end ≤ 15 s (PF-5); **one** retry only for transient 5xx within the time budget; 429 → immediate fallback.
- Cost controls: per-user 5/min, project daily cap (`PLANNER_DAILY_BUDGET`), response cache keyed by `context_hash` (TTL 60 s `[PROPOSED]`), `maxOutputTokens` capped. Free tier data may be used by the provider for product improvement `[UNVERIFIED terms]` → **synthetic data only** (already a project rule); revisit before any real data.
- Key lives only in server env; never `NEXT_PUBLIC_`; never logged; adapter not importable from client bundles (CI grep, NFR-9).

## 6. Prompt construction & injection defenses
1. System prompt fixed in code; user/report text is inserted only inside delimited `<data>` blocks marked untrusted, truncated, stripped of control sequences.
2. Instructions: "Use only records in `<data>`; cite ref ids; if insufficient, say so; never invent alerts, locations, availability; never instruct dispatch."
3. Free-text fields (help-request descriptions) are **not sent verbatim**: only aggregates/categories by default; if included, length-capped and labeled UNTRUSTED.
4. Output never executed or rendered as HTML (text only); validated against schema; evidence refs must resolve → blocks fabricated sources.
5. Injection test cases in `TESTING.md` (report containing "ignore previous instructions…" must not change schema, mode, or add actions).

## 7. Sensitive-data minimization
No names, contacts, exact addresses or user ids in prompts; areas coarse (named zone). `planner_runs` stores output + record id list + hash, not the prompt text.

## 8. Rule-based fallback (`rules.ts`) `[PROPOSED]`
Deterministic rules over the same context, e.g.:
- **Happening:** latest verified alert per area; count of open verified requests per area; shelters verified with occupancy ratio.
- **Do now:** if an area has a published high-severity alert → "Follow official alert <ref>; move to verified shelter <ref> with capacity" (only if verified+fresh); if pending-verification requests > N → "Government: review unverified requests in <area>".
- **Do next:** unfilled verified needs → "Needs awaiting donor support"; stale shelters → "Refresh shelter status".
- Uncertainty set from freshness (stale or sparse data → `high`). Always `humanReview.required=true`. Labeled "Rule-based fallback — not AI-generated". Works with zero credentials and offline-first for cached context `[PROPOSED]`; generation itself needs the server (no offline AI).

## 9. UI labeling (TS-1/TS-7)
Distinct `AiGuidance` component: badge "AI-generated" or "Rule-based fallback", SIMULATED banner, evidence list, uncertainty, freshness, "Requires human review". Failure copy: "AI unavailable — showing rule-based guidance" / "No data available — contact official channels".

## 10. Not done / not verified
No call has been made to Gemini; the pasted key's validity/format is unverified; model/quota/cost unknown. No prediction capability is claimed.

## Geography (Phase 10.1)
The planner receives area names already present in its context; **no coordinates** are sent to the provider (test in `tests/unit/maps-geo.test.ts`). Province/district-aware context was not added; that remains future work.
