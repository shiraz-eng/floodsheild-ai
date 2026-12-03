# FloodShield AI

*Predict. Prevent. Protect. Rescue. Recover.*

A flood-response coordination platform that connects **citizens, government agencies, rescue/NGO teams and donors** before, during and after a flood. Its signature feature is the **AI Flood Action Planner**, which answers three questions for a coordinator: *What is happening? What should we do now? What should we do next?*

> **Prototype, not an emergency system.** All flood data in this project is **simulated** (the "Riverbend Flood Scenario" on real Pakistan geography) and is labelled as simulated wherever it appears. There is no live flood feed, no forecast or prediction model, and no partnership with any government or relief agency. AI output is advisory: dispatch and emergency decisions need human authorization. In a real emergency, contact official emergency services.

![Government command center showing the simulated scenario](public/landing/command-center.webp)

| Flood map (simulated zones, real geography) | AI Flood Action Planner |
| --- | --- |
| ![Flood map](public/landing/flood-map.webp) | ![AI Flood Action Planner](public/landing/planner.webp) |

| Shelter finder | Citizen alerts (mobile) |
| --- | --- |
| ![Shelter finder](public/landing/shelters.webp) | ![Citizen alerts on a phone](public/landing/mobile-alerts.webp) |

More captures: [`assets/actual-screenshots/`](assets/actual-screenshots/) and [`design/screenshots/`](design/screenshots/).

## What it does

- **Four role portals** with server-enforced access: Citizen, Government, Rescue/NGO, Donor. Citizen and Government have the most screens; see [docs/design/](docs/design/) for the page inventory.
- **Three kinds of content kept visibly and structurally separate:** official warnings, AI-generated guidance, and user-submitted reports ([docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md)).
- **AI Flood Action Planner:** server-side, advisory only, schema-validated output with evidence, uncertainty and a human-review flag, and a labelled rule-based fallback when no AI key is configured ([docs/AI_PLANNER.md](docs/AI_PLANNER.md), [docs/AI_SAFETY.md](docs/AI_SAFETY.md)). A Gemini adapter exists; its reliability has not been proven ([docs/AI_EVALUATION.md](docs/AI_EVALUATION.md)).
- **Authentication and authorization:** Supabase Auth plus Row Level Security; roles and staff access change only through approval functions ([docs/AUTHENTICATION.md](docs/AUTHENTICATION.md), [docs/AUTHORIZATION.md](docs/AUTHORIZATION.md)).
- **Maps:** Leaflet with OpenStreetMap tiles and HDX boundaries; flood zones are simulated and labelled ([docs/MAP_ARCHITECTURE.md](docs/MAP_ARCHITECTURE.md)).
- **Public research notes** (`/research`): seven source-cited notes on Pakistan's recent floods and the gap this project targets, with stated limits.

## Technology stack

Versions are taken from [`package.json`](package.json). Decisions and their status are in [docs/DECISIONS.md](docs/DECISIONS.md).

| Area | Technology | ADR |
| --- | --- | --- |
| Framework | Next.js 16.4.6 (App Router, Cache Components), React 19.3.0, TypeScript 5 | 0003 |
| Styling / UI | Tailwind CSS 4.3.3, Radix UI primitives, lucide-react, Recharts | 0003 |
| Backend | Supabase: Postgres, Auth, Row Level Security (`@supabase/supabase-js` ^2.119, `@supabase/ssr` ^0.12) | 0004, 0010 |
| Validation | zod 4 | 0005 |
| Maps | Leaflet 1.9 + react-leaflet 5, OpenStreetMap tiles, HDX boundaries | 0007, 0035 |
| AI | Optional Gemini via `@google/genai`; rule-based fallback | 0005 |
| Testing | Vitest 5 (incl. PGlite for RLS tests), Testing Library, Playwright | 0011 |
| Hosting | Vercel + hosted Supabase | 0008 |
| Tooling | Node.js 24.x, pnpm 9.15.9, ESLint 9, Prettier 3 | |

`dexie` is installed for the planned offline outbox ([ADR-0006](docs/DECISIONS.md)); **offline sync is not built yet** ([docs/OFFLINE_ARCHITECTURE.md](docs/OFFLINE_ARCHITECTURE.md)).

## Architecture

![Component view](assets/architecture-diagrams/architecture.png)

Authorization is enforced on the server (server code plus Row Level Security), never from client state. Start at [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); it links the schema, RBAC matrix, API contracts, workflows, AI, offline and security architecture documents.

```
src/app/            (public) landing + research · (auth) · (portals)/{citizen,government,rescue,donor} · api/health
src/components/     ui · feedback · layouts · maps · charts · shared
src/features/       alerts incidents reports rescue shelters notifications settings ai-planner offline
src/lib/            config · errors · validation · supabase · auth · ai · maps · security · routes · roles
src/services/       read-side interfaces: demo adapter (synthetic) and production adapter
src/data/demo/      synthetic scenario + browser-side demo store (never imports Supabase or auth)
src/content/        research notes (sources, tables, figures)
supabase/           migrations 0001-0011, seed.sql
tests/              unit · components · db (RLS) · e2e
docs/  design/      documentation, design references, screenshots
```

## Getting started

**Requirements:** Node.js 24.x and pnpm 9.15.9 (`packageManager` field). For browser tests, install Chromium once: `pnpm exec playwright install chromium`.

### Option A: demo mode (no accounts, no paid services)

```powershell
pnpm install
copy .env.example .env.local     # then set NEXT_PUBLIC_DEMO_MODE=true in .env.local
pnpm dev                         # http://localhost:3000
```

