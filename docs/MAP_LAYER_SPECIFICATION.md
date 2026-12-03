# Map layer specification
Every layer entry carries `simulated`; styles use shape/glyph/dash as well as colour (`src/lib/maps/types.ts`).
| Layer | Kind | Glyph/style | Visible to | Source today |
|---|---|---|---|---|
| Province / district boundaries | base GeoJSON | grey outline, highlight on filter | all | HDX (bundled) |
| Simulated risk zones / Affected areas | overlay `scenario` | orange dotted | all authenticated roles (RLS `areas_read`) | synthetic |
| Risk areas (non-simulated) | overlay `risk` | yellow dashed | same | none yet |
| Official warning area / Observed extent | overlay `warning`/`extent` | red / blue | defined, **no data source yet** | none |
| Shelters | marker `shelter` "H" circle | green | citizens/donors: verified only (RLS); responders/government: all | database |
| Requests, rescue operations, distribution, needs, recovery | marker kinds defined | — | **not rendered**: no coordinates/privacy review | none |

Rules: shelter availability is described only as "Space reported (confirm before travelling)"; unverified shelters never appear for public roles; freshness line shown; official warnings, AI guidance and user reports are never drawn as the same layer.
