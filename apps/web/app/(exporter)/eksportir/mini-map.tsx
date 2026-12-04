"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { addReferenceLayers, createBaseMap, statusColor, token } from "@/components/map/base-map";
import { MapLoading } from "@/components/map/map-loading";
import type { ReferenceUrls } from "@/lib/reference";
import type { PlotFeatures } from "./peta/data";

// Overview of every plot by status color. The full risk map opens on click.
export function MiniMap({ references, points }: { references: ReferenceUrls | null; points: PlotFeatures["points"] }) {
  const container = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!container.current) return;
    const map = createBaseMap(container.current, references);
    map.scrollZoom.disable();
    // Outside the imagery extent, show forest ground rather than grey bands.
    map.once("styledata", () => map.setPaintProperty("background", "background-color", "#1E2B22"));
    map.once("idle", () => setLoading(false));
    map.on("load", () => {
      if (references) addReferenceLayers(map, references, { imageryOnly: true });
      const coords = points.features.map((f) => f.geometry.coordinates);
      if (coords.length) {
        const lons = coords.map((c) => c[0]);
        const lats = coords.map((c) => c[1]);
        map.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: 24, duration: 0 });
      }
      if (references) {
        // A wide card shows more than the imagery covers; zoom in until it fills the width, so no dark bands remain.
        const [west, , east] = references.bounds;
        const view = map.getBounds();
        const ratio = (view.getEast() - view.getWest()) / (east - west);
        if (ratio > 1) map.jumpTo({ zoom: map.getZoom() + Math.log2(ratio), center: [(west + east) / 2, map.getCenter().lat] });
      }
      map.addSource("plots", { type: "geojson", data: points });
      map.addLayer({
        id: "plots",
        type: "circle",
        source: "plots",
        paint: {
          "circle-color": statusColor(),
          "circle-radius": 4,
          "circle-stroke-color": token("surface"),
          "circle-stroke-width": 1,
        },
      });
    });
    map.on("click", () => router.push("/eksportir/peta"));
    map.getCanvas().style.cursor = "pointer";
    // The card can still be settling when the map starts, which left the canvas at 300 px wide.
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
    // Built once per page load; the data comes from the server render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative h-[480px] overflow-hidden border-y border-separator-border xl:h-auto xl:min-h-[480px] xl:flex-1">
      <div ref={container} className="h-full w-full" aria-label="Peta mini kebun, klik untuk membuka peta risiko" role="img" />
      {loading && <MapLoading />}
    </div>
  );
}