Demo mode shows the simulated scenario from a browser-side store and has no real sessions or permissions. Never enable it on a deployment that serves real data.

### Option B: real mode (Supabase)

1. Create a Supabase project (use a development project; synthetic data only).
2. Apply `supabase/migrations/*.sql` in order (0001 to 0011), then `supabase/seed.sql`.
3. Fill `.env.local` from `.env.example` (never commit it).
4. Optionally create the synthetic demo accounts: `pnpm seed:users` (needs `SUPABASE_SERVICE_ROLE_KEY` and `DEMO_PASSWORD`).
5. In Supabase Auth settings set the **Site URL** and add `<your-url>/auth/callback` to the redirect allow-list.

### Environment variables

Placeholders only live in [`.env.example`](.env.example). `NEXT_PUBLIC_*` values are inlined **at build time**: set them before `pnpm build`.

| Name | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_DEMO_MODE` | browser (build) | Exactly `true` = synthetic portals. Unset or `false` = real mode (sign-in required). |
| `NEXT_PUBLIC_SITE_URL` | browser (build) | Base URL of emailed links (https, or `http://localhost`). Required by Register and Forgot password in any production build; allow-list it in Supabase Auth. On Vercel the production domain is used as a fallback. |
| `NEXT_PUBLIC_SUPABASE_URL` | browser | Supabase project URL (real mode) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser | Publishable key; Row Level Security protects data |
| `SUPABASE_SERVICE_ROLE_KEY` | server/scripts only | Admin key for seeding. Never expose it or set it on a public deployment unless needed. |
| `DEMO_PASSWORD` | scripts only | Password for the synthetic demo accounts |
| `AI_PROVIDER` | server only | `rules` (default) or `gemini` |
| `GEMINI_API_KEY` | server only | Optional; absent means the rule-based fallback |

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` / `build` / `start` | Development server / production build / production server |
| `pnpm typecheck` / `lint` / `format:check` | Type check / ESLint / Prettier check |
| `pnpm test` | Vitest: RLS tests on in-memory Postgres, logic and component tests |
| `pnpm test:e2e` | Playwright (desktop 1280 and mobile 360); needs a demo-mode build served with `next start` |
| `pnpm check` | typecheck + lint + unit tests |
| `pnpm seed:users` / `seed:scenario` / `verify:live` | Supabase dev helpers (synthetic data; need `.env.local`) |

Browser tests run against a production build with the demo flag inlined:

```powershell
$env:NEXT_PUBLIC_DEMO_MODE="true"; pnpm build; pnpm exec next start -p 3100
$env:E2E_BASE_URL="http://localhost:3100"; pnpm test:e2e
```

Recorded test results and what was **not** tested: [docs/TESTING.md](docs/TESTING.md).

## Deployment

The app targets Vercel with a hosted Supabase project ([ADR-0008](docs/DECISIONS.md)). Step-by-step import, environment variables and verification: [docs/VERCEL_DEPLOYMENT.md](docs/VERCEL_DEPLOYMENT.md). Pre-deployment security checklist: [docs/security/DEPLOYMENT_SECURITY_CHECKLIST.md](docs/security/DEPLOYMENT_SECURITY_CHECKLIST.md).

## Security and privacy

- No secrets, `.env` files or real personal data in the repository; `.env.example` holds empty placeholders only.
- Server-side authorization and Row Level Security on every table; staff roles are never self-assigned.
- Security audit, threat model and vulnerability register: [docs/security/](docs/security/). This is a prototype and is **not** certified for real emergency use.
- Please report suspected vulnerabilities to the maintainer privately rather than in a public issue. **[UNRESOLVED]** a dedicated security contact has not been set up yet.

## Limitations

- All flood data is simulated; nothing is live, predicted or officially sourced.
- Some pages still show prototype data in real mode (for example `/government/rescue`); see [HANDOFF.md](HANDOFF.md).
- Offline sync, email delivery verification, accessibility audit (WCAG 2.2 AA is a target, partly tested) and performance targets are not complete.
- The brand logo is a working mark, not a final asset ([ADR-0024](docs/DECISIONS.md)).

## Competition materials

| Item | Location |
| --- | --- |
| Presentation deck | [`presentation/`](presentation/) |
| Demo video (MP4) and thumbnail | [`video/final/`](video/final/) |
| Research files and source list | [`research/`](research/) |
| Submission notes | [`submission/`](submission/) |
| Original concept brief | [`docs/source/`](docs/source/) |

## Data attribution

Maps: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL). Administrative boundaries: OCHA / WFP SDI via the Humanitarian Data Exchange (CC BY-IGO), simplified for display and not survey-grade. Research notes cite their sources on each page.

## License

[MIT](LICENSE) for this repository's source code and original documentation. Third-party material keeps its own terms and is not relicensed by this file: map tiles and boundary data (see [Data attribution](#data-attribution)), and the sources cited in the research notes. The logo is a working mark, not a final brand asset ([ADR-0024](docs/DECISIONS.md)).

## Project docs

[HANDOFF.md](HANDOFF.md) (current state) · [docs/DEVELOPMENT_SETUP.md](docs/DEVELOPMENT_SETUP.md) · [docs/APPLICATION_FOUNDATION.md](docs/APPLICATION_FOUNDATION.md) · [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) · [docs/ROADMAP.md](docs/ROADMAP.md) · [docs/DECISIONS.md](docs/DECISIONS.md) · [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md) (AI-assistant instructions used during development)
