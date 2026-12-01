"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  TerraDraw,
  TerraDrawPointMode,
  TerraDrawPolygonMode,
  TerraDrawSelectMode,
  type GeoJSONStoreFeatures,
} from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";
import { StatusBadge } from "@/components/status-badge";
import { REASON_TEXT } from "@/lib/reasons";
import { savePlot, type PlotGeometry, type SaveResult } from "./actions";
import type { FarmerOption, ReferenceUrls } from "./data";

type Shape = "point" | "polygon";

type Props = {
  plotId?: string;
  farmers: FarmerOption[];
  initial?: { farmerId: string; label: string; declaredAreaHa: string; geometry: PlotGeometry };
  references: ReferenceUrls | null;
};

const DEMO_CENTER: [number, number] = [107.655, -7.175];

// MapLibre 6 resolves its worker file at runtime, which Turbopack cannot follow; point it there.
maplibregl.setWorkerUrl(
  new URL("../../../../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

function token(name: string): string {
  // MapLibre needs literal colors; read them from the Tailwind theme so DESIGN.md stays the source.
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();
}

function round6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

export function PlotEditor({ plotId, farmers, initial, references }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const draw = useRef<TerraDraw | null>(null);
  const [shape, setShape] = useState<Shape>(initial?.geometry.type === "Polygon" ? "polygon" : "point");
  const [geometry, setGeometry] = useState<PlotGeometry | null>(initial?.geometry ?? null);
  const [farmerId, setFarmerId] = useState(initial?.farmerId ?? "");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [area, setArea] = useState(initial?.declaredAreaHa ?? "");
  const initialPoint = initial?.geometry.type === "Point" ? initial.geometry.coordinates : null;
  const [lon, setLon] = useState(initialPoint ? String(initialPoint[0]) : "");
  const [lat, setLat] = useState(initialPoint ? String(initialPoint[1]) : "");
  const [result, setResult] = useState<SaveResult | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      center: DEMO_CENTER,
      zoom: 11,
      // Image sources carry no attribution field, so the EOX credit (required by its licence) sits here.
      attributionControl: {
        compact: true,
        customAttribution: references
          ? '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024), CC BY-NC-SA 4.0'
          : undefined,
      },
      style: {
        version: 8,
        sources: {},
        layers: [{ id: "background", type: "background", paint: { "background-color": token("background") } }],
      },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    map.on("load", () => {
      if (references) {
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
        map.addSource("forest2020", {
          type: "geojson",
          data: references.forest2020,
          attribution: "Hutan 2020: JRC GFC2020 V4 (CC BY 4.0)",
        });
        map.addLayer({
          id: "forest2020",
          type: "fill",
          source: "forest2020",
          paint: { "fill-color": token("map-forest2020"), "fill-opacity": 0.35 },
        });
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

      const primary = token("primary") as `#${string}`;
      const terra = new TerraDraw({
        adapter: new TerraDrawMapLibreGLAdapter({ map }),
        modes: [
          new TerraDrawPointMode({ styles: { pointColor: primary, pointWidth: 8, pointOutlineColor: "#FFFFFF", pointOutlineWidth: 2 } }),
          new TerraDrawPolygonMode({
            styles: { fillColor: primary, fillOpacity: 0.2, outlineColor: primary, outlineWidth: 2 },
          }),
          new TerraDrawSelectMode({
            flags: {
              point: { feature: { draggable: true } },
              polygon: { feature: { draggable: true, coordinates: { draggable: true, midpoints: true, deletable: true } } },
            },
          }),
        ],
      });
      terra.start();
      draw.current = terra;

      const latest = () => {
        // One plot per editor: keep the newest shape and read it back.
        const features = terra.getSnapshot().filter((f) => f.geometry.type !== "LineString");
        const shapes = features.filter((f) => !f.properties.midPoint && !f.properties.selectionPoint);
        if (shapes.length > 1) terra.removeFeatures(shapes.slice(0, -1).map((f) => f.id as string));
        const last = shapes.at(-1);
        if (!last) return;
        if (last.geometry.type === "Point") {
          const [x, y] = (last.geometry.coordinates as [number, number]).map(round6);
          setGeometry({ type: "Point", coordinates: [x, y] });
          setLon(String(x));
          setLat(String(y));
        } else if (last.geometry.type === "Polygon") {
          const ring = (last.geometry.coordinates as [number, number][][])[0];
          setGeometry({ type: "Polygon", coordinates: [ring.map(([x, y]) => [round6(x), round6(y)])] });
        }
        setResult(null);
      };
      terra.on("finish", latest);
      terra.on("change", (_ids, type) => {
        if (type === "update" && terra.getMode() === "select") latest();
      });

      if (initial) {
        const mode = initial.geometry.type === "Polygon" ? "polygon" : "point";
        terra.addFeatures([
          { type: "Feature", properties: { mode }, geometry: initial.geometry } as GeoJSONStoreFeatures,
        ]);
        const coords =
          initial.geometry.type === "Point" ? [initial.geometry.coordinates] : initial.geometry.coordinates[0];
        const bounds = coords.reduce(
          (b, c) => b.extend(c as [number, number]),
          new maplibregl.LngLatBounds(coords[0] as [number, number], coords[0] as [number, number]),
        );
        // The imagery is about 9 m per pixel, so zoom 15 is as close as it stays sharp.
        map.fitBounds(bounds, { padding: 80, maxZoom: 15, duration: 0 });
        terra.setMode("select");
      } else {
        terra.setMode("point");
      }
    });

    return () => {
      draw.current?.stop();
      map.remove();
    };
    // The map is built once; later prop changes do not rebuild it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseShape(next: Shape) {
    setShape(next);
    draw.current?.setMode(next);
  }

  function setPointFromInputs(lonText: string, latText: string) {
    const x = Number(lonText.replace(",", "."));
    const y = Number(latText.replace(",", "."));
    if (!lonText || !latText || !Number.isFinite(x) || !Number.isFinite(y)) {
      return setResult({ ok: false, error: "Isi bujur dan lintang dengan angka, contoh 107.596000 dan -7.272000." });
    }
    setShape("point");
    const point: PlotGeometry = { type: "Point", coordinates: [round6(x), round6(y)] };
    const terra = draw.current;
    if (terra) {
      terra.clear();
      terra.addFeatures([{ type: "Feature", properties: { mode: "point" }, geometry: point } as GeoJSONStoreFeatures]);
    }
    setGeometry(point);
    setResult(null);
  }

  async function save() {
    if (!geometry) return setResult({ ok: false, error: "Gambar kebun di peta atau isi koordinat titik." });
    if (!plotId && !farmerId) return setResult({ ok: false, error: "Pilih petani." });
    setSaving(true);
    setResult(await savePlot({ id: plotId, farmerId, label, declaredAreaHa: area.replace(",", "."), geometry }));
    setSaving(false);
  }

  const field = "min-h-[40px] rounded-md border border-border bg-surface px-sm";
  const labelClass = "flex flex-col gap-xs text-small font-medium";

  return (
    <div className="grid grid-cols-12 gap-lg">
      <div className="col-span-12 flex flex-col gap-sm xl:col-span-8">
        <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Bentuk kebun">
          {(["point", "polygon"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={shape === s}
              onClick={() => chooseShape(s)}
              className={`min-h-[40px] rounded-md border px-md font-semibold ${
                shape === s ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface text-ink"
              }`}
            >
              {s === "point" ? "Titik" : "Poligon"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => draw.current?.setMode("select")}
            className="min-h-[40px] rounded-md border border-border bg-surface px-md font-semibold text-ink"
          >
            Ubah bentuk
          </button>
          <p className="text-small text-muted">
            {shape === "point"
              ? "Klik peta untuk menaruh titik kebun."
              : "Klik tiap sudut kebun, lalu klik titik pertama untuk menutup."}
          </p>
        </div>
        <div ref={container} className="h-[520px] w-full overflow-hidden rounded-md border border-border" />
        <p className="text-small text-muted">
          Citra satelit Sentinel-2 2024. Arsiran hijau: hutan 2020 (JRC). Garis putus biru: kawasan hutan (Data contoh). Garis putih: wilayah layanan.
        </p>
      </div>

      <aside className="col-span-12 flex flex-col gap-sm rounded-md border border-border bg-surface p-md xl:col-span-4">
        {!plotId && (
          <label className={labelClass}>
            Petani
            <select value={farmerId} onChange={(e) => setFarmerId(e.target.value)} className={field}>
              <option value="">Pilih petani</option>
              {farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={labelClass}>
          Nama kebun
          <input value={label} onChange={(e) => setLabel(e.target.value)} className={field} />
        </label>
        <label className={labelClass}>
          Luas yang dinyatakan (ha)
          <input value={area} onChange={(e) => setArea(e.target.value)} inputMode="decimal" placeholder="0,5" className={field} />
        </label>
        <fieldset className="flex flex-col gap-xs">
          <legend className="text-small font-medium">Atau isi koordinat titik</legend>
          <div className="grid grid-cols-2 gap-sm">
            <input
              aria-label="Bujur"
              placeholder="107.596000"
              value={lon}
              onChange={(e) => setLon(e.target.value)}
              inputMode="decimal"
              className={field}
            />
            <input
              aria-label="Lintang"
              placeholder="-7.272000"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              inputMode="decimal"
              className={field}
            />
          </div>
          <button
            type="button"
            onClick={() => setPointFromInputs(lon, lat)}
            className="min-h-[40px] rounded-md border border-primary bg-surface px-md font-semibold text-primary"
          >
            Pasang titik
          </button>
        </fieldset>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="min-h-[44px] rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
        >
          {saving ? "Menyimpan dan mengecek..." : "Simpan dan cek kebun"}
        </button>

        {result && !result.ok && (
          <p role="alert" className="rounded-md border border-border bg-background p-sm font-semibold text-ink">
            {result.error}
          </p>
        )}
        {result?.ok && (
          <div role="status" className="flex flex-col gap-sm rounded-md border border-border bg-background p-sm">
            <StatusBadge status={result.status} />
            <ul className="flex list-disc flex-col gap-xs pl-md text-small">
              {result.reasonCodes.map((code) => (
                <li key={code}>{REASON_TEXT[code] ?? code}</li>
              ))}
            </ul>
            <p className="text-small text-muted">Luas analisis {result.analysisAreaHa.replace(".", ",")} ha.</p>
            <Link href="/eksportir/kebun" className="text-small font-semibold text-primary underline">
              Kembali ke daftar kebun
            </Link>
          </div>
        )}
        <p className="text-small text-muted">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
      </aside>
    </div>
  );
}
