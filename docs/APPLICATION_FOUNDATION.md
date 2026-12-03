# Application Foundation (Phase 5)
Status: built and verified 2026-12-02 (results: `docs/TESTING.md`). Decisions: ADR-0028..0030. Target architecture stays in `ARCHITECTURE.md`; this file records what exists and the conventions to keep.

## 1. What this phase delivered
- Real portal routes `/citizen`, `/government` (35 pages, from the Phase 4 prototype) plus deferred shells `/rescue`, `/donor`, in one shared shell with role-specific navigation.
- Folder structure matching `ARCHITECTURE.md` §4; shared components moved out of `src/prototype/`.
- Config boundary: client-safe `lib/config/env.ts`, server-only `lib/config/server-env.ts` (`server-only` + zod).
- Typed domain: `types/database.ts` (from Supabase), `types/domain.ts` (UI entities), `types/api.ts` (error/pagination envelope).
- Service boundary (`services/`), error envelope (`lib/errors`), shared validation (`lib/validation`).
- Boundaries for AI and offline as types only (`features/ai-planner/types.ts`, `features/offline/types.ts`).
- Security baseline headers, `/api/health`, brand assets, Prettier/EditorConfig, 133 unit/component/RLS tests + 44 browser test runs.

## 2. Layout and routing
```
src/app/(public)/page.tsx            landing (hero, features, portals, technology, about; mode-aware copy; existing session redirects to its portal: convenience, not authorization)
src/components/landing/              PublicHeader/PublicFooter (shared with the (auth) and research pages), HeroShowcase, BrowserFrame (real demo screenshots in public/landing/)
src/app/(public)/research/           public research notes: index + [slug] (static params; typed content in src/content/research.ts, kept in step with research/RESEARCH_EVIDENCE_REGISTER.csv; guarded by tests/unit/research-content.test.ts)
src/app/not-found.tsx                public 404 (portals keep (portals)/not-found.tsx)
src/app/(auth)/login/                sign-in (framed by the shared PublicHeader)
src/app/(portals)/<portal>/layout.tsx -> PortalLayout (demo gate + Suspense + PortalShell)
src/app/(portals)/{loading,error,not-found}.tsx   shared boundaries
src/app/api/health/route.ts          smoke check: {ok, simulated, mode}
next.config.ts                        security headers; redirects /prototype/* -> /*
```
`lib/routes.ts` defines `PORTALS`, `PORTAL_INFO`, `portalPath()`. `ROLE_INFO.rescue_ngo.path` is `rescue`. Navigation per portal lives in `components/layouts/nav-config.ts`; a unit test asserts every nav item has a real route file.

## 3. Demo mode vs production (the key boundary)
- `isDemoMode()` is true only when `NEXT_PUBLIC_DEMO_MODE === "true"` (inlined at build). It decides whether portals may render **synthetic** data. It is **not authentication or authorization**.
- Demo data and actions live in `src/data/demo/` (scenario + browser store, localStorage). Pages currently read the store directly through `useProto`.
- Production reads go through `services/` (`getServices()`): demo adapter in demo mode, otherwise `productionServices`, whose methods throw `AppError("NOT_IMPLEMENTED")`. It never returns fake or empty data.
- Account-menu "Open <portal>" links are labeled **Demo only · not authorization**.
- Phase 6 replaces: demo gate with real session checks + role/org authorization, store reads with services over RLS-protected queries, simulated sync with the real outbox.

## 4. Conventions
- One implementation per component under `src/components/*`; domain pieces shared by both portals in `components/shared/domain.tsx`. No per-portal design systems.
- Interactive pages are Client Components; dynamic routes wrap the client view in `<Suspense>` (Next 16 Cache Components) and `await params`.
- Never import `lib/config/server-env.ts` or `lib/supabase/admin.ts` from client code (build fails by design). `NEXT_PUBLIC_*` only for the Supabase URL, publishable key and demo flag.
- Errors cross boundaries as `AppError` -> `toErrorResponse` (stable code, safe message, `requestId`); never render stack traces or SQL.
- Validate input with the zod schemas in `lib/validation` on both client and (later) server.
- Trust rules stay structural: official alerts / AI guidance / user reports are separate components; availability claims go through `availability()`; "Received/Verified" only from server-confirmed state; everything simulated is labeled.
- Design tokens: edit `design/tokens/tokens.json` and `src/styles/tokens.css` together; `tests/unit/contrast.test.ts` fails if they drift or lose WCAG contrast.
- Formatting: Prettier (`pnpm format`), 140 columns.

## 5. Dependencies (verified in package.json)
Runtime: next 16.4.6, react 19.3.0, `@supabase/ssr`, `@supabase/supabase-js`, zod, dexie (installed, **unused until the offline phase**), lucide-react, leaflet + react-leaflet, recharts, `@radix-ui/react-{dialog,tabs,dropdown-menu}`, clsx, tailwind-merge. Dev: typescript, eslint, vitest, jsdom, `@testing-library/{react,dom}`, prettier, `@playwright/test`, tsx, `@electric-sql/pglite`, tailwindcss 4.3.3, `@types/node` 24 (bumped from 20 to satisfy vitest's peer range and match Node 24). shadcn CLI was never run; components are hand-built on Radix.

## 6. Known limitations
- Maps use fictional geometry without basemap tiles. Charts use synthetic counts plus one labeled synthetic series.
- Pages still read the demo store directly; `services/` is exercised by tests only.
- `types/database.ts` is a condensed copy (enums and row shapes) of generated types, not the full generated file.
- `.env.example` content is documented in `docs/DEVELOPMENT_SETUP.md` (the file itself could not be written by the agent in this environment; see HANDOFF).
- `rejected` help-request status and alert severity/expiry, request category/people/priority exist in the UI but not in the database schema (see `docs/design/PAGE_INVENTORY.md`).
- CSP, rate limiting, audit-log writes from the app, real auth and route protection are not implemented.

## 7. Phase 6 entry checklist
1. Decide schema gaps above (migration 0007) with RLS tests first.
2. Real sign-in flow (existing Supabase SSR helpers) + `requireProfile()` in portal layouts; remove reliance on the demo gate for real data.
3. Implement `productionServices` against RLS-backed queries; migrate pages from `useProto` to services.
4. Role/org authorization in server actions and route handlers; negative tests per `RBAC_MATRIX.md`.
5. CSP and rate limiting; security review.
