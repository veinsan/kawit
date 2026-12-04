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
import { addReferenceLayers, createBaseMap, token } from "@/components/map/base-map";
import { MapLoading } from "@/components/map/map-loading";
import { StatusBadge } from "@/components/status-badge";
import { REASON_TEXT } from "@/lib/reasons";
import { savePlot, type PlotGeometry, type SaveResult } from "./actions";
import type { ReferenceUrls } from "@/lib/reference";
import type { FarmerOption } from "./data";
import { buttonClass, fieldClass } from "@/lib/ui";

type Shape = "point" | "polygon";

type Props = {
  plotId?: string;
  farmers: FarmerOption[];
  initial?: { farmerId: string; label: string; declaredAreaHa: string; geometry: PlotGeometry };
  references: ReferenceUrls | null;
};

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!container.current) return;
    const map = createBaseMap(container.current, references);
    map.once("idle", () => setLoading(false));

    map.on("load", () => {
      if (references) addReferenceLayers(map, references);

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

  const field = fieldClass;
  const labelClass = "flex flex-col gap-1 text-body-2-medium";

  return (
    <div className="grid grid-cols-12 gap-6">
      <div className="col-span-12 flex flex-col gap-2 xl:col-span-8">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Bentuk kebun">
          {(["point", "polygon"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={shape === s}
              onClick={() => chooseShape(s)}
              className={`min-h-[40px] rounded-3xl border px-4 font-semibold ${
                shape === s ? "border-accent-600 bg-accent-50 text-accent-700" : "border-separator-border bg-background-primary-default text-text-primary"
              }`}
            >
              {s === "point" ? "Titik" : "Poligon"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => draw.current?.setMode("select")}
            className={buttonClass("secondary")}
          >
            Ubah bentuk
          </button>
          <p className="text-body-2-regular text-text-secondary">
            {shape === "point"
              ? "Klik peta untuk menaruh titik kebun."
              : "Klik tiap sudut kebun, lalu klik titik pertama untuk menutup."}
          </p>
        </div>
        <div className="relative h-[520px] w-full overflow-hidden rounded-3xl border border-glass-edge shadow-card">
          <div ref={container} className="h-full w-full" />
          {loading && <MapLoading />}
        </div>
        <p className="text-body-2-regular text-text-secondary">
          Citra satelit Sentinel-2 2024. Arsiran hijau: hutan 2020 (JRC). Garis putus biru: kawasan hutan (Data contoh). Garis putih: wilayah layanan.
        </p>
      </div>

      <aside className="col-span-12 flex flex-col gap-2 card p-4 xl:col-span-4">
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
        <fieldset className="flex flex-col gap-1">
          <legend className="text-body-2-medium">Atau isi koordinat titik</legend>
          <div className="grid grid-cols-2 gap-2">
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
            className={buttonClass("secondary")}
          >
            Pasang titik
          </button>
        </fieldset>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className={buttonClass("primary")}
        >
          {saving ? "Menyimpan dan mengecek..." : "Simpan dan cek kebun"}
        </button>

        {result && !result.ok && (
          <p role="alert" className="rounded-3xl border border-separator-border bg-background-secondary-default p-2 font-semibold text-text-primary">
            {result.error}
          </p>
        )}
        {result?.ok && (
          <div role="status" className="flex flex-col gap-2 rounded-3xl border border-separator-border bg-background-secondary-default p-2">
            <StatusBadge status={result.status} />
            <ul className="flex list-disc flex-col gap-1 pl-4 text-body-2-regular">
              {result.reasonCodes.map((code) => (
                <li key={code}>{REASON_TEXT[code] ?? code}</li>
              ))}
            </ul>
            <p className="text-body-2-regular text-text-secondary">Luas analisis {result.analysisAreaHa.replace(".", ",")} ha.</p>
            <Link href="/eksportir/kebun" className="text-body-2-semibold text-accent-700 underline">
              Kembali ke daftar kebun
            </Link>
          </div>
        )}
        <p className="text-body-2-regular text-text-secondary">Kawit menyiapkan bukti, sedangkan keputusan kepatuhan EUDR ada di tangan operator UE.</p>
      </aside>
    </div>
  );
}
