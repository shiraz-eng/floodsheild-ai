# Map verification (2026-12-02)
| Check | Result |
|---|---|
| typecheck, lint, prettier | pass |
| Vitest unit/component/AI | pass (incl. `tests/unit/maps-geo.test.ts`) |
| DB suite incl. `tests/db/map-coordinates.test.ts` (7 tests) | pass (104 + 7; run with `--hookTimeout=60000 --maxWorkers=2`, the parallel-load timeout flake remains undiagnosed) |
| Demo build + full Playwright (desktop + mobile) | 62 passed, 50 skipped (real-mode specs need a configured environment) |
| Map specs `tests/e2e/maps.spec.ts` | OSM tiles requested from `tile.openstreetmap.org` only and rendered; attribution; boundaries; filters/search; layers; list view; tile-failure and boundary-failure banners; government/NGO/donor maps |
| Real-mode build (`NEXT_PUBLIC_DEMO_MODE=false`) | pass |
| Screenshots | `design/screenshots/maps/{citizen,government,ngo,donor,mobile}/` (real browser captures; tile images depend on network) |

**Not verified:** real-mode maps against the dev database with real JWTs (migration 0011 is not applied remotely, so shelters have no coordinates there and real-mode markers would be empty); performance measurement; screen-reader testing; slow-network and many-marker behaviour; production tile load. No performance numbers are claimed.
