// Shared MapLibre setup for the plot editor and the risk map. Browser only.
import * as maplibregl from "maplibre-gl";
import type { ReferenceUrls } from "@/lib/reference";

// MapLibre 6 resolves its worker file at runtime, which Turbopack cannot follow; point it there.
maplibregl.setWorkerUrl(
  new URL("../../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

export const DEMO_CENTER: [number, number] = [107.655, -7.175];

const EOX_CREDIT =
  '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024), CC BY-NC-SA 4.0';

export function token(name: string): string {
  // MapLibre needs literal colors; read them from the Tailwind theme so DESIGN.md stays the source.
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();
}

export function createBaseMap(container: HTMLElement, references: ReferenceUrls | null): maplibregl.Map {
  const map = new maplibregl.Map({
    container,
    center: DEMO_CENTER,
    zoom: 11,
    // Image sources carry no attribution field, so the EOX credit (required by its licence) sits here.
    attributionControl: { compact: true, customAttribution: references ? EOX_CREDIT : undefined },
    style: {
      version: 8,
      sources: {},
      layers: [{ id: "background", type: "background", paint: { "background-color": token("background") } }],
    },
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  return map;
}

/** Imagery, forest 2020, optional loss, forest estate, and the service area. Call after "load". */
export function addReferenceLayers(map: maplibregl.Map, references: ReferenceUrls, options: { loss?: boolean } = {}) {
  const [west, south, east, north] = references.bounds;
  // Keep the view on the service area, where the imagery and reference layers exist.
  map.setMaxBounds([
    [west - 0.05, south - 0.05],
    [east + 0.05, north + 0.05],
  ]);
  map.addSource("imagery", {
    type: "image",
    url: references.imagery2024,
    coordinates: [
      [west, north],
      [east, north],
      [east, south],
      [west, south],
    ],
  });
  map.addLayer({ id: "imagery", type: "raster", source: "imagery", paint: { "raster-fade-duration": 0 } });

  map.addSource("forest2020", { type: "geojson", data: references.forest2020, attribution: "Hutan 2020: JRC GFC2020 V4 (CC BY 4.0)" });
  map.addLayer({
    id: "forest2020",
    type: "fill",
    source: "forest2020",
    paint: { "fill-color": token("map-forest2020"), "fill-opacity": 0.35 },
  });

  if (options.loss) {
    map.addSource("loss", { type: "geojson", data: references.loss, attribution: "Kehilangan tutupan: Hansen/UMD/Google/USGS/NASA (CC BY 4.0)" });
    map.addLayer({
      id: "loss",
      type: "fill",
      source: "loss",
      paint: { "fill-color": token("map-loss"), "fill-opacity": 0.7 },
    });
  }

  map.addSource("estate", { type: "geojson", data: references.forest_estate, attribution: "Kawasan hutan: Data contoh" });
  map.addLayer({
    id: "estate",
    type: "line",
    source: "estate",
    paint: { "line-color": token("map-estate"), "line-width": 2.5, "line-dasharray": [2, 2] },
  });

  map.addSource("admin", { type: "geojson", data: references.admin, attribution: "Batas: geoBoundaries (CC BY 3.0 IGO)" });
  map.addLayer({
    id: "admin",
    type: "line",
    source: "admin",
    // Light line so the boundary reads on dark imagery.
    paint: { "line-color": token("surface"), "line-width": 1.5, "line-opacity": 0.8 },
  });
}
