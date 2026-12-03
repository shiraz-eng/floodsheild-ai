"use client";
// Leaflet view of Pakistan on a real OpenStreetMap-based basemap. Browser-only (loaded with next/dynamic, ssr:false by MapShell).
// Presentation only: it renders what the server already authorized; it never fetches operational data.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { GeoJSON, MapContainer, Marker, Polygon, TileLayer, Tooltip, useMap } from "react-leaflet";
import { PAKISTAN, TILE } from "@/lib/maps/configuration";
import type { Bounds, FeatureCollectionLike } from "@/lib/maps/geo";
import type { ComponentProps } from "react";
import { KIND_STYLE, OVERLAY_STYLE, type MapMarker, type MapOverlay } from "@/lib/maps/types";

export interface PakistanMapProps {
  markers: MapMarker[];
  overlays: MapOverlay[];
  provinces?: FeatureCollectionLike | null;
  districts?: FeatureCollectionLike | null;
  boundaryMode: "none" | "provinces" | "districts";
  highlight?: { provinceCode?: string; districtCode?: string };
  fit: { bounds: Bounds; nonce: number };
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onTileError?: () => void;
  height: number | string;
  label: string;
}

function icon(m: MapMarker, selected: boolean) {
  const s = KIND_STYLE[m.kind];
  const size = selected ? 32 : 26;
  const radius = s.shape === "circle" ? "50%" : s.shape === "square" ? "5px" : "3px";
  const rot = s.shape === "diamond" ? "transform:rotate(45deg);" : "";
  const un = m.verified === false ? "opacity:.75;border-style:dashed;" : "";
  // static glyph only: no record text ever enters this HTML string
  return L.divIcon({
    className: "",
    html: `<div style="width:${size}px;height:${size}px;border-radius:${radius};${rot}${un}background:${s.color};border:2px solid #fff;box-shadow:0 0 0 1px #0F172A88;display:grid;place-items:center;color:#fff;font:700 12px/1 Inter,sans-serif"><span style="${s.shape === "diamond" ? "transform:rotate(-45deg);" : ""}">${s.glyph}</span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function Controller({ fit }: { fit: PakistanMapProps["fit"] }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(fit.bounds, { padding: [16, 16], maxZoom: 11 });
  }, [map, fit]);
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

export default function PakistanMap(p: PakistanMapProps) {
  const err = useRef(0);
  const fc = p.boundaryMode === "districts" ? p.districts : p.boundaryMode === "provinces" ? p.provinces : null;
  const hl = p.highlight;
  return (
    <div role="region" aria-label={p.label} style={{ height: p.height }} className="h-full w-full overflow-hidden bg-[#EAF0F6]">
      <MapContainer
        bounds={PAKISTAN.bounds}
        minZoom={TILE.minZoom}
        maxZoom={TILE.maxZoom}
        maxBounds={[
          [15, 50],
          [43, 88],
        ]}
        style={{ height: "100%", width: "100%", background: "#EAF0F6" }}
        zoomControl
        keyboard
        attributionControl
      >
        <TileLayer
          url={TILE.url}
          attribution={TILE.attribution}
          maxZoom={TILE.maxZoom}
          eventHandlers={{
            tileerror: () => {
              err.current += 1;
              if (err.current === 3) p.onTileError?.();
            },
            tileload: () => {
              err.current = 0;
            },
          }}
        />
        <Controller fit={p.fit} />
        {fc && (
          <GeoJSON
            key={`${p.boundaryMode}:${hl?.provinceCode ?? ""}:${hl?.districtCode ?? ""}`}
            data={fc as unknown as ComponentProps<typeof GeoJSON>["data"]}
            style={(f) => {
              const props = (f?.properties ?? {}) as Record<string, string>;
              const on =
                (hl?.districtCode && props.code === hl.districtCode) ||
                (!hl?.districtCode && hl?.provinceCode && (props.code === hl.provinceCode || props.provinceCode === hl.provinceCode));
              return on
                ? { color: "#0057D9", weight: 2.5, fillColor: "#0057D9", fillOpacity: 0.07 }
                : {
                    color: p.boundaryMode === "provinces" ? "#475569" : "#94A3B8",
                    weight: p.boundaryMode === "provinces" ? 1.6 : 0.9,
                    fillOpacity: 0,
                  };
            }}
            interactive={false}
          />
        )}
        {p.overlays.map((o) => {
          const st = OVERLAY_STYLE[o.kind];
          return (
            <Polygon
              key={o.id}
              positions={o.ring}
              pathOptions={{ color: st.color, weight: 2, fillColor: st.color, fillOpacity: 0.2, dashArray: st.dash }}
            >
              <Tooltip sticky>
                {o.simulated ? "SIMULATED · " : ""}
                {st.label}: {o.label}
                {o.severity ? ` · ${o.severity}` : ""}
              </Tooltip>
            </Polygon>
          );
        })}
        {p.markers.map((m) => (
          <Marker
            key={m.id}
            position={[m.lat, m.lon]}
            icon={icon(m, p.selectedId === m.id)}
            keyboard
            title={`${KIND_STYLE[m.kind].label}: ${m.title}`}
            eventHandlers={{ click: () => p.onSelect?.(m.id) }}
          >
            <Tooltip direction="top" offset={[0, -12]}>
              {m.simulated ? "SIMULATED · " : ""}
              {KIND_STYLE[m.kind].label}: {m.title}
              {m.verified === false ? " (unverified)" : ""}
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
