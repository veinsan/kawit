"use server";

import type { PlotStatus } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";
import { isUiPreview, PREVIEW_PLOT_FEATURES } from "@/lib/ui-preview";

type Geometry = { type: "Point"; coordinates: [number, number] } | { type: "Polygon"; coordinates: [number, number][][] };

type PlotRow = {
  id: string;
  label: string;
  geom: Geometry;
  plot_checks: { status: PlotStatus }[];
};

export type PlotFeatures = {
  // Every plot as a point (polygon plots at their vertex mean), for clustering.
  points: GeoJSON.FeatureCollection<GeoJSON.Point, { id: string; label: string; status: PlotStatus | "BELUM" }>;
  // Polygon plots as drawn, shown when zoomed in.
  polygons: GeoJSON.FeatureCollection<GeoJSON.Polygon, { id: string; status: PlotStatus | "BELUM" }>;
};

// RLS returns only plots of farmers with active consent for this exporter.
export async function plotFeatures(): Promise<PlotFeatures> {
  if (isUiPreview()) return PREVIEW_PLOT_FEATURES;
  const supabase = await createClient();
  const { data } = await supabase
    .from("plots")
    .select("id, label, geom, plot_checks(status, computed_at)")
    .order("computed_at", { referencedTable: "plot_checks", ascending: false })
    .limit(1, { referencedTable: "plot_checks" })
    .returns<PlotRow[]>();

  const points: PlotFeatures["points"] = { type: "FeatureCollection", features: [] };
  const polygons: PlotFeatures["polygons"] = { type: "FeatureCollection", features: [] };
  for (const plot of data ?? []) {
    const status = plot.plot_checks[0]?.status ?? "BELUM";
    let position: [number, number];
    if (plot.geom.type === "Point") {
      position = plot.geom.coordinates;
    } else {
      const ring = plot.geom.coordinates[0].slice(0, -1);
      position = [
        ring.reduce((sum, c) => sum + c[0], 0) / ring.length,
        ring.reduce((sum, c) => sum + c[1], 0) / ring.length,
      ];
      polygons.features.push({
        type: "Feature",
        properties: { id: plot.id, status },
        geometry: { type: "Polygon", coordinates: plot.geom.coordinates },
      });
    }
    points.features.push({
      type: "Feature",
      properties: { id: plot.id, label: plot.label, status },
      geometry: { type: "Point", coordinates: position },
    });
  }
  return { points, polygons };
}

export type PlotPanel = {
  id: string;
  label: string;
  declaredAreaHa: number;
  isPolygon: boolean;
  farmer: { name: string; docStatus: string; isDemo: boolean; group: string | null; village: string | null; kecamatan: string | null };
  checks: {
    id: string;
    status: PlotStatus;
    reasonCodes: string[];
    analysisAreaHa: number;
    forest2020Ha: number;
    lossByYear: Record<string, number>;
    lossTotalHa: number;
    estateOverlapHa: number;
    computedAt: string;
  }[];
  deliveredGrams: number;
};

type PanelRow = {
  id: string;
  label: string;
  declared_area_ha: number;
  is_polygon: boolean;
  farmers: {
    name: string;
    doc_status: string;
    is_demo: boolean;
    farmer_groups: { name: string; village: string; kecamatan: string } | null;
  } | null;
  plot_checks: {
    id: string;
    status: PlotStatus;
    reason_codes: string[];
    analysis_area_ha: number;
    forest2020_ha: number;
    loss_ha_by_year: Record<string, string>;
    loss_total_ha: number;
    estate_overlap_ha: number;
    computed_at: string;
  }[];
  deliveries: { weight_g: number }[];
};

export async function plotPanel(id: string): Promise<PlotPanel | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("plots")
    .select(
      "id, label, declared_area_ha, is_polygon, farmers(name, doc_status, is_demo, farmer_groups(name, village, kecamatan)), " +
        "plot_checks(id, status, reason_codes, analysis_area_ha, forest2020_ha, loss_ha_by_year, loss_total_ha, estate_overlap_ha, computed_at), " +
        "deliveries(weight_g)",
    )
    .eq("id", id)
    .order("computed_at", { referencedTable: "plot_checks", ascending: false })
    .maybeSingle<PanelRow>();
  if (!data) return null;
  return {
    id: data.id,
    label: data.label,
    declaredAreaHa: data.declared_area_ha,
    isPolygon: data.is_polygon,
    farmer: {
      name: data.farmers?.name ?? "",
      docStatus: data.farmers?.doc_status ?? "none",
      isDemo: data.farmers?.is_demo ?? false,
      group: data.farmers?.farmer_groups?.name ?? null,
      village: data.farmers?.farmer_groups?.village ?? null,
      kecamatan: data.farmers?.farmer_groups?.kecamatan ?? null,
    },
    checks: data.plot_checks.map((c) => ({
      id: c.id,
      status: c.status,
      reasonCodes: c.reason_codes,
      analysisAreaHa: Number(c.analysis_area_ha),
      forest2020Ha: Number(c.forest2020_ha),
      lossByYear: Object.fromEntries(Object.entries(c.loss_ha_by_year).map(([y, v]) => [y, Number(v)])),
      lossTotalHa: Number(c.loss_total_ha),
      estateOverlapHa: Number(c.estate_overlap_ha),
      computedAt: c.computed_at,
    })),
    deliveredGrams: data.deliveries.reduce((sum, d) => sum + d.weight_g, 0),
  };
}
