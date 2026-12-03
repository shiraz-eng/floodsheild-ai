# Research gap analysis (RQ6)

## Gap statement (bounded)
In the sources read, existing flood tools address (a) **forecasting and hazard alerting** (Google Flood Hub, GDACS), (b) **satellite mapping of flood extent** (NASA LANCE/Worldview, Copernicus EMS) and (c) **humanitarian information sharing** (ReliefWeb). The Pakistan institutional sources describe national coordination (NDMA, NEOC) and forecasting/warning (PMD-FFD). We did not find, in those pages, a single role-based workflow that links **citizen help requests, official warnings, verified shelters, responder assignment, donor pledges and recovery tracking**, with **AI guidance kept visibly separate from official warnings and human-authorised before action**. The literature adds that AI tools for flood adaptation suffer from transferability, participation and exclusion problems (S16).

## Gap table
| Layer | Covered by | FloodShield contribution (prototype) | Evidence / status |
|---|---|---|---|
| Hazard forecast | Flood Hub, PMD-FFD | None (no forecast feed) | Not built; not claimed |
| Flood extent | NASA, Copernicus | None (synthetic zones, labelled) | Not built; not claimed |
| Information library | ReliefWeb | None | n/a |
| Citizen-to-responder coordination | Not found in pages read | Help request → verification → assignment → status; "received" only after confirmed delivery | Implemented; demo (simulated) verified; real mode built, not browser-verified vs dev DB |
| Trust separation (official / AI / user report) | Not found in pages read | Distinct data model and UI classes | Implemented; demo screenshots |
| Advisory AI with fallback | Flood Hub is forecasting AI, different purpose | Planner with evidence, uncertainty, human-review flag, rules fallback | Implemented; live model reliability unproven |
| Recovery/relief/donor visibility | Not found in pages read | Donor pledges (pledged vs delivered separate), relief/recovery pages | Built in real mode; recovery/relief UI incomplete |

## Caveats
- A targeted search cannot prove absence; competitor capabilities were not exhaustively tested.
- This is a **product gap in coordination workflow**, not a proven academic research gap; no controlled evaluation or user study exists.
- No impact claims: no field deployment, no users, no measured outcomes.
