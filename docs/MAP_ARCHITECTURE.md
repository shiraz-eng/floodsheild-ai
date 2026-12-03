# Map architecture (Phase 10.1)
Status: built and verified in demo mode; real mode builds but is **not browser-verified against the dev database**.

## Stack
Leaflet 1.9 + react-leaflet 5 (already approved under ADR-0027; no new mapping dependency). Basemap: OpenStreetMap standard tiles (ADR-0035). Boundaries: bundled GeoJSON in `public/geo/` (see `MAP_DATA_SOURCES.md`). No PostGIS, no external geocoder, no service worker, no offline tiles.

## Components
- `src/components/maps/pakistan-map.tsx`: Leaflet client component (TileLayer + tile-error handler, province/district GeoJSON with highlight, overlay polygons with tooltips, divIcon markers built from static glyphs only, `ResizeObserver` → `invalidateSize`).
- `src/components/maps/map-shell.tsx`: shared workspace (search, province/district filters, layer toggles, legend, Map/List toggle, reset, fullscreen, optional geolocation, tile/boundary failure banners, simulated/freshness line, source note). Imported dynamically with `ssr: false`.
- `src/components/maps/map-panel.tsx`: demo-mode wrapper (kept API for existing pages).
- `src/features/maps/{map-page,live-map,demo-map-page}.tsx`: real-mode server component reading through the caller's RLS client and handing serializable markers/overlays to the client; demo variant uses `src/data/demo/*`.
- `src/lib/maps/{configuration,geo,types}.ts`: Pakistan bounds, tile config, validation (`isValidPakistanPoint`, `ringsFromGeoJson`), place search, view models.
- `src/services/production/map-data.ts`: `shelterMarkers()`, `affectedAreaOverlays()` (server-only).

## Data flow (real mode)
server component → RLS client → rows → validation (range, ring size, Polygon/MultiPolygon only) → serializable props → `LiveMap`. The client never fetches records and never imports Supabase/auth (asserted by `tests/unit/maps-geo.test.ts`).

## Routes
`/citizen/map`, `/government/map` (Flood Intelligence Map), `/rescue/map` (Operations Map), `/donor/map` (Impact Map). Government gained one sidebar entry; rescue and donor gained one each (nav test updated).

## Not built / limits
Assignment, request, distribution and need layers are **not mapped** (no coordinates are stored for them yet, or they must stay private). Marker clustering, routing and live flood extents are out of scope. Tile load depends on OSM availability; failure shows a banner and the list view still works.
