# UI/UX Specification — Citizen & Government portal prototype
Status: prototype built 2026-12-02; design direction approved with the Phase 4 plan. **Prototype only**: synthetic data, no Supabase/auth/API calls, no production behavior. Reference: `design/references/primary-portals-ui.webp` (the original attachment was WebP; kept as WebP, not converted to PNG).

## 1. Brand base (and what was missing)
The prompt referenced `docs/design/BRAND_KIT.md`, `DESIGN_SYSTEM.md`, `COMPONENT_SPECIFICATIONS.md`, `design/tokens/` and `public/brand/` ("Phase 3"). **None existed.** Per user decision, the visual system was derived from the reference image and the palette in the prompt. No CyberShield AI specification was available, so none is claimed. The logo is a working outline-shield mark + text wordmark drawn in `portal-shell.tsx`; it is **not an approved brand asset**. Brand-kit/design-system docs were not created as separate files: tokens live in `design/tokens/tokens.json`, components in `COMPONENT_INVENTORY.md`.

## 2. Visual direction
Light enterprise-minimal: deep-navy sidebar, white surfaces on a pale background, 1 px borders, 4–8 px radius, near-zero shadow, Inter, lucide outline icons, semantic color only for status. Severity/status is always **icon + text**, never color alone. No gradients, glow, emoji, decorative illustrations or fake statistics.

## 3. Tokens (`design/tokens/tokens.json`, mirrored in `src/styles/tokens.css`)
| Token | Value | Use |
|---|---|---|
| navy / sidebar / sidebarActive | #0B2942 / #102D47 / #1E4D78 | sidebar, active nav |
| action / actionHover | #1764B0 / #124F8C | primary buttons, links, focus ring |
| background / surface | #F6F8FA / #FFFFFF | page / cards |
| text / textSecondary | #0F172A / **#5B6B80** | body / muted |
| border / inputBorder | #E2E8F0 / #64748B | dividers / form controls (≥3:1) |
| critical, warning, success, info (+Bg tints) | #B91C1C, #B45309, #15803D, #0369A1 | status only |
**Token change vs the reference palette:** `textSecondary` #64748B → #5B6B80. #64748B measured 4.47:1 on #F6F8FA (fails AA 4.5:1); #5B6B80 measures 5.11:1. All other proposed values passed. Verified by `tests/unit/contrast.test.ts` (22 token pairs; computed WCAG ratios, not visual judgment). Contrast of every rendered text instance was **not** audited.
Radius 4/6/8 px. Spacing = Tailwind 4 scale. Type: Inter (next/font), compact heading hierarchy (h1 20 px semibold; card titles 14 px).

## 4. Layout
- **Shell** (`PortalShell`, one implementation for both portals): sticky navy sidebar (collapsible to icons), sticky white header with breadcrumbs, incident context chip, SIMULATED scenario mark, connectivity toggle, notification bell with unread count, account menu; mobile: header + left drawer; skip-to-content link; persistent global SIMULATED DEMONSTRATION banner (from the app root layout).
- **Content:** `PageHeader` + cards; max widths 3xl–7xl by page type; tables scroll inside their own container.
- **Offline banner** appears under the header with pending count; connectivity toggle is labeled "(simulated)".

## 5. Trust & safety in the UI (TS-1..7)
| Rule | Implementation |
|---|---|
| TS-1 three content classes | `OfficialAlertCard` (navy-ruled, "Official alert" + source/time/verification), `UserReportLabel` (user-submitted), planner uses its own `PlannerPanel` with "AI-generated guidance"/"Rule-based fallback" tags; planner output never uses the alert component |
| TS-2 source/time/verification | alerts, shelters, requests show source, timestamp, verification tag |
| TS-3 simulated | global banner + "Simulated data/Scenario" marks + map label |
| TS-4 human authority | publish alert requires an authorization checkbox + confirm dialog; assignments require checkbox; planner shows "Human review required"/"Human authorization required" and has no action buttons |
| TS-6 availability | `availability()`: "Space reported" only if verified **and** updated ≤ 6 h (proposed window); otherwise "unconfirmed/not verified"; unverified shelters hidden from citizens |
| TS-7 fallbacks | empty/error/loading states, planner unavailable state, offline banner |
| OF-1/2 | lifecycle Saved on device → Pending synchronization → Received by server → Verified; "Received" is rendered only after the simulated server acknowledgment; failed and conflict states with retry/resolve |
| Help copy | "Submitting does not guarantee rescue or emergency dispatch." |

## 6. Accessibility approach (target WCAG 2.2 AA; **not claimed compliant**)
Semantic landmarks, labeled controls (`Field`), `aria-live` regions for status changes, `aria-sort` tables, 44 px touch targets, visible focus ring (`:focus-visible`), `prefers-reduced-motion`, Radix dialog/tabs/menu keyboard behavior. See `UI_VERIFICATION_REPORT.md` for what was and was not tested.

## 7. AI Planner design
Not a chat: incident-context card; three numbered section cards (What is happening / do now / do next); each item has confidence and clickable evidence chips; uncertainty list; source references with timestamps; mode tag; human-authorization banner; loading skeleton; unavailable state; demo controls to switch engine and simulate AI failure (AI → fallback fallback path). Content is canned prototype text; no model is called.

## 8. Known simplifications
The Leaflet map (Phase 10.1) uses a real OpenStreetMap basemap and real Pakistan province/district boundaries with synthetic, labelled-simulated scenario zones (ADR-0035; supersedes the earlier fictional-grid map). Time is a fixed scenario clock (09:00 on 2 Dec); new items read "Just now". Charts use counts from the prototype store plus one clearly labeled synthetic hourly series.
