# Vercel deployment runbook

Hosting decision: [ADR-0008](DECISIONS.md) (Vercel + hosted Supabase). Security checklist to review first: [security/DEPLOYMENT_SECURITY_CHECKLIST.md](security/DEPLOYMENT_SECURITY_CHECKLIST.md). This runbook covers a **real-mode** deployment (sign-in required) against a **development Supabase project with synthetic data only**.

Status: nothing is recorded here as deployed. Fill in the "Result" lines only with what was actually done and observed.

## 0. Before you start

- [ ] The GitHub repository exists and contains the latest commit.
- [ ] Rotate any key that was ever pasted into chat, a terminal or a screenshot (notably the Gemini key). Simplest for the competition: **do not set `GEMINI_API_KEY` at all**; the planner then uses its labelled rule-based fallback.
- [ ] Decide the demo account password and re-run `pnpm seed:users` locally with it (changing `DEMO_PASSWORD` in `.env.local` alone does not change accounts that already exist).
- [ ] Vercel **Hobby** is for non-commercial use; a competition demo fits, a commercial service would not.

## 1. Import the repository (Vercel dashboard)

1. Vercel → **Add New → Project** → install/authorize the Vercel GitHub app for the repository (a private repository works on Hobby).
2. Framework preset: **Next.js** (auto-detected). Install command and build command stay at their defaults (pnpm is detected from `pnpm-lock.yaml` and `packageManager`).
3. Project Settings → General → **Node.js Version: 24.x** (matches development; the repo has no `engines` field).
4. Pick the project name deliberately: the production URL will be `https://<project-name>.vercel.app`.

## 2. Environment variables (Project Settings → Environment Variables)

Set for the **Production** environment. `NEXT_PUBLIC_*` values are inlined at build time, so a change needs a **redeploy**.

| Name | Value | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | the dev project URL | Public by design |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the publishable (anon) key | Public by design; Row Level Security protects data |
| `NEXT_PUBLIC_SITE_URL` | `https://<project-name>.vercel.app` | See "Site URL ordering" below |
| `AI_PROVIDER` | `rules` | Add `gemini` and `GEMINI_API_KEY` only with a rotated key and approval |

Do **not** set:

- `NEXT_PUBLIC_DEMO_MODE` (leave it unset: `true` would serve synthetic portals with no real sessions).
- `SUPABASE_SERVICE_ROLE_KEY` (only the local seeding scripts need it).
- `DEMO_PASSWORD` (scripts only).

**Site URL ordering.** The URL is known only once the project exists. On Vercel, `siteUrl()` ([`src/lib/config/env.ts`](../src/lib/config/env.ts)) falls back to the system variable `VERCEL_PROJECT_PRODUCTION_URL`, so the first deployment can send correct links without `NEXT_PUBLIC_SITE_URL`. Then set `NEXT_PUBLIC_SITE_URL` explicitly and redeploy (also required before adding a custom domain).

## 3. Supabase Auth settings (Supabase dashboard; your action)

Authentication → URL Configuration:

- **Site URL:** `https://<project-name>.vercel.app`
- **Redirect URLs:** add `https://<project-name>.vercel.app/auth/callback`

Check Authentication → Emails / SMTP: the built-in email service is meant for testing, is rate-limited, and may deliver only to addresses on your project team. For judges or other testers to receive confirmation and reset emails you may need custom SMTP. This was not verified for this project ([AUTHENTICATION.md](AUTHENTICATION.md) lists it as unverified).

Migrations `0001`–`0011` must be applied to this project, in order ([`supabase/migrations/`](../supabase/migrations/)).

## 4. Deploy and verify on the deployed URL

Open the site in a private window (signed out) and record what you see.

- [ ] `/` loads; no "demo mode" notice; Sign In and Get Started work.
- [ ] `/api/health` responds.
- [ ] Production URL is public (no Vercel login wall). If there is one, Project Settings → Deployment Protection must allow public access to Production.
- [ ] **Sign-in:** a seeded demo account signs in and lands on its portal; a wrong password shows the generic error.
- [ ] **Registration:** register with a mailbox you control; the page says "If this address can be registered…" (not "Account emails are not available"); the email arrives; its link opens `/auth/callback` and then `/account`.
- [ ] **Password recovery:** Forgot password → email → link → `/reset-password` → set a new password → sign in with it.
- [ ] Portal URLs (`/citizen`, `/government`, `/rescue`, `/donor`, `/account`) redirect to `/login?next=…` when signed out. A browser that still holds an expired session cookie is sent to `/session-expired` instead; that is by design ([`src/lib/supabase/proxy.ts`](../src/lib/supabase/proxy.ts)).
- [ ] Response headers on `/` include a Content-Security-Policy and HSTS (browser dev tools → Network).
- [ ] Runtime logs (Vercel → Logs) show no `[auth] NEXT_PUBLIC_SITE_URL is missing…` line.

Registering creates real rows in the dev Supabase project; use a small number of test accounts and delete them afterwards in the Supabase dashboard (Authentication → Users). `pnpm seed:users --remove` removes only the four demo accounts.

## 5. Known risks of this setup

- The public site talks to a **development** Supabase project; it holds synthetic data only and the four seeded demo accounts share one password. Rotate that password, and delete or disable the demo accounts before any real use.
- Rate limiting is in-memory per server instance, so it is a speed bump, not a guarantee ([security/](security/)).
- Anyone can register a citizen or donor account; staff access still needs approval by an authorized coordinator.

Result of the last deployment attempt: **[UNRESOLVED]** not yet recorded.
