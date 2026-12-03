# Map data sources
| Layer | Source | Licence / terms | Notes |
|---|---|---|---|
| Basemap tiles | OpenStreetMap standard tiles `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | ODbL data; OSM Tile Usage Policy (light interactive use; no bulk download; attribution required; identifying referrer) | Replaceable via `NEXT_PUBLIC_MAP_TILE_URL` / `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION`. Not suitable for heavy production traffic: move to a self-hosted or paid provider (needs separate approval). |
| Province (7) and district (160) boundaries | OCHA / WFP SDI, HDX dataset `cod-ab-pak`, admin levels 1 and 2 | CC BY-IGO | Simplified by `scripts/simplify-boundaries.mjs` (Douglas-Peucker, 3-decimal coordinates, properties reduced to code/name/parent/centroid). Display only, **not survey-grade**; representation does not imply official recognition. |
| Flood scenario zones | **Synthetic**, `src/data/demo/geography.ts` and seed `affected_areas` | n/a | Placed near real Sindh places (Sukkur, Larkana, Shikarpur, Dadu) for demonstration. Not flood extents, not forecasts. Always labelled simulated. |
| Shelter positions | Synthetic demo coordinates in `scenario.ts` | n/a | Real mode: only coordinates stored in the database; none are geocoded or invented. |

**Not used:** no live flood feed, no official flood-extent API, no external geocoder, no Google/Mapbox. The product therefore has **no live real-time flood data**; any displayed flood area is simulated unless an authorised user enters real data later.

Updating boundaries: download the HDX shapefile/GeoJSON, put `pak_admin1.geojson` and `pak_admin2.geojson` in a folder, run `node scripts/simplify-boundaries.mjs <folder>`, review the diff, commit. Retrieved 2026-12-02 `[VERIFY the retrieval date and HDX version before production]`.
