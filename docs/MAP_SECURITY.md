# Map security
- **Authorization is server-side.** Real maps read through the caller's RLS client; the client component receives only serializable, already-filtered records. Citizens/donors never receive unverified shelters; private help-request/damage coordinates are not mapped and not exposed to donors (migration 0011 tests).
- **No private citizen location on any shared map.** Help requests and damage reports have optional coordinates, defaulting to `approximate`, protected by existing RLS (owner, government, accepted responder). Needs get a district code only, by design no coordinate columns.
- **Input validation.** DB: `pk_lat/pk_lon` domains (Pakistan bounding box), pair check, province/district code patterns, `affected_areas.geojson` Polygon/MultiPolygon shape and size (NOT VALID: applies to new writes). App: `isValidPakistanPoint`, `ringsFromGeoJson` (drops malformed, out-of-range, over 5000 points, over 20 polygons).
- **XSS.** Marker/tooltip content built from static glyphs and text escaped by React/Leaflet text nodes; no `dangerouslySetInnerHTML` (test).
- **CSP.** The only external origin is the tile origin in `img-src` (derived from `NEXT_PUBLIC_MAP_TILE_URL`); `connect-src 'self'`; boundaries are same-origin. Test: `tests/unit/frontend-security.test.ts`.
- **Geolocation.** Optional, user-initiated, never sent to the server or the AI.
- **AI.** The planner receives no coordinates (test: no `latitude`/`longitude` in `src/lib/ai`).
- **Residual:** OSM tiles reveal viewed tile coordinates and IP to the tile server (inherent; disclose in privacy notice). Real-JWT map tests not run.
