-- 0011: geographic fields for the Pakistan map (Phase 10.1). ADDITIVE ONLY: nullable columns + CHECK constraints + indexes.
-- No PostGIS (not an approved dependency): plain numeric lat/lon with range checks, bounding-box queries use the indexes below.
-- No policy changes: every new column lives on a row already protected by existing RLS, so visibility is unchanged:
--   shelters/alerts: public-when-verified/published (as before); help_requests: owner + staff + accepted responder (as before);
--   needs: verified de-identified rows only (as before) and gets DISTRICT-level codes only, never coordinates.
-- NOT applied to any remote project without separate approval.

-- Pakistan bounding box (matches src/lib/maps/configuration.ts): lat 23.4..37.2, lon 60.7..77.9
create domain public.pk_lat as numeric(9, 6) check (value between 23.4 and 37.2);
create domain public.pk_lon as numeric(9, 6) check (value between 60.7 and 77.9);
-- precision tells readers how exact a position is; only 'exact' may be shown to authorised responders,
-- everyone else gets 'district' (area) granularity.
create type public.location_precision as enum ('exact', 'approximate', 'district');

-- shelters: public facility positions (published only after verification by existing policies)
alter table public.shelters
  add column latitude public.pk_lat,
  add column longitude public.pk_lon,
  add column province_code text check (province_code ~ '^PK[0-9]{2}$'),
  add column district_code text check (district_code ~ '^PK[0-9]{4}$'),
  add column location_precision public.location_precision not null default 'exact',
  add constraint shelters_coords_pair check ((latitude is null) = (longitude is null));

-- alerts: area granularity only (an official warning covers an area, not a point)
alter table public.alerts
  add column province_code text check (province_code ~ '^PK[0-9]{2}$'),
  add column district_code text check (district_code ~ '^PK[0-9]{4}$');

-- help_requests: PRIVATE. Coordinates are optional, default precision is approximate, and they are only ever readable
-- through the existing help_requests policies. They must never be placed in a public/donor view or sent to the AI provider.
alter table public.help_requests
  add column latitude public.pk_lat,
  add column longitude public.pk_lon,
  add column district_code text check (district_code ~ '^PK[0-9]{4}$'),
  add column location_precision public.location_precision not null default 'approximate',
  add constraint help_requests_coords_pair check ((latitude is null) = (longitude is null));

-- damage_reports: same privacy class as help requests
alter table public.damage_reports
  add column latitude public.pk_lat,
  add column longitude public.pk_lon,
  add column district_code text check (district_code ~ '^PK[0-9]{4}$'),
  add column location_precision public.location_precision not null default 'approximate',
  add constraint damage_reports_coords_pair check ((latitude is null) = (longitude is null));

-- needs: donor-visible, de-identified => district code ONLY (no coordinates column by design)
alter table public.needs
  add column district_code text check (district_code ~ '^PK[0-9]{4}$');

-- affected_areas.geojson already exists; constrain it to a Polygon/MultiPolygon so arbitrary JSON cannot be stored
alter table public.affected_areas
  add column province_code text check (province_code ~ '^PK[0-9]{2}$'),
  add column district_code text check (district_code ~ '^PK[0-9]{4}$'),
  add constraint affected_areas_geojson_shape check (
    jsonb_typeof(geojson) = 'object'
    and geojson ->> 'type' in ('Polygon', 'MultiPolygon')
    and jsonb_typeof(geojson -> 'coordinates') = 'array'
    and pg_column_size(geojson) <= 200000
  ) not valid; -- NOT VALID: existing simulated rows are checked by the seed/tests; new writes are enforced

create index shelters_coords_idx on public.shelters (latitude, longitude) where latitude is not null;
create index shelters_district_idx on public.shelters (district_code);
create index alerts_district_idx on public.alerts (district_code);
create index help_requests_district_idx on public.help_requests (district_code);
create index needs_district_idx on public.needs (district_code);
