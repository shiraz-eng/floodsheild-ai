// Demo-only geography: SYNTHETIC scenario zones placed near real Indus-corridor places in Sindh (Sukkur, Larkana, Shikarpur, Dadu).
// These polygons are NOT flood extents or forecasts and do not mean those places are flooding. Not importable by production code paths.
import type { MapOverlay } from "@/lib/maps/types";

const RINGS: Record<string, [number, number][]> = {
  "a-riverside": [
    [27.76, 68.8],
    [27.76, 68.91],
    [27.66, 68.92],
    [27.65, 68.82],
  ], // near Sukkur
  "a-zoneb": [
    [27.62, 68.16],
    [27.62, 68.29],
    [27.5, 68.3],
    [27.5, 68.17],
  ], // near Larkana
  "a-north": [
    [28.02, 68.57],
    [28.02, 68.7],
    [27.91, 68.71],
    [27.91, 68.58],
  ], // near Shikarpur
  "a-central": [
    [26.79, 67.71],
    [26.79, 67.84],
    [26.68, 67.85],
    [26.68, 67.72],
  ], // near Dadu
};

export const demoOverlays = (areas: { id: string; name: string; severity: string }[]): MapOverlay[] =>
  areas.flatMap((a) =>
    RINGS[a.id]
      ? [
          {
            id: `ov-${a.id}`,
            kind: "scenario" as const,
            ring: RINGS[a.id],
            label: a.name,
            severity: `${a.severity} risk (simulated)`,
            simulated: true,
          },
        ]
      : [],
  );
