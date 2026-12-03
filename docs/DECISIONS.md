# Architecture Decisions
Statuses: **Accepted** (user-agreed) · **Proposed** (awaiting approval) · **Unresolved**. Stack approved by user 2026-11-30 (ADR-0003..0007, 0010, 0011); AI model, key/budget, hosting plan limits and i18n remain open. Scoring: `FEASIBILITY_AUDIT.md`.

## ADR-0001 — Docs-first, no stack yet — Accepted
No application code or dependencies until stack ADRs are Accepted.

## ADR-0002 — Trust & safety rules are architectural constraints — Accepted
Brief §9 (TS-1..7). Data model carries source, timestamp, verification status, simulated flag; AI output carries evidence, uncertainty, human-review flag.

## ADR-0003 — App platform: Next.js + TypeScript + Tailwind, installable PWA — Accepted (2026-11-30)
Alternatives: Vite React SPA (lighter, needs separate server for AI key); Firebase-centric app. Rationale: one codebase, server routes for AI key, PWA covers offline. Native mobile excluded.

## ADR-0004 — Backend: Supabase (Postgres, Auth, RLS) — Accepted (2026-11-30)
Alternatives: Firebase (strong built-in offline, weaker relational/role rules); local SQLite/JSON mock (fastest, no real auth — **fallback** if setup time slips, R-11). Roles + RLS enforce TS-5 server-side. Synthetic data only; use a dev project, never production data.

## ADR-0005 — AI Planner: server-side LLM call with schema-validated output + deterministic fallback — Accepted (2026-11-30)
Provider-independent layer (`AIProvider` interface; adapters swappable). **Preferred provider: Google Gemini API; specific model NOT selected** — current model availability, pricing and quotas must be verified, and key/budget are unconfirmed (Phase 6 gate). Always-available **deterministic rule-based fallback** for: missing credentials, API failure, rate limit, timeout, offline. UI labels each output "AI-generated" or "Rule-based fallback" distinctly. Keys server-side only, never in the frontend; platform fully functional with no AI subscription. Input limited to supplied/simulated records; output schema: 3 sections, evidence ids, uncertainty, human-review flag. Planner cannot execute actions. Provider timeout budget `[PROPOSED]` 12 s so end-to-end incl. fallback ≤ 15 s (PF-5).

## ADR-0006 — Offline: IndexedDB (Dexie) outbox + client idempotency keys; explicit state machine — Accepted (2026-11-30)
States per OF-1; "Received" only on server ack. Conflict policy: server-wins with visible message (MVP). Alternative: Firestore built-in sync.

## ADR-0007 — Simulated map: Leaflet + static GeoJSON fixtures, all labeled simulated — Accepted (2026-11-30)
No live tiles/data feeds assumed; tile source/offline tiles Unresolved (blank or bundled basemap acceptable).

## ADR-0008 — Hosting: public hosted demo on Vercel + hosted Supabase; local backup — Accepted (2026-11-30)
Rationale: native fit for Next.js, server routes keep AI keys private, low cost, minimal ops. Free-tier limits and Vercel plan terms **unverified** (R-17) — verify before Phase 2. Alternatives: Netlify/Cloudflare (less direct Next.js fit), self-hosted VPS (more ops). Vercel MCP needs authorization; not needed (CLI/Git deploy sufficient). Requires demo accounts for 4 roles, env var docs, simulated labeling, warm-up check before demo.

## ADR-0009 — i18n — Unresolved (Post-MVP; keep strings centralized).

## ADR-0010 — Role & access model: four roles, server-side RLS, de-identified needs for donors — Accepted (2026-11-30)
Matrix in `REQUIREMENTS.md`.

## ADR-0011 — Testing stack: Vitest (unit/integration) + Playwright (E2E, offline) — Accepted (2026-11-30)
Conventions: `TESTING.md`.

## ADR-0012 — Local backup & fallback demo — Accepted (2026-11-30)
Backup tiers: (1) hosted app + hosted DB; (2) `next start` locally against the hosted Supabase dev project; (3) fully offline local run via local Supabase (needs Docker — **not installed**) or the local mock-backend fallback (ADR-0004 alt.); (4) recorded demo video. Tier 3 mode to be chosen in Phase 2. Seed reset script gives the same reproducible simulated scenario in every tier.

