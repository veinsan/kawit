import type { PlotStatus } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";

export type ReferenceUrls = Record<"admin" | "forest2020" | "forest_estate", string>;

// The bucket is private, so the map gets short-lived signed URLs.
export async function referenceUrls(): Promise<ReferenceUrls | null> {
  const supabase = await createClient();
  const names = ["admin", "forest2020", "forest_estate"] as const;
  const { data } = await supabase.storage
    .from("reference")
    .createSignedUrls(names.map((n) => `${n}.geojson`), 3600);
  if (!data || data.some((d) => !d.signedUrl)) return null;
  return Object.fromEntries(names.map((n, i) => [n, data[i].signedUrl])) as ReferenceUrls;
}

export type FarmerOption = { id: string; name: string };

// Only farmers with active consent: RLS refuses plots for the others anyway.
export async function consentedFarmers(): Promise<FarmerOption[]> {
  const supabase = await createClient();
  const { data: consents } = await supabase
    .from("consents")
    .select("farmers(id, name)")
    .not("granted_at", "is", null)
    .is("revoked_at", null)
    .returns<{ farmers: FarmerOption | null }[]>();
  return (consents ?? [])
    .flatMap((c) => (c.farmers ? [c.farmers] : []))
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
}

export type PlotRow = {
  id: string;
  label: string;
  declared_area_ha: number;
  area_ha: number | null;
  is_polygon: boolean;
  farmer_id: string;
  farmers: { name: string } | null;
  plot_checks: { status: PlotStatus; computed_at: string }[];
};

const PLOT_COLUMNS =
  "id, label, declared_area_ha, area_ha, is_polygon, farmer_id, farmers(name), plot_checks(status, computed_at)";

export async function plotList(): Promise<PlotRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("plots")
    .select(PLOT_COLUMNS)
    .order("label")
    .order("computed_at", { referencedTable: "plot_checks", ascending: false })
    .limit(1, { referencedTable: "plot_checks" })
    .returns<PlotRow[]>();
  return data ?? [];
}

export type PlotDetail = PlotRow & { geometry: { type: "Point" | "Polygon"; coordinates: unknown } };

export async function plotDetail(id: string): Promise<PlotDetail | null> {
  const supabase = await createClient();
  // geom comes back from PostgREST as GeoJSON.
  const { data } = await supabase
    .from("plots")
    .select(`${PLOT_COLUMNS}, geom`)
    .eq("id", id)
    .order("computed_at", { referencedTable: "plot_checks", ascending: false })
    .limit(1, { referencedTable: "plot_checks" })
    .maybeSingle<PlotRow & { geom: PlotDetail["geometry"] }>();
  if (!data) return null;
  const { geom, ...rest } = data;
  return { ...rest, geometry: geom };
}
