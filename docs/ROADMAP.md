# Roadmap `[PROPOSED]`
Dependency-based; **no deadline assumed** (unconfirmed). Effort = estimated focused solo hours with Claude Code assistance assumed to be in the range already (judgment, unmeasured, not validated); +30–40% buffer applies to totals. Dependencies reference earlier phases only.

| Phase | Goal | Depends on | Hours | Exit criteria |
|---|---|---|---|---|
| 0 | Workspace init | — | done | Docs, rules, git |
| 1 | Feasibility & scope decisions | 0 | done | Decisions resolved (see DECISIONS) |
| 2 | Foundation: scaffold; Supabase dev project; auth + 4 roles + demo accounts; schema + RLS; simulated seed + reset; test harness; hosting skeleton deployed | 1 | 14–22 | FR-1 shell, FR-12, TS-5 negative tests, empty app live at hosted URL |
| 3 | Core flow: alerts → citizen view → help requests → NGO review → shelters | 2 | 25–35 | FR-2, FR-3, FR-4a, FR-9, PF-2..4 measured |
| 4 | Donors + Recovery slice: needs, pledges, distribution; damage report → recovery need → verification → status → pledge | 3 | 22–32 | FR-5, FR-10a–e ACs |
| 5 | Offline save/sync (parallel with 4) | 3 | 15–25 | OF-1..3 ACs, PF-7/8 measured |
| 6 | Planner: provider-independent layer, rule-based fallback first, then Gemini adapter after model/pricing/quota verification | 2, 3 | 14–24 | FR-6, NFR-8/9, TS-4/7, PF-5/6 measured |
| 7 | Simulated map, responsive pass, a11y, local-backup run, docs (README, env vars), demo script, perf measurement | 3–6 | 24–38 | FR-8, NFR-1/2/6/7, PF-1/9, §8 scenario end to end on hosted + local |

**Phase 2A (architecture docs, 2026-12-02) `[PROPOSED]`:** part of Phase 2. Produces `ARCHITECTURE.md` + 8 companion docs and Proposed ADR-0016..0023; awaiting approval. Planned delta migrations 0003–0006 (see `DATABASE_SCHEMA.md` §4) are designed, not applied; 0006 includes the RLS gap fixes and should be done before Phase 3 feature work. `[UNRESOLVED]` naming: an external prompt called architecture "Phase 2" and brand/design "Phase 3"; this roadmap keeps Phase 3 = core flow. A brand/design step (tokens, components, copy for stress-readable UI) can be inserted as Phase 2B before Phase 3 if the user wants it (≈ 4–8 h, estimate, unmeasured).

**Phase 5 (Application foundation, 2026-12-02):** prototype integrated into the approved structure with real portal routes in explicit demo mode, typed models, service boundary, config/security baseline and tests (`docs/APPLICATION_FOUNDATION.md`). This did **not** complete the roadmap's core-flow Phase 3: no real data flows, auth or route protection exist; those need schema decisions, RLS-backed services and Phase 6 authentication.

**Phase 2B (UI prototype, 2026-12-02):** the Phase 4 prompt expected Phase 3 brand assets (`docs/design/BRAND_KIT.md`, `design/tokens/`, `public/brand/`) that were never created; tokens were derived from the reference instead (ADR-0024). The 35-page Citizen/Government prototype (`docs/design/`) is design validation only and does not replace roadmap Phase 3. Schema gaps to settle before real Phase 3 pages: `alerts.severity`/`expires_at`; `help_requests` category, people count, location text, priority (see `docs/design/PAGE_INVENTORY.md`).

Total Must ≈ 114–176 h before buffer (≈ 150–245 h with buffer). Calendar duration `[UNRESOLVED: no deadline]`.
Critical path: 2 → 3 → (4 ∥ 5) → 6 → 7. Phase 6 fallback can start once fixtures exist (Phase 2), independent of Phase 3.
Gate before Phase 6 adapter: verify current Gemini model availability, pricing, quotas, and key/budget (not done yet).
Cut order: see `MVP_SCOPE.md`.

> Phase 11 (security audit): PARTIAL, 2026-12-02. Phase 10 (QA) was not done. See `docs/security/PRODUCTION_READINESS.md`. Phase 12 deployment is not started.

## Phase 10.1: Real Pakistan GIS maps: PARTIAL (2026-12-02)
Built and demo-verified; real-mode maps unverified against the dev DB; migration 0011 awaiting approval; no live flood feed.

## Phase 13: Competition presentation and demo video package: PARTIAL (2026-12-02)
Research (`research/`), 24-slide deck + PDF (`presentation/`), video scripts/guides (`video/`) and assets produced; deck rendered and inspected in LibreOffice only. **Draft TTS-voiced MP4 rendered (video/render/); no human narration, music or camera footage.** Competition rules unknown. No application functionality changed. See `HANDOFF.md` and `presentation/PRESENTATION_VERIFICATION.md`.

## Competition demo video (2026-12-03): PARTIAL
295 s MP4 from real-mode recordings produced (`video/final/`); open: migration 0011 on dev DB, alert-draft crash, human narration/music, deployment, public repo. See HANDOFF.md.
