"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { addReferenceLayers, coverImagery, createBaseMap, statusColor, token } from "@/components/map/base-map";
import { MapLoading } from "@/components/map/map-loading";
import { STATUS_STYLES, StatusIcon, type PlotStatus, STATUS_LABEL } from "@/components/status-badge";
import type { ReferenceUrls } from "@/lib/reference";
import type { PlotFeatures } from "./data";
import { PlotSidePanel } from "./side-panel";

const LAYERS = [
  { id: "imagery", label: "Citra satelit 2024" },
  { id: "forest2020", label: "Hutan 2020 (JRC)" },
  { id: "loss", label: "Kehilangan tutupan pohon" },
  { id: "estate", label: "Kawasan hutan (Data contoh)" },
  { id: "plots", label: "Kebun" },
] as const;
type LayerId = (typeof LAYERS)[number]["id"];

const PLOT_LAYERS = ["clusters", "plot-points", "plot-polygons-fill", "plot-polygons-line"];
const STATUSES: PlotStatus[] = ["HIJAU", "KUNING", "MERAH", "BIRU"];
const FIRST_YEAR = 2020;
const LAST_YEAR = 2025;

export function RiskMap({ references, plots }: { references: ReferenceUrls | null; plots: PlotFeatures }) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState<Record<LayerId, boolean>>({
    imagery: true,
    forest2020: true,
    loss: true,
    estate: true,
    plots: true,
  });
  // The map's render handler reads the latest toggles through this ref.
  const visibleRef = useRef(visible);
  const [year, setYear] = useState(LAST_YEAR);
  const [shownStatus, setShownStatus] = useState<Record<PlotStatus, boolean>>({ HIJAU: true, KUNING: true, MERAH: true, BIRU: true });
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const map = createBaseMap(container.current, references);
    mapRef.current = map;
    const markers = new Map<number, maplibregl.Marker>();
    map.once("idle", () => setLoading(false));

    map.on("load", () => {
      if (references) {
        addReferenceLayers(map, references, { loss: true });
        coverImagery(map, references);
      }

      map.addSource("plot-polygons", { type: "geojson", data: plots.polygons });
      map.addLayer({
        id: "plot-polygons-fill",
        type: "fill",
        source: "plot-polygons",
        minzoom: 13,
        paint: { "fill-color": statusColor(), "fill-opacity": 0.25 },
      });
      map.addLayer({
        id: "plot-polygons-line",
        type: "line",
        source: "plot-polygons",
        minzoom: 13,
        paint: { "line-color": statusColor(), "line-width": 2 },
      });

      map.addSource("plots", { type: "geojson", data: plots.points, cluster: true, clusterRadius: 44, clusterMaxZoom: 13 });
      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "plots",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": token("primary"),
          "circle-opacity": 0.9,
          "circle-stroke-color": token("surface"),
          "circle-stroke-width": 2,
          "circle-radius": ["step", ["get", "point_count"], 14, 20, 18, 60, 24],
        },
      });
      map.addLayer({
        id: "plot-points",
        type: "circle",
        source: "plots",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": statusColor(),
          "circle-radius": 7,
          "circle-stroke-color": token("surface"),
          "circle-stroke-width": 2,
        },
      });

      // Cluster counts as HTML markers: map text needs glyph files, which would be another download.
      const syncCounts = () => {
        const seen = new Set<number>();
        for (const feature of map.querySourceFeatures("plots", { filter: ["has", "point_count"] })) {
          const id = feature.properties.cluster_id as number;
          if (seen.has(id)) continue;
          seen.add(id);
          const text = String(feature.properties.point_count);
          const at = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
          const marker = markers.get(id);
          if (!marker) {
            const el = document.createElement("span");
            el.className = "pointer-events-none text-body-2-bold text-text-white tabular-nums";
            el.textContent = text;
            markers.set(id, new maplibregl.Marker({ element: el }).setLngLat(at).addTo(map));
          } else if (marker.getElement().textContent !== text || marker.getLngLat().lng !== at[0] || marker.getLngLat().lat !== at[1]) {
            // The status filter swaps the data, and cluster ids repeat across data sets.
            marker.getElement().textContent = text;
            marker.setLngLat(at);
          }
        }
        for (const [id, marker] of markers) {
          if (!seen.has(id) || !visibleRef.current.plots) {
            marker.remove();
            markers.delete(id);
          }
        }
      };
      map.on("render", () => {
        if (map.getSource("plots") && map.isSourceLoaded("plots")) syncCounts();
      });

      map.on("click", "clusters", async (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const source = map.getSource("plots") as maplibregl.GeoJSONSource;
        const zoom = await source.getClusterExpansionZoom(feature.properties.cluster_id as number);
        map.easeTo({ center: (feature.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
      });
      for (const layer of ["plot-points", "plot-polygons-fill"]) {
        map.on("click", layer, (event) => {
          const id = event.features?.[0]?.properties.id as string | undefined;
          if (id) setSelected(id);
        });
        map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
      }
      map.on("mouseenter", "clusters", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "clusters", () => (map.getCanvas().style.cursor = ""));
      setReady(true);
    });

    return () => {
      markers.forEach((m) => m.remove());
      map.remove();
      mapRef.current = null;
    };
    // Built once; layer visibility and the year filter are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    visibleRef.current = visible;
    const map = mapRef.current;
    if (!map || !ready) return;
    for (const { id } of LAYERS) {
      const layers = id === "plots" ? PLOT_LAYERS : [id];
      for (const layer of layers) {
        if (map.getLayer(layer)) map.setLayoutProperty(layer, "visibility", visible[id] ? "visible" : "none");
      }
    }
    map.triggerRepaint();
  }, [visible, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.getLayer("loss")) return;
    // Loss is counted only after the EUDR cutoff, so 2020 shows none.
    map.setFilter("loss", ["<=", ["get", "year"], year]);
  }, [year, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    // Filtering the data, not a layer, so cluster counts only include the statuses shown.
    const keep = (f: { properties: { status: PlotStatus | "BELUM" } }) => f.properties.status === "BELUM" || shownStatus[f.properties.status];
    (map.getSource("plots") as maplibregl.GeoJSONSource).setData({ ...plots.points, features: plots.points.features.filter(keep) });
    (map.getSource("plot-polygons") as maplibregl.GeoJSONSource).setData({ ...plots.polygons, features: plots.polygons.features.filter(keep) });
  }, [shownStatus, ready, plots]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = STATUSES.map((s) => [s, plots.points.features.filter((f) => f.properties.status === s).length] as const);

  return (
    <div className="relative h-[calc(100vh-150px)] min-h-[560px] overflow-hidden rounded-3xl border border-glass-edge shadow-card">
      {/* MapLibre's own CSS sets position: relative on this element, so size it instead of insetting it. */}
      <div ref={container} className="h-full w-full" />
      {loading && <MapLoading />}

      {/* On a phone the panel folds away behind one button, so it no longer covers the whole map. */}
      <button
        type="button"
        onClick={() => setLegendOpen((v) => !v)}
        aria-expanded={legendOpen}
        aria-controls="lapisan-peta"
        className="glass absolute top-4 left-4 z-20 inline-flex h-10 items-center rounded-full px-4 text-body-medium outline-none focus-visible:ring-2 focus-visible:ring-accent-500 md:hidden"
      >
        {legendOpen ? "Tutup lapisan" : "Lapisan"}
      </button>
      <section
        id="lapisan-peta"
        aria-label="Lapisan peta"
        className={`glass absolute top-16 left-4 z-10 max-h-[calc(100%-80px)] w-[min(260px,calc(100%-32px))] flex-col gap-2 overflow-y-auto rounded-3xl p-4 md:top-4 md:flex md:max-h-none ${
          legendOpen ? "flex" : "hidden"
        }`}
      >
        <h2 className="hidden text-title-3-semibold md:block">Lapisan</h2>
        {LAYERS.map((layer) => (
          <label key={layer.id} className="flex items-center gap-2 text-body-2-regular">
            <input
              type="checkbox"
              className="size-4"
              checked={visible[layer.id]}
              onChange={(e) => setVisible((v) => ({ ...v, [layer.id]: e.target.checked }))}
            />
            {layer.id === "forest2020" && <span aria-hidden="true" className="size-3 rounded-2lg bg-map-forest2020/60" />}
            {layer.id === "loss" && <span aria-hidden="true" className="size-3 rounded-2lg bg-map-loss" />}
            {layer.id === "estate" && <span aria-hidden="true" className="h-0 w-3 border-t-2 border-dashed border-map-estate" />}
            {layer.label}
          </label>
        ))}
        <label className="flex flex-col gap-1 border-t border-separator-border pt-2 text-body-2-regular">
          <span className="font-medium">
            Kehilangan tutupan s.d. <span className="tabular-nums">{year}</span>
          </span>
          <input
            type="range"
            min={FIRST_YEAR}
            max={LAST_YEAR}
            step={1}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-valuetext={year === FIRST_YEAR ? "2020, belum ada kehilangan setelah batas EUDR" : `sampai ${year}`}
            className="accent-primary"
          />
          <span className="flex justify-between text-text-secondary tabular-nums">
            <span>{FIRST_YEAR}</span>
            <span>{LAST_YEAR}</span>
          </span>
        </label>
        <fieldset className="flex flex-col gap-1 border-t border-separator-border pt-2 text-body-2-regular">
          <legend className="sr-only">Tampilkan kebun dengan status</legend>
          {counts.map(([status, n]) => (
            <label key={status} className={`flex items-center gap-2 ${STATUS_STYLES[status].text}`}>
              <input
                type="checkbox"
                className="size-4"
                checked={shownStatus[status]}
                onChange={(e) => setShownStatus((v) => ({ ...v, [status]: e.target.checked }))}
              />
              <StatusIcon status={status} size={14} />
              <span className="font-semibold">{STATUS_LABEL[status]}</span>
              <span className="ml-auto tabular-nums text-text-primary">{n} kebun</span>
            </label>
          ))}
        </fieldset>
      </section>

      {selected && <PlotSidePanel plotId={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
