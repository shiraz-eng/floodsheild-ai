# Development Setup

## 1. Prerequisites
- Node.js 24.x (developed on 24.20.0) and pnpm 9.15.9 (`corepack enable` or `npm i -g pnpm@9.15.9`).
- Windows PowerShell commands are shown; adapt for other shells.
- Optional: a Supabase dev project (synthetic data only) for the sign-in shell and live checks.

## 2. Install
```powershell
pnpm install
pnpm exec playwright install chromium   # once, for browser tests/screenshots
```
`pnpm-lock.yaml` is committed-style: install with the lockfile (`pnpm install --frozen-lockfile` in CI).

## 3. Environment
Create `.env.local` (gitignored). Template (`.env.example` should contain the same, with placeholders only):
```
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DEMO_PASSWORD=
AI_PROVIDER=rules
GEMINI_API_KEY=
```
Rules: no quotes, no spaces around `=`, one variable per line. Only `NEXT_PUBLIC_*` values may reach the browser. Use the Supabase `sb_secret_...` key for `SUPABASE_SERVICE_ROLE_KEY` (the legacy JWT service key was rejected by the dev project). Never paste secrets into chat or commit them.

## 4. Run
| Goal | Command |
|---|---|
| Demo mode, hot reload | `pnpm dev` then open `http://localhost:3000` |
| Production-like | `$env:NEXT_PUBLIC_DEMO_MODE="true"; pnpm build; pnpm exec next start -p 3100` |
| Without demo mode | omit the flag (real mode): portals require sign-in (needs Supabase env and applied migrations) |
`NEXT_PUBLIC_DEMO_MODE` is inlined at build time: change it, then rebuild.

## 5. Checks
```powershell
pnpm check            # typecheck + lint + unit tests
pnpm format:check
pnpm build
```
Browser tests (server must be running on the same build):
```powershell
$env:E2E_BASE_URL="http://localhost:3100"; pnpm test:e2e          # desktop + mobile projects
pnpm capture:prototype                                             # 35 pages x 5 widths + screenshots
```

## 6. Supabase (optional)
Migrations are in `supabase/migrations` (0001–0006), seed in `supabase/seed.sql`. Apply via the Supabase CLI/MCP against a **dev** project only. Then `pnpm seed:users` (creates `citizen@`, `government@`, `ngo@`, `donor@demo.floodshield.test`) and `pnpm verify:live` (read-only row-visibility check per role). The RLS test suite (`tests/db`) runs on in-memory Postgres and needs none of this.

## 7. Troubleshooting
- Portals redirect to /login: you are in real mode; set `NEXT_PUBLIC_DEMO_MODE=true` (rebuild) for the synthetic demo, or sign in.
- `seed:users` says "Invalid API key": wrong key type, extra characters, or a different project; the script prints only the key's shape.
- Map shows an empty grey box: Leaflet is client-only; check the browser console and that CSS loaded.
- Type errors about `PageProps`/`LayoutProps`: run `pnpm exec next typegen`.
