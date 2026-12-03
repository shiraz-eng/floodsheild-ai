# UI Verification Report
Date: 2026-12-02. Only checks actually run are listed. Environment: Windows, Chromium via Playwright, production build served with `next start`. **Prototype**: no backend behavior was verified.

## Run and results
| Check | Command / method | Result |
|---|---|---|
| Type check | `pnpm typecheck` | clean |
| Lint | `pnpm lint` | clean |
| Unit/RLS tests | `pnpm test` | 55/55 pass (33 RLS on PGlite + 22 design-token contrast/sync) |
| Production build | `pnpm build` | success; 42 routes generated |
| Page load, all 35 pages | `scripts/capture-prototype.ts` | HTTP 200, expected h1, **0 browser console errors** on all 35 |
| Horizontal overflow | same script, widths 375/768/1280/1440/1920 | **none** on all 35 pages at all 5 widths (two pages overflowed at 375 earlier and were fixed: grid children min-width) |
| Individual screenshots | same script | 70 PNGs: 35 desktop (1440) + 35 mobile (375), full page, in `design/screenshots/{citizen,government}/` and `.../mobile/`; report: `design/screenshots/capture-report.json` |
| Interaction tests | `tests/e2e/prototype.spec.ts --project=desktop` | 15/15 pass |
| Structural a11y | same suite: all 35 pages have one `h1`, one `main`, `html lang`, every form control and button/link has an accessible name | pass |
| Keyboard | same suite: first Tab lands on an element with a non-`none` outline | pass (one check only) |
| Token contrast | contrast test, 22 pairs | AA met (text 4.5:1, control borders/focus 3:1) after one token change |

Interaction tests cover: portal/nav links, sidebar collapse, mobile drawer, form validation, online submit (not "Received" until ack), offline save ("Saved on device" until reconnect), simulated server error, cross-portal visibility (citizen submit → Government queue; Government verify → citizen detail), search + tabs, shelter dialog validation, alert publish needs authorization, planner AI/fallback labels and sections, SIMULATED banner presence.
Reference consistency was judged by eye on the desktop dashboards (navy sidebar, white cards, status colors, layout rhythm match the reference language); no pixel comparison was done and the reference's exact chrome and illustration are not reproduced.

## Not done / limitations (do not read as compliance)
- **No axe or other automated WCAG scan** (not installed); **no screen-reader testing**; **no full keyboard walk-through** of every page; contrast verified for token pairs only, not every rendered element.
- WCAG 2.2 AA is a **target**; compliance is **not claimed**.
- Browsers: Chromium only (no Firefox/WebKit, no real phone). The 375 px results are an emulated viewport.
- Leaflet map markers are focusable but the map is not fully keyboard-operable for panning; the list views beside the maps are the accessible equivalent.
- Charts have a data-table alternative on Analytics only for the trend chart.
- Performance targets (PF-1..9) were **not measured** for the prototype.
- Existing `tests/e2e/shell.spec.ts` (login shell) was not re-run in this pass.
- Not committed; git state not checked (the folder was not confirmed as a repository).

## Issues found and fixed during verification
1. React error #185 (render loop) on pages whose store selectors built new arrays — fixed by caching selector results per store snapshot.
2. Horizontal overflow at 375 px on Command Center and Report Details — fixed with `min-width: 0` on grid children and wrapping card headers.
3. "Active incidents" KPI counted a monitoring incident — now counts responding/active only.
4. Test selector bug ("Update" matched a "Last updated" sort button) — test fixed.
