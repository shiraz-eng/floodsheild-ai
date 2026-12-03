# Comparative analysis (RQ4)

Capabilities are recorded **as stated on each system's own page, read 2026-12-02**. "Not verified" = not stated on pages read. This is not a product evaluation or benchmark; FloodShield AI is a prototype with simulated data and no live feeds.

| System (operator) | What it provides (as stated) | Primary audience (as stated) | Pakistan coverage | Citizen help requests / assignment workflow | Notes |
|---|---|---|---|---|---|
| Google Flood Hub (Google Research) | Riverine forecasts up to 7 days; urban flash-flood probability up to 24 h at 20×20 km; free; daily updates | Governments, local aid organisations, communities | **Not verified** (not stated) | Not stated | Public map shows only gauge-verified points; coverage numbers differ between pages (100+ countries/700M vs 150+/2B) |
| NASA Worldview / LANCE flood products | Near-real-time floodwater extent imagery and layers, visualised in Worldview | Officials and relief organisations (per page) | Global imagery; Pakistan-specific products Not verified | Not stated | Satellite optical limits (cloud) documented on other NASA pages; snippet only |
| Copernicus EMS Mapping (EU) | Free satellite-based mapping across preparedness, rapid response (hours–days, 24/7) and recovery | Emergency managers; only authorised users can activate | Not verified | Not stated | On-demand, activation-based |
| GDACS (UN–EC) | Disaster notifications (~25,000 subscribers), Virtual OSOCC coordination platform, satellite-map coordination | Disaster managers worldwide | Not verified | Virtual OSOCC is a coordination platform for responders | Overview page does not mention floods; info "purely indicative" |
| ReliefWeb (UN OCHA) | Curated humanitarian information from 4,000+ sources, API | Humanitarian community | Pakistan disaster pages exist (e.g. 2025) | Information service, not a request-handling workflow | Source for situation reports |
| **FloodShield AI (prototype)** | Role-based portals; official alerts vs user reports vs AI guidance kept distinct; verified shelters; assignment, pledge workflows (real mode built); maps; advisory AI planner with rules fallback | Citizens, government, rescue/NGO, donors (design intent) | Real boundaries; **flood zones simulated** | Yes in design; real-mode workflows not verified end-to-end against the dev DB | No live feed, no prediction, no government partnership |

## Reading the table
- The compared systems operate mainly at the hazard-information, mapping and global-coordination layers. In the pages read, none describes a single workflow that connects citizen requests, official warnings, shelter verification, responder assignment, donor pledges and recovery with human-authorised AI advice. That is the gap FloodShield addresses; absence of evidence in pages read is not proof that no such system exists.
- FloodShield does **not** compete on forecasting, satellite mapping or global alerting; it would need to consume such feeds (not built; any integration needs verified licensing and data agreements, `[PROPOSED]`).
