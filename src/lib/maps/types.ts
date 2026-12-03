// Map view models. Kept free of Supabase/auth imports so demo and real data share them. Every record carries `simulated`.
export type MarkerKind = "shelter" | "request" | "assignment" | "distribution" | "need" | "incident" | "recovery";
export type OverlayKind = "warning" | "extent" | "risk" | "scenario";

export interface MapMarker {
  id: string;
  kind: MarkerKind;
  lat: number;
  lon: number;
  title: string;
  detail?: string;
  verified?: boolean;
  simulated: boolean;
}
export interface MapOverlay {
  id: string;
  kind: OverlayKind;
  /** [lat, lon] ring */
  ring: [number, number][];
  label: string;
  /** source-defined classification text (shown, never color alone) */
  severity?: string;
  simulated: boolean;
}
export interface LayerDef {
  id: string;
  label: string;
  type: "marker" | "overlay";
  /** marker kind or overlay kind this layer controls */
  match: MarkerKind | OverlayKind;
}

export const KIND_STYLE: Record<MarkerKind, { glyph: string; color: string; shape: "circle" | "square" | "diamond"; label: string }> = {
  shelter: { glyph: "H", color: "#16A34A", shape: "circle", label: "Shelter" },
  request: { glyph: "!", color: "#64748B", shape: "square", label: "Assistance request" },
  assignment: { glyph: "R", color: "#0891B2", shape: "diamond", label: "Rescue operation" },
  distribution: { glyph: "D", color: "#7C3AED", shape: "square", label: "Relief distribution" },
  need: { glyph: "N", color: "#B45309", shape: "circle", label: "Verified need" },
  incident: { glyph: "I", color: "#DC2626", shape: "diamond", label: "Incident" },
  recovery: { glyph: "C", color: "#0F766E", shape: "circle", label: "Recovery" },
};
export const OVERLAY_STYLE: Record<OverlayKind, { color: string; dash?: string; label: string }> = {
  warning: { color: "#DC2626", label: "Official warning area" },
  extent: { color: "#2563EB", label: "Observed flood extent" },
  risk: { color: "#EAB308", dash: "6 4", label: "Forecast risk area" },
  scenario: { color: "#F97316", dash: "2 4", label: "Simulated scenario zone" },
};
