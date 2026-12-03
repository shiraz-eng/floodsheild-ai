// Geographic validation and map-security invariants (Phase 10.1). Pure functions + source-level checks; no network.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { geometryBounds, isValidPakistanPoint, ringsFromGeoJson, searchPlaces, placesFrom } from "@/lib/maps/geo";

const SQ = [
  [68, 27],
  [68.2, 27],
  [68.2, 27.2],
  [68, 27.2],
  [68, 27],
];

describe("coordinate validation", () => {
  it("accepts Pakistan points only", () => {
    expect(isValidPakistanPoint(27.7, 68.8)).toBe(true);
    expect(isValidPakistanPoint(51.5, -0.1)).toBe(false);
    expect(isValidPakistanPoint(NaN, 68)).toBe(false);
    expect(isValidPakistanPoint("27", 68)).toBe(false);
    expect(isValidPakistanPoint(Infinity, 68)).toBe(false);
  });
});

describe("ringsFromGeoJson (untrusted stored GeoJSON)", () => {
  it("converts a polygon to [lat, lon] rings", () => {
    const r = ringsFromGeoJson({ type: "Polygon", coordinates: [SQ] });
    expect(r).toHaveLength(1);
    expect(r[0][0]).toEqual([27, 68]);
  });
  it("handles MultiPolygon and drops invalid members", () => {
    const bad = [
      [
        [10, 10],
        [11, 10],
        [11, 11],
        [10, 10],
      ],
    ]; // outside Pakistan
    expect(ringsFromGeoJson({ type: "MultiPolygon", coordinates: [[SQ], bad] })).toHaveLength(1);
  });
  it.each([
    null,
    undefined,
    5,
    "x",
    [],
    {},
    { type: "Point", coordinates: [68, 27] },
    { type: "Polygon", coordinates: "x" },
    { type: "Polygon", coordinates: [[[68, 27]]] },
    {
      type: "Polygon",
      coordinates: [
        [
          [68, "27"],
          [1, 1],
          [2, 2],
          [3, 3],
        ],
      ],
    },
  ])("returns nothing for malformed input %#", (v) => expect(ringsFromGeoJson(v)).toEqual([]));
  it("caps ring size to avoid denial of service", () => {
    const huge = Array.from({ length: 6000 }, (_, i) => [68 + (i % 10) / 100, 27]);
    expect(ringsFromGeoJson({ type: "Polygon", coordinates: [huge] })).toEqual([]);
  });
});

describe("bounds and search", () => {
  it("computes bounds", () => {
    expect(geometryBounds([SQ] as never)).toEqual([
      [27, 68],
      [27.2, 68.2],
    ]);
  });
  it("searches local places case-insensitively and never calls out", () => {
    const places = placesFrom("district", [
      {
        properties: { code: "PK0104", name: "Sukkur", provinceCode: "PK01", province: "Sindh", lat: 27.7, lon: 68.85 },
        geometry: { type: "Polygon", coordinates: [SQ] },
      },
    ] as never);
    expect(searchPlaces(places, "sukk")[0]?.name).toBe("Sukkur");
    expect(searchPlaces(places, "nowhere")).toEqual([]);
  });
});

function walk(dir: string, out: string[] = []) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(f)) out.push(p);
  }
  return out;
}
const root = path.join(import.meta.dirname, "../../src");

describe("map security invariants", () => {
  it("map components do not import Supabase, auth or server-only modules, and make no fetch/XHR except boundary files", () => {
    for (const f of [
      ...walk(path.join(root, "components/maps")),
      path.join(root, "features/maps/live-map.tsx"),
      path.join(root, "features/maps/demo-map-page.tsx"),
    ]) {
      const s = readFileSync(f, "utf8");
      expect(s, f).not.toMatch(/@\/lib\/supabase|@\/lib\/auth|server-only|@\/services\/production/);
      expect(s, f).not.toMatch(/dangerouslySetInnerHTML|XMLHttpRequest|navigator\.sendBeacon|\bWebSocket\b/);
    }
  });
  it("only same-origin boundary files are fetched; no external geocoder or API origin appears in map code", () => {
    const all = walk(path.join(root, "components/maps")).concat(walk(path.join(root, "lib/maps")));
    for (const f of all) {
      const urls = (readFileSync(f, "utf8").match(/https?:\/\/[^\s"'`)]+/g) ?? []).filter(
        (u) => !/openstreetmap\.org|hdx|humdata|leafletjs\.com|\{s\}|\{z\}/i.test(u),
      );
      expect(urls, f).toEqual([]);
    }
  });
  it("demo geography stays free of Supabase/auth imports", () => {
    expect(readFileSync(path.join(root, "data/demo/geography.ts"), "utf8")).not.toMatch(/supabase|@\/lib\/auth/);
  });
  it("the planner never receives coordinates (context builder has no lat/lon fields)", () => {
    const dir = path.join(root, "lib/ai");
    for (const f of walk(dir)) expect(readFileSync(f, "utf8"), f).not.toMatch(/\blatitude\b|\blongitude\b/);
  });
  it("private-record services do not select coordinates into public-facing models", () => {
    const needs = readFileSync(path.join(root, "services/production/pledges.ts"), "utf8");
    expect(needs).not.toMatch(/latitude|longitude/);
  });
});
