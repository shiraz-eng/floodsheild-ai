# Route Map
**Phase 5 update:** the Phase 4 prototype routes moved from `/prototype/<portal>/...` to `/<portal>/...` (route group `(portals)`); `/prototype/*` redirects to the new paths; the old `/[role]` placeholder was removed; `/rescue` and `/donor` are deferred shells. Portals render only in explicit demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) and have no authentication yet (Phase 6). Source: `src/app/(portals)/**/page.tsx`. Dynamic routes render client views inside `<Suspense>` (Next 16 Cache Components) and accept unknown ids (a runtime-created request such as `REQ-013` resolves).

```
/                                  landing + portal chooser (also /rescue, /donor deferred shells)
/citizen                 01 dashboard
  /alerts            02            /alerts/[id]            03
  /map               04            /help                   05
  /requests          06            /requests/[id]          07
  /shelters          08            /shelters/[id]          09
  /guidance          10            /planner                11
  /damage            12            /recovery               13
  /offline           14            /notifications          15
  /settings          16
/government              01 command center
  /incidents         02            /incidents/[id]         03
  /alerts            04            /alerts/new             05
  /reports           06            /reports/[id]           07
  /rescue            08            /rescue/[id]            09
  /resources         10            /shelters               11
  /ngos              12            /relief                 13
  /recovery          14            /planner                15
  /analytics         16            /audit                  17
  /notifications     18            /settings               19
```
Cross-links: alert ↔ shelters; request ↔ report (same `REQ-###` id in both portals); report → rescue assignment; planner evidence chips → alert pages; account menu switches portals; Sign out → `/login`.
Build result: 42 static/partial-prerender routes generated (35 portal pages + chooser + existing app routes).
