// Shared map configuration (docs/MAP_PROVIDER_CONFIGURATION.md). The tile provider is replaceable via NEXT_PUBLIC_MAP_TILE_URL /
// NEXT_PUBLIC_MAP_TILE_ATTRIBUTION (build-time, operator-controlled, trusted). next.config.ts derives the CSP img-src from the same URL.
// Default: OpenStreetMap standard tiles. OSMF policy: attribution required, no bulk/offline prefetch, light use only; a production
// deployment must switch to an own/third-party tile provider (docs/MAP_DATA_SOURCES.md).
export const PAKISTAN = {
  center: [30.3753, 69.3451] as [number, number],
  zoom: 5,
  // [south, west], [north, east]: country-level fitBounds target incl. Gilgit-Baltistan and AJK
  bounds: [
    [23.4, 60.7],
    [37.2, 77.9],
  ] as [[number, number], [number, number]],
};

export const TILE = {
  url: process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution:
    process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION ||
    '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
  maxZoom: 18,
  minZoom: 4,
};

export const BOUNDARY_NOTE =
  "Boundaries: OCHA / WFP SDI via HDX (CC BY-IGO), simplified for display. Not survey-grade; representation does not imply official recognition.";

export const BOUNDARY_FILES = { provinces: "/geo/pak-provinces.geojson", districts: "/geo/pak-districts.geojson" } as const;
