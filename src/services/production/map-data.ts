import "server-only";
import { createClient } from "@/lib/supabase/server";
import { ringsFromGeoJson } from "@/lib/maps/geo";
import type { MapMarker, MapOverlay } from "@/lib/maps/types";
import { unwrap } from "./errors";
import { listShelters } from "./shelters";

/** Shelter markers from RLS-filtered rows (citizens/donors only ever receive verified shelters). Rows without a recorded position are
 *  omitted from the map (they still appear in lists); no position is invented or geocoded. */
export async function shelterMarkers(): Promise<MapMarker[]> {
  return (await listShelters())
    .filter((s) => s.latitude != null && s.longitude != null)
    .map((s) => ({
      id: s.id,
      kind: "shelter" as const,
      lat: s.latitude as number,
      lon: s.longitude as number,
      title: s.name,
      detail: s.available ? "Space reported (confirm before travelling)" : s.verified ? "Not shown as available" : "Not verified",
      verified: s.verified,
      simulated: s.simulated,
    }));
}

/** Affected-area polygons stored per incident. Today these are SIMULATED scenario zones; the `simulated` flag is passed through. */
export async function affectedAreaOverlays(): Promise<MapOverlay[]> {
  const sb = await createClient();
  const rows = unwrap(await sb.from("affected_areas").select("id,name,geojson,severity,simulated").order("name")) as {
    id: string;
    name: string;
    geojson: unknown;
    severity: string;
    simulated: boolean;
  }[];
  return rows.flatMap((r) =>
    ringsFromGeoJson(r.geojson).map((ring, i) => ({
      id: `${r.id}:${i}`,
      kind: r.simulated ? ("scenario" as const) : ("risk" as const),
      ring,
      label: r.name,
      severity: r.severity,
      simulated: r.simulated,
    })),
  );
}
