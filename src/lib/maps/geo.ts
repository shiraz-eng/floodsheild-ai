// Pure geographic helpers (client- and server-safe): coordinate validation, bounds and place search.
import { PAKISTAN } from "./configuration";

export type LatLon = [number, number];
export type Bounds = [LatLon, LatLon];

export interface Place {
  kind: "province" | "district";
  code: string;
  name: string;
  province?: string;
  provinceCode?: string;
  lat: number;
  lon: number;
  bounds: Bounds;
}

/** Valid WGS84 numbers inside the Pakistan bounding box (a coarse sanity check, not a border test). */
export function isValidPakistanPoint(lat: unknown, lon: unknown): lat is number {
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  const [[s, w], [n, e]] = PAKISTAN.bounds;
  return lat >= s && lat <= n && lon >= w && lon <= e;
}

type Coords = number[] | Coords[];
export function geometryBounds(coords: Coords): Bounds {
  let s = 90,
    w = 180,
    n = -90,
    e = -180;
  const walk = (c: Coords) => {
    if (typeof c[0] === "number") {
      const [x, y] = c as number[];
      if (y < s) s = y;
      if (y > n) n = y;
      if (x < w) w = x;
      if (x > e) e = x;
    } else (c as Coords[]).forEach(walk);
  };
  walk(coords);
  return [
    [s, w],
    [n, e],
  ];
}

export interface FeatureLike {
  type?: "Feature";
  properties: Record<string, unknown>;
  geometry: { type?: string; coordinates: Coords };
}
export interface FeatureCollectionLike {
  type: "FeatureCollection";
  features: FeatureLike[];
}
export function placesFrom(kind: Place["kind"], features: FeatureLike[]): Place[] {
  return features.map((f) => ({
    kind,
    code: String(f.properties.code),
    name: String(f.properties.name),
    province: f.properties.province ? String(f.properties.province) : undefined,
    provinceCode: f.properties.provinceCode ? String(f.properties.provinceCode) : undefined,
    lat: Number(f.properties.lat),
    lon: Number(f.properties.lon),
    bounds: geometryBounds(f.geometry.coordinates),
  }));
}

/** Case-insensitive prefix/substring search over place names, prefix matches first. Local only: nothing is sent to a geocoder. */
export function searchPlaces(places: Place[], query: string, limit = 8): Place[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const starts: Place[] = [];
  const contains: Place[] = [];
  for (const p of places) {
    const n = p.name.toLowerCase();
    if (n.startsWith(q)) starts.push(p);
    else if (n.includes(q)) contains.push(p);
  }
  return [...starts, ...contains].slice(0, limit);
}

/** Converts a stored GeoJSON Polygon/MultiPolygon into validated [lat, lon] outer rings. Anything malformed or outside Pakistan is dropped
 *  (never rendered), so untrusted/legacy JSON cannot produce a broken or misleading map. */
export function ringsFromGeoJson(g: unknown): LatLon[][] {
  if (!g || typeof g !== "object") return [];
  const { type, coordinates } = g as { type?: unknown; coordinates?: unknown };
  const polys = type === "Polygon" ? [coordinates] : type === "MultiPolygon" && Array.isArray(coordinates) ? coordinates : [];
  const out: LatLon[][] = [];
  for (const poly of polys.slice(0, 20)) {
    const outer = Array.isArray(poly) ? poly[0] : null;
    if (!Array.isArray(outer) || outer.length < 4 || outer.length > 5000) continue;
    const ring: LatLon[] = [];
    for (const pt of outer) {
      if (!Array.isArray(pt) || !isValidPakistanPoint(pt[1], pt[0]) || typeof pt[0] !== "number") {
        ring.length = 0;
        break;
      }
      ring.push([pt[1], pt[0]]); // GeoJSON is [lon, lat]
    }
    if (ring.length >= 4) out.push(ring);
  }
  return out;
}
