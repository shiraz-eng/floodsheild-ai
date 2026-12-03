// DEV/demo only. Gives the SYNTHETIC scenario rows real-world positions near the Indus corridor (Sindh) so the map can draw them.
// Zones are not flood extents or forecasts; shelters are fictional. Writes with the service role: run only against the dev project.
// node --env-file=.env.local video/scripts/seed-demo-geography.mjs
import { createClient } from "@supabase/supabase-js";
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const poly = (r) => ({ type: "Polygon", coordinates: [[...r.map(([lat, lon]) => [lon, lat]), [r[0][1], r[0][0]]]] });
const areas = {
  "00000000-0000-4000-8000-0000000000d1": poly([[28.02, 68.57], [28.02, 68.7], [27.91, 68.71], [27.91, 68.58]]), // Zone North, near Shikarpur
  "00000000-0000-4000-8000-0000000000d2": poly([[27.76, 68.8], [27.76, 68.91], [27.66, 68.92], [27.65, 68.82]]), // Zone East, near Sukkur
};
const shelters = {
  "00000000-0000-4000-8000-0000000000a1": { latitude: 27.955, longitude: 68.635 },
  "00000000-0000-4000-8000-0000000000a2": { latitude: 27.705, longitude: 68.86 },
};
for (const [id, geojson] of Object.entries(areas)) {
  const r = await sb.from("affected_areas").update({ geojson }).eq("id", id).select("id");
  console.log("area", id.slice(-2), r.error?.message ?? r.data.length);
}
for (const [id, v] of Object.entries(shelters)) {
  const r = await sb.from("shelters").update({ ...v, location_precision: "exact" }).eq("id", id).select("id");
  console.log("shelter", id.slice(-2), r.error?.message ?? r.data.length);
}
