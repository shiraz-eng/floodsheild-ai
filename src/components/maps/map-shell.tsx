"use client";
// Shared map workspace: Pakistan map + province/district filters + place search + layer toggles + legend + list alternative.
// Receives ALREADY-AUTHORIZED markers/overlays from the caller; it adds no data access. (docs/MAP_ARCHITECTURE.md)
import dynamic from "next/dynamic";
import { Expand, Layers, List, Locate, Map as MapIcon, RotateCcw, Search, Shrink } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Banner, Skeleton, SimulatedMark } from "@/components/feedback/states";
import { BOUNDARY_FILES, BOUNDARY_NOTE, PAKISTAN } from "@/lib/maps/configuration";
import { isValidPakistanPoint, placesFrom, searchPlaces, type Bounds, type FeatureCollectionLike, type Place } from "@/lib/maps/geo";
import { KIND_STYLE, OVERLAY_STYLE, type LayerDef, type MapMarker, type MapOverlay } from "@/lib/maps/types";

const PakistanMap = dynamic(() => import("@/components/maps/pakistan-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

let cache: { provinces: FeatureCollectionLike; districts: FeatureCollectionLike; places: Place[] } | null = null;
async function loadBoundaries() {
  if (cache) return cache;
  const [p, d] = await Promise.all([
    fetch(BOUNDARY_FILES.provinces).then((r) => (r.ok ? r.json() : Promise.reject(new Error("provinces")))),
    fetch(BOUNDARY_FILES.districts).then((r) => (r.ok ? r.json() : Promise.reject(new Error("districts")))),
  ]);
  cache = {
    provinces: p,
    districts: d,
    places: [...placesFrom("province", p.features), ...placesFrom("district", d.features)],
  };
  return cache;
}

export interface MapShellProps {
  markers: MapMarker[];
  overlays?: MapOverlay[];
  layers: LayerDef[];
  label: string;
  height?: number;
  /** true when every record is scenario data */
  simulated?: boolean;
  /** e.g. "Last updated 2 Dec 08:45 (scenario time)" */
  freshness?: string;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  compact?: boolean; // hides filters/search (overview widgets)
  allowGeolocation?: boolean;
  /** extra note under the map (data sources, limits) */
  sourceNote?: string;
}

export function MapShell(p: MapShellProps) {
  const { markers, overlays = [], layers } = p;
  const [bd, setBd] = useState<typeof cache>(null);
  const [bdError, setBdError] = useState(false);
  const [mode, setMode] = useState<"none" | "provinces" | "districts">("provinces");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [query, setQuery] = useState("");
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(layers.map((l) => [l.id, true])));
  const [view, setView] = useState<"map" | "list">("map");
  const [fit, setFit] = useState<{ bounds: Bounds; nonce: number }>({ bounds: PAKISTAN.bounds, nonce: 0 });
  const [tileFail, setTileFail] = useState(false);
  const [full, setFull] = useState(false);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    loadBoundaries().then(
      (b) => live && setBd(b),
      () => live && setBdError(true),
    );
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    const h = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);

  const goto = useCallback((bounds: Bounds) => setFit((f) => ({ bounds, nonce: f.nonce + 1 })), []);
  const provinces = useMemo(
    () => (bd?.places ?? []).filter((x) => x.kind === "province").sort((a, b) => a.name.localeCompare(b.name)),
    [bd],
  );
  const districts = useMemo(
    () =>
      (bd?.places ?? [])
        .filter((x) => x.kind === "district" && (!province || x.provinceCode === province))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [bd, province],
  );
  const results = useMemo(() => searchPlaces(bd?.places ?? [], query), [bd, query]);

  const visibleMarkers = markers.filter(
    (m) =>
      on[layers.find((l) => l.type === "marker" && l.match === m.kind)?.id ?? ""] !== false &&
      layers.some((l) => l.type === "marker" && l.match === m.kind),
  );
  const visibleOverlays = overlays.filter((o) => layers.some((l) => l.type === "overlay" && l.match === o.kind && on[l.id] !== false));

  const pickProvince = (code: string) => {
    setProvince(code);
    setDistrict("");
    const pl = provinces.find((x) => x.code === code);
    if (pl) goto(pl.bounds);
    else goto(PAKISTAN.bounds);
  };
  const pickDistrict = (code: string) => {
    setDistrict(code);
    setMode("districts");
    const pl = bd?.places.find((x) => x.kind === "district" && x.code === code);
    if (pl) goto(pl.bounds);
  };
  const pickPlace = (pl: Place) => {
    setQuery("");
    if (pl.kind === "province") pickProvince(pl.code);
    else {
      if (pl.provinceCode) setProvince(pl.provinceCode);
      pickDistrict(pl.code);
    }
  };
  const reset = () => {
    setProvince("");
    setDistrict("");
    setQuery("");
    goto(PAKISTAN.bounds);
  };
  const toggleFull = () => {
    if (!box.current) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current.requestFullscreen?.().catch(() => setGeoMsg("Fullscreen is not available in this browser."));
  };
  const locate = () => {
    if (!("geolocation" in navigator)) return setGeoMsg("Location is not available on this device.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: la, longitude: lo } = pos.coords;
        if (!isValidPakistanPoint(la, lo)) return setGeoMsg("Your location is outside the Pakistan map area.");
        setGeoMsg(null);
        goto([
          [la - 0.05, lo - 0.05],
          [la + 0.05, lo + 0.05],
        ]);
      },
      () => setGeoMsg("Location permission was denied or unavailable. You can still search by district."),
      { timeout: 8000, maximumAge: 60_000 },
    );
  };

  const h = p.height ?? 460;
  return (
    <div ref={box} className={full ? "bg-fs-bg p-3" : ""}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-fs-muted">
        {p.simulated ? (
          <SimulatedMark>Simulated scenario data · real Pakistan geography</SimulatedMark>
        ) : (
          <span>Authorized records only</span>
        )}
        {p.freshness && <span>{p.freshness}</span>}
      </div>

      {!p.compact && (
        <div className="mb-2 grid gap-2 md:grid-cols-[minmax(0,1.3fr)_1fr_1fr_auto]">
          <div className="relative">
            <label className="sr-only" htmlFor="map-search">
              Search province or district
            </label>
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-fs-muted" aria-hidden />
            <input
              id="map-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search province or district (e.g. Sukkur)"
              className="h-9 w-full rounded-fs-md border border-fs-border bg-white pl-8 pr-2 text-sm"
              autoComplete="off"
            />
            {results.length > 0 && (
              <ul
                role="listbox"
                aria-label="Search results"
                className="absolute z-[1000] mt-1 max-h-56 w-full overflow-auto rounded-fs-md border border-fs-border bg-white text-sm shadow-sm"
              >
                {results.map((r) => (
                  <li key={`${r.kind}:${r.code}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => pickPlace(r)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-fs-bg"
                    >
                      <span>{r.name}</span>
                      <span className="text-xs text-fs-muted">
                        {r.kind === "province" ? "Province / area" : `District · ${r.province}`}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <label className="text-xs text-fs-muted">
            <span className="sr-only">Province</span>
            <select
              value={province}
              onChange={(e) => pickProvince(e.target.value)}
              className="h-9 w-full rounded-fs-md border border-fs-border bg-white px-2 text-sm text-fs-text"
              aria-label="Province filter"
            >
              <option value="">All provinces</option>
              {provinces.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-fs-muted">
            <span className="sr-only">District</span>
            <select
              value={district}
              onChange={(e) => pickDistrict(e.target.value)}
              className="h-9 w-full rounded-fs-md border border-fs-border bg-white px-2 text-sm text-fs-text"
              aria-label="District filter"
            >
              <option value="">All districts</option>
              {districts.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setView(view === "map" ? "list" : "map")}
              className="inline-flex h-9 items-center gap-1.5 rounded-fs-md border border-fs-border bg-white px-2.5 text-sm"
              aria-pressed={view === "list"}
            >
              {view === "map" ? <List className="size-4" aria-hidden /> : <MapIcon className="size-4" aria-hidden />}
              {view === "map" ? "List" : "Map"}
            </button>
          </div>
        </div>
      )}

      {bdError && (
        <Banner tone="warning" title="Boundary data could not be loaded">
          Province and district outlines are unavailable. The basemap and markers still work. Missing boundaries do not mean an area is
          safe.
        </Banner>
      )}
      {tileFail && (
        <Banner tone="warning" title="Basemap tiles could not be loaded">
          The map provider did not respond. Markers and the list view still work; this says nothing about flood risk.
        </Banner>
      )}
      {geoMsg && (
        <Banner tone="info" title="Location">
          {geoMsg}
        </Banner>
      )}

      {view === "map" ? (
        <div
          className="relative overflow-hidden rounded-fs-lg border border-fs-border"
          style={{ height: full ? "calc(100vh - 140px)" : h }}
        >
          <PakistanMap
            markers={visibleMarkers}
            overlays={visibleOverlays}
            provinces={bd?.provinces}
            districts={bd?.districts}
            boundaryMode={mode}
            highlight={{ provinceCode: province || undefined, districtCode: district || undefined }}
            fit={fit}
            selectedId={p.selectedId}
            onSelect={p.onSelect}
            onTileError={() => setTileFail(true)}
            height="100%"
            label={p.label}
          />
          <div className="absolute right-2 top-2 z-[500] flex flex-col gap-1.5">
            <button
              type="button"
              onClick={reset}
              title="Reset to Pakistan view"
              aria-label="Reset to Pakistan view"
              className="grid size-9 place-items-center rounded-fs-md border border-fs-border bg-white shadow-sm"
            >
              <RotateCcw className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={toggleFull}
              title={full ? "Exit fullscreen" : "Fullscreen"}
              aria-label={full ? "Exit fullscreen" : "Fullscreen"}
              className="grid size-9 place-items-center rounded-fs-md border border-fs-border bg-white shadow-sm"
            >
              {full ? <Shrink className="size-4" aria-hidden /> : <Expand className="size-4" aria-hidden />}
            </button>
            {p.allowGeolocation && (
              <button
                type="button"
                onClick={locate}
                title="Show my location (asks permission)"
                aria-label="Show my location"
                className="grid size-9 place-items-center rounded-fs-md border border-fs-border bg-white shadow-sm"
              >
                <Locate className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-fs-lg border border-fs-border bg-white">
          <table className="w-full text-sm">
            <caption className="sr-only">{p.label}: list of mapped records</caption>
            <thead className="bg-fs-bg text-left text-xs text-fs-muted">
              <tr>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Position</th>
              </tr>
            </thead>
            <tbody>
              {visibleMarkers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-4 text-fs-muted">
                    No mapped records in the selected layers. No records is not the same as no risk.
                  </td>
                </tr>
              )}
              {visibleMarkers.map((m) => (
                <tr key={m.id} className="border-t border-fs-border">
                  <td className="px-3 py-2">{KIND_STYLE[m.kind].label}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      className="text-left underline-offset-2 hover:underline"
                      onClick={() => {
                        p.onSelect?.(m.id);
                        setView("map");
                        goto([
                          [m.lat - 0.04, m.lon - 0.04],
                          [m.lat + 0.04, m.lon + 0.04],
                        ]);
                      }}
                    >
                      {m.title}
                    </button>
                  </td>
                  <td className="px-3 py-2">
                    {m.verified === false ? "Unverified" : m.verified ? "Verified" : "—"}
                    {m.simulated ? " · simulated" : ""}
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    {m.lat.toFixed(3)}, {m.lon.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <legend className="sr-only">Map layers</legend>
          <Layers className="size-4 text-fs-muted" aria-hidden />
          {layers.map((l) => (
            <label key={l.id} className="flex min-h-8 items-center gap-2 text-sm text-fs-text">
              <input
                type="checkbox"
                checked={on[l.id] !== false}
                onChange={() => setOn((o) => ({ ...o, [l.id]: o[l.id] === false }))}
                className="size-4 accent-[#0057D9]"
              />
              {l.label}
            </label>
          ))}
          {!p.compact && (
            <label className="flex min-h-8 items-center gap-2 text-sm text-fs-text">
              <span className="text-fs-muted">Boundaries</span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as typeof mode)}
                className="h-8 rounded-fs-md border border-fs-border bg-white px-1.5 text-sm"
                aria-label="Boundary layer"
              >
                <option value="none">Off</option>
                <option value="provinces">Provinces</option>
                <option value="districts">Districts</option>
              </select>
            </label>
          )}
        </fieldset>
        <ul aria-label="Map legend" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-fs-text">
          {layers.map((l) =>
            l.type === "marker" ? (
              <li key={l.id} className="flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="grid size-4 place-items-center text-[9px] font-bold text-white"
                  style={{
                    background: KIND_STYLE[l.match as keyof typeof KIND_STYLE].color,
                    borderRadius: KIND_STYLE[l.match as keyof typeof KIND_STYLE].shape === "circle" ? "50%" : "3px",
                  }}
                >
                  {KIND_STYLE[l.match as keyof typeof KIND_STYLE].glyph}
                </span>
                {KIND_STYLE[l.match as keyof typeof KIND_STYLE].label}
              </li>
            ) : (
              <li key={l.id} className="flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-4 border-2"
                  style={{
                    borderColor: OVERLAY_STYLE[l.match as keyof typeof OVERLAY_STYLE].color,
                    borderStyle: OVERLAY_STYLE[l.match as keyof typeof OVERLAY_STYLE].dash ? "dashed" : "solid",
                    background: `${OVERLAY_STYLE[l.match as keyof typeof OVERLAY_STYLE].color}33`,
                  }}
                />
                {OVERLAY_STYLE[l.match as keyof typeof OVERLAY_STYLE].label}
              </li>
            ),
          )}
        </ul>
      </div>
      <p className="mt-2 text-[11px] leading-snug text-fs-muted">
        {BOUNDARY_NOTE} A marker is not a guarantee of availability or admission, and the absence of a warning does not mean an area is
        safe.
        {p.sourceNote ? ` ${p.sourceNote}` : ""}
      </p>
    </div>
  );
}
