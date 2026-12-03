"use client";
// Real-mode map: receives only already-authorized, serializable records from a server component. No fetching, no Supabase here.
import { MapShell } from "@/components/maps/map-shell";
import type { LayerDef, MapMarker, MapOverlay } from "@/lib/maps/types";

const LAYERS: LayerDef[] = [
  { id: "areas", label: "Affected areas", type: "overlay", match: "scenario" },
  { id: "risk", label: "Risk areas", type: "overlay", match: "risk" },
  { id: "shelters", label: "Shelters", type: "marker", match: "shelter" },
];

export function LiveMap({
  markers,
  overlays,
  label,
  height = 560,
  freshness,
  sourceNote,
}: {
  markers: MapMarker[];
  overlays: MapOverlay[];
  label: string;
  height?: number;
  freshness?: string;
  sourceNote?: string;
}) {
  const simulated = markers.some((m) => m.simulated) || overlays.some((o) => o.simulated);
  return (
    <MapShell
      markers={markers}
      overlays={overlays}
      layers={LAYERS}
      label={label}
      height={height}
      simulated={simulated}
      freshness={freshness}
      sourceNote={sourceNote}
    />
  );
}