## ADR-0013 — Recovery & Resilience thin slice in MVP — Accepted (2026-11-30)
In: damage reports, needs assessment, assistance status tracking, verified recovery needs, recovery donor pledges (FR-10a–e). Out: advanced analytics, financial compensation processing, automated damage prediction.

## ADR-0014 — Source reference path — Accepted (2026-11-30)
Concept PDF stays at `docs/source/` as the authoritative product reference; no copies, not modified. `docs/reference/` is not used.

## ADR-0015 — Planning basis — Accepted (2026-11-30)
One developer + Claude Code; deadline unconfirmed → dependency-based milestones, no invented dates. Performance targets PF-1..9 adopted as **proposed acceptance targets**, unmeasured.

## Architecture decisions (2026-12-02) — user approved the architecture docs and ADR-0016..0023 on 2026-12-02; treat each as **Accepted**. Their detail values (windows, limits, retention days) stay `[PROPOSED]` until tested. The status words in the entries below read "Proposed" from before approval.
- **ADR-0016 — shadcn/ui for UI primitives — Proposed.** Accessible Radix-based components copied into repo (NFR-1). Alt: hand-written components. No install yet.
- **ADR-0017 — Cross-dashboard refresh: polling vs Supabase Realtime — Proposed.** Default polling 2–10 s; Realtime if PF-3 ≤ 5 s needs it (limits `[UNVERIFIED]`). Decide in Phase 3.
- **ADR-0018 — Organizations & memberships for org-scoped access — Proposed.** Tables `organizations`, `memberships`; `is_member_of()` in RLS; role stays single per user. See `DATABASE_SCHEMA.md`.
- **ADR-0019 — Rate-limit store — Proposed.** In-memory per instance for demo; shared store only if abuse risk justifies (no extra infra by default).
- **ADR-0020 — ADR-0012 tier-3 mode — Proposed.** Mock backend only if venue has no internet; Docker/local Supabase not recommended (not installed, heavy).
- **ADR-0021 — Map basemap — Superseded by ADR-0035.** Blank/bundled basemap + GeoJSON by default; no bulk tile download (OSM policy `[VERIFIED]`); optional commercial tile provider needs separate approval.
- **ADR-0022 — Audit approach — Proposed.** Immutable `audit_events` written by server/triggers; no PII.
- **ADR-0023 — Single role per user; role written only by service role — Proposed (extends ADR-0010).**
- Open, unchanged: Gemini model/key/budget; Vercel plan (Hobby is non-commercial `[VERIFIED]`); i18n (ADR-0009); demo deadline.

## Application foundation decisions (2026-12-02, Phase 5) — **Accepted** (approved with the Phase 5 plan)
- **ADR-0028 — Real portal routes and explicit demo mode.** Portals live at `/citizen`, `/government`, `/rescue` (deferred), `/donor` (deferred) under the `(portals)` route group, with one shared layout/shell. `/prototype/*` redirects. The `(app)/[role]` placeholder was removed. Portals render synthetic data only when `NEXT_PUBLIC_DEMO_MODE` is exactly `true` (inlined at build); otherwise a "sign-in required (Phase 6)" gate shows. Demo mode is **not** authorization and role switching in the UI is labeled demo-only. Supersedes ADR-0025's `/prototype` location (isolation rules still apply: no Supabase/auth/API calls from demo code).
- **ADR-0029 — Structure and service boundary.** Adopted the `ARCHITECTURE.md` layout: `components/{ui,feedback,layouts,maps,charts,shared}`, `features/*`, `lib/{config,errors,validation,supabase,utilities}`, `services/`, `types/`, `data/demo/`. Reads go through `services/` (demo adapter vs a production placeholder that throws `NOT_IMPLEMENTED`); pages still read the demo store until Phase 6. `src/lib/config/server-env.ts` and `src/lib/supabase/admin.ts` are `server-only`. Domain types are tied to the database via `src/types/database.ts` (condensed from generated types).
- **ADR-0030 — Tooling additions.** Dev dependencies added: `@testing-library/react`, `@testing-library/dom`, `jsdom` (component tests), `prettier` (format scripts; no ESLint integration), `@types/node` 24 (was 20; vitest peer range and Node 24). Baseline security headers set in `next.config.ts`; CSP deferred. Playwright assertion timeout raised to 10 s after one observed cold-start flake.

