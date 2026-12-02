"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { addReferenceLayers, createBaseMap, token, type ImageryYear } from "@/components/map/base-map";
import { MapLoading } from "@/components/map/map-loading";
import type { PlotStatus } from "@/components/status-badge";
import type { ReferenceUrls } from "@/lib/reference";

type Geometry = { type: "Point" | "Polygon"; coordinates: unknown };

/** The area the engine measured: the polygon, or a circle of the declared area around a point. */
function analysisArea(geometry: Geometry, declaredAreaHa: number): GeoJSON.Polygon {
  if (geometry.type === "Polygon") return { type: "Polygon", coordinates: geometry.coordinates as number[][][] };
  const [lon, lat] = geometry.coordinates as [number, number];
  const radius = Math.sqrt((declaredAreaHa * 10000) / Math.PI);
  const ring: number[][] = [];
  for (let i = 0; i <= 64; i++) {
    const angle = (2 * Math.PI * i) / 64;
    ring.push([
      lon + (radius * Math.cos(angle)) / (111320 * Math.cos((lat * Math.PI) / 180)),
      lat + (radius * Math.sin(angle)) / 110570,
    ]);
  }
  return { type: "Polygon", coordinates: [ring] };
}

const STATUS_TOKEN: Record<PlotStatus, string> = {
  HIJAU: "status-hijau",
  KUNING: "status-kuning",
  MERAH: "status-merah",
  BIRU: "status-biru",
};

export function CompareMaps({
  references,
  geometry,
  declaredAreaHa,
  status,
}: {
  references: ReferenceUrls | null;
  geometry: Geometry;
  declaredAreaHa: number;
  status: PlotStatus;
}) {
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(2);

  useEffect(() => {
    if (!left.current || !right.current) return;
    const area = analysisArea(geometry, declaredAreaHa);
    const ring = area.coordinates[0];
    const bounds = ring.reduce(
      (b, c) => b.extend(c as [number, number]),
      new maplibregl.LngLatBounds(ring[0] as [number, number], ring[0] as [number, number]),
    );

    const build = (container: HTMLDivElement, year: ImageryYear) => {
      const map = createBaseMap(container, references, year);
      map.once("idle", () => setLoading((n) => n - 1));
      map.on("load", () => {
        if (references) addReferenceLayers(map, references, { year, imageryOnly: true });
        map.addSource("plot", { type: "geojson", data: { type: "Feature", properties: {}, geometry: area } });
        map.addLayer({
          id: "plot",
          type: "line",
          source: "plot",
          paint: { "line-color": token(STATUS_TOKEN[status]), "line-width": 3 },
        });
        map.addLayer({
          id: "plot-halo",
          type: "line",
          source: "plot",
          paint: { "line-color": token("surface"), "line-width": 6, "line-opacity": 0.6 },
        }, "plot");
        map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 0 });
      });
      return map;
    };
    const before = build(left.current, 2020);
    const after = build(right.current, 2024);

    // Move both maps together so the reviewer compares the same ground.
    let syncing = false;
    const follow = (from: maplibregl.Map, to: maplibregl.Map) => () => {
      if (syncing) return;
      syncing = true;
      to.jumpTo({ center: from.getCenter(), zoom: from.getZoom() });
      syncing = false;
    };
    before.on("move", follow(before, after));
    after.on("move", follow(after, before));

    return () => {
      before.remove();
      after.remove();
    };
    // Built once per plot page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid grid-cols-2 gap-2">
      {([
        [left, "2020", "Sebelum batas EUDR (31 Des 2020)"],
        [right, "2024", "Citra terbaru"],
      ] as const).map(([ref, year, caption]) => (
        <figure key={year} className="flex flex-col gap-1">
          <div className="relative h-[340px] overflow-hidden rounded-3xl border border-glass-edge shadow-card">
            <div ref={ref} className="h-full w-full" />
            <span className="absolute left-2 top-2 z-10 rounded-full glass px-2 py-1 text-body-2-bold tabular-nums">
              {year}
            </span>
            {loading > 0 && <MapLoading />}
          </div>
          <figcaption className="text-body-2-regular text-text-secondary">
            Sentinel-2 cloudless {year}. {caption}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
