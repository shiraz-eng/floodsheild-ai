// Display-only simplification of OCHA/WFP Pakistan boundaries (CC BY-IGO, source: WFP SDI via HDX dataset cod-ab-pak).
// Usage: node scripts/simplify-boundaries.mjs <dir with pak_admin1.geojson + pak_admin2.geojson>
// Douglas-Peucker per ring, 3-decimal coordinates (~110 m), properties reduced to code/name/province/centroid.
// The output is for visualization only: not survey-grade, not an authoritative boundary representation.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("pass the extracted boundary directory");
const sq = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
function distSq(p, a, b) {
  let [x, y] = a, dx = b[0] - x, dy = b[1] - y;
  if (dx || dy) {
    const t = Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy)));
    x += dx * t; y += dy * t;
  }
  return sq(p, [x, y]);
}
function rdp(pts, tol) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]], t2 = tol * tol;
  while (stack.length) {
    const [s, e] = stack.pop(); let max = 0, idx = -1;
    for (let i = s + 1; i < e; i++) { const d = distSq(pts[i], pts[s], pts[e]); if (d > max) { max = d; idx = i; } }
    if (max > t2) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const r3 = (n) => Math.round(n * 1000) / 1000;
function ring(r, tol, minArea) {
  const out = rdp(r, tol).map(([x, y]) => [r3(x), r3(y)]);
  if (out.length < 4) return null;
  let a = 0; for (let i = 0; i < out.length - 1; i++) a += out[i][0] * out[i + 1][1] - out[i + 1][0] * out[i][1];
  return Math.abs(a / 2) < minArea ? null : out;
}
function geom(g, tol, minArea) {
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const res = polys.map((p) => p.map((r, i) => ring(r, tol, i === 0 ? minArea : minArea / 4)).filter(Boolean)).filter((p) => p.length && p[0]);
  return res.length === 1 ? { type: "Polygon", coordinates: res[0] } : { type: "MultiPolygon", coordinates: res };
}
function run(file, out, tol, minArea, props) {
  const src = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
  const fc = { type: "FeatureCollection", features: src.features.map((f) => ({ type: "Feature", properties: props(f.properties), geometry: geom(f.geometry, tol, minArea) })) };
  mkdirSync("public/geo", { recursive: true });
  const s = JSON.stringify(fc); writeFileSync(out, s); console.log(out, (s.length / 1024).toFixed(0) + " KB", fc.features.length, "features");
}
run("pak_admin1.geojson", "public/geo/pak-provinces.geojson", 0.02, 0.0004, (p) => ({ code: p.adm1_pcode, name: p.adm1_name, lat: +(+p.center_lat).toFixed(3), lon: +(+p.center_lon).toFixed(3) }));
run("pak_admin2.geojson", "public/geo/pak-districts.geojson", 0.012, 0.0002, (p) => ({ code: p.adm2_pcode, name: p.adm2_name, provinceCode: p.adm1_pcode, province: p.adm1_name, lat: +(+p.center_lat).toFixed(3), lon: +(+p.center_lon).toFixed(3) }));
