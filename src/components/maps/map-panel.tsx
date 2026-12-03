"use client";
// Demo-mode map: real Pakistan basemap + synthetic scenario zones/shelters (labelled simulated). Real-mode maps use MapShell directly
// with server-authorized records (src/features/maps). Replaces the former fictional-grid map.
import { MapShell } from "@/components/maps/map-shell";
import { fmtDateTime } from "@/lib/utilities/format";
import { scenario } from "@/data/demo/scenario";
import { demoOverlays } from "@/data/demo/geography";
import type { LayerDef, MapMarker } from "@/lib/maps/types";
import type { Shelter } from "@/types/domain";

const LAYERS: LayerDef[] = [
  { id: "scenario", label: "Simulated risk zones", type: "overlay", match: "scenario" },
  { id: "shelters", label: "Shelters", type: "marker", match: "shelter" },
];

export function MapPanel({
  shelters,
  selected,
  onSelect,
  height = 420,
  controls = true,
  label = "Simulated flood map",
}: {
  shelters: Shelter[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  height?: number;
  controls?: boolean;
  label?: string;
}) {
  const markers: MapMarker[] = shelters.map((s) => ({
    id: s.id,
    kind: "shelter",
    lat: s.pos[0],
    lon: s.pos[1],
    title: s.name,
    verified: s.verification === "verified",
    simulated: true,
  }));
  return (
    <MapShell
      markers={markers}
      overlays={demoOverlays(scenario.areas)}
      layers={LAYERS}
      label={label}
      height={height}
      simulated
      freshness={`Last updated ${fmtDateTime(scenario.now)} (scenario time)`}
      selectedId={selected}
      onSelect={onSelect}
      compact={!controls}
      sourceNote="Zones are synthetic placements near real Sindh places for demonstration; they are not flood extents or forecasts."
    />
  );
}
