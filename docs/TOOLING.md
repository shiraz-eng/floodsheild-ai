# Tooling: Skills & MCP
Nothing here is installed or enabled by this initialization. All `[PROPOSED]`.

## Existing skills (already available, use when relevant)
- `code-review`, `simplify`, `security-review` — before milestones (RLS/PII review matters here).
- `claude-api` — not applicable (Gemini preferred, ADR-0005); revisit only if the provider changes.
- `supabase`, `supabase-postgres-best-practices` — (ADR-0004 Accepted); use when Phase 2 starts.
- `artifact-design` / `dataviz` — dashboards/diagrams for demo or docs.
- `run` — launching the app once one exists.
- `skill-creator` — later, to codify repeatable project workflows.

## MCP candidates (connected in this environment; enable per-need, do not use speculatively)
| MCP | When |
|---|---|
| Supabase | Approved (ADR-0004), not yet used; use dev/branch project, never production data |
| Built-in browser | UI verification of the demo scenario |
| GitHub (`gh` CLI missing) | If repo is hosted on GitHub — install `gh` first |
| Vercel | Optional; recommended host (ADR-0008) but CLI/Git deploy suffices; needs `/mcp` authorization if used. Hostinger not needed |

Not needed now: Shopify, YouTube, Monday, Canva, Upwork, Drive, computer-use.

## Environment (verified 2026-11-30)
git 2.55.0, node 24.20.0, npm 11.19.0, pnpm 9.15.9, python 3.12.10, pip 25.0.1, uv 0.13.9, pdftotext 4.06, VS Code 1.142.0.
Missing: `gh`, `docker`, `psql`, `supabase` CLI, `yarn` — install only when a decision requires them.