## UI prototype decisions (2026-12-02) — **Accepted** (approved with the Phase 4 plan)
- **ADR-0024 — Visual direction and tokens.** Light enterprise-minimal system derived from `design/references/primary-portals-ui.webp`; tokens in `design/tokens/tokens.json` mirrored in `src/prototype/tokens.css`. No prior brand kit existed (the "Phase 3" files were never created), so none is claimed. One change to the reference palette: `textSecondary` #64748B → #5B6B80 (4.47:1 failed AA on #F6F8FA; now 5.11:1), enforced by `tests/unit/contrast.test.ts`. Logo is a working mark, not an approved brand asset.
- **ADR-0025 — Isolated prototype.** Citizen and Government portals live under `/prototype/**` using synthetic data; no Supabase, auth or API calls; existing `/login`, `/[role]` and `proxy.ts` untouched. Production pages are rebuilt against the real data layer in Phase 3+.
- **ADR-0026 — Prototype state.** Client-side store (`src/prototype/store.ts`) persisted to localStorage, with selector results cached per snapshot; sync, AI output and team updates are simulated and labeled so. Not a production pattern (ARCHITECTURE.md §5 remains the production pattern).
- **ADR-0027 — UI dependencies and test browser.** Added `lucide-react`, `leaflet`, `react-leaflet`, `recharts`, `clsx`, `tailwind-merge`, `@radix-ui/react-{dialog,tabs,dropdown-menu}`, dev `@types/leaflet`; Playwright Chromium installed. No shadcn CLI run. Map has no basemap tiles (ADR-0021).

## Authentication and authorization decisions (2026-12-02, Phase 6) — **Accepted** (approved with the Phase 6 plan)
- **ADR-0031 — Registration and profile creation.** Public registration offers citizen and donor only. A trigger on `auth.users` always creates an approved citizen; `raw_user_meta_data` never influences role/status. Donor is reached via `choose_donor_role()` (one-way, restricted). Staff roles exist only through approved access requests or the service-role seed. No administrator role.
- **ADR-0032 — Approval functions and coordinators.** Staff access is granted by `SECURITY DEFINER` functions callable by active **government coordinators** (same-organization for government access; any government coordinator for responder access); first coordinator via seed script only; every decision audited. `current_app_role()` returns NULL for non-approved accounts and for staff without an active membership, so existing policies deny by default. Accepted residual: government coordinators have cross-organization oversight of responders.
- **ADR-0033 — Demo and real identity separation.** `NEXT_PUBLIC_DEMO_MODE=true` is a build-time opt-in for synthetic portals with no real permissions (account area still requires sign-in); real mode requires a validated session. Replaces the Phase 5 "sign-in required" placeholder gate. `proxy.ts` only refreshes sessions and does a coarse redirect; layouts/actions/RLS authorize. Auth email redirects use `NEXT_PUBLIC_SITE_URL` (allow-listed). Rate limiting: provider limits + in-memory limiter (ADR-0019 in-memory option).

### ADR-0034 (Proposed): CSP without per-request nonces for the MVP
Context: Next inline bootstrap scripts need either `'unsafe-inline'` or a nonce; nonces require dynamic rendering, which conflicts with Cache Components. Decision (proposed, 2026-12-02): ship a CSP with `script-src 'self' 'unsafe-inline'` and otherwise restrictive directives; revisit nonce/hash-based CSP before real-world use. Status: Proposed; needs your decision.

### ADR-0035 (Proposed): Real Pakistan basemap and boundaries (supersedes ADR-0021)
Decision (2026-12-02, approved as "OSM tiles, full plan"): use OpenStreetMap standard tiles through Leaflet (no new dependency), OCHA/WFP SDI (HDX `cod-ab-pak`, CC BY-IGO) province/district boundaries bundled as simplified GeoJSON, and local-only place search. No paid service, offline tiles or external geocoder. Consequences: CSP allows one external image origin; OSM public tiles are for light use and must be replaced before production load; boundaries are display-only and not survey-grade. Migration 0011 adds nullable coordinates and area codes (not applied remotely). Status: Proposed pending final confirmation of production tile hosting.
