import type { PlotStatus } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";
import {
  isUiPreview,
  PREVIEW_EXPORTER_CONSENTS,
  PREVIEW_FARMER_DELIVERIES,
  PREVIEW_FARMER_PLOTS,
  PREVIEW_FARMER_PROFILE,
  PREVIEW_FARMER_REQUESTS,
} from "@/lib/ui-preview";

// Every query runs as the farmer, so RLS returns only the farmer's own rows.

export async function farmerProfile(): Promise<{ id: string; name: string; isDemo: boolean; exporterId: string } | null> {
  if (isUiPreview()) return PREVIEW_FARMER_PROFILE;
  const supabase = await createClient();
  const { data: id } = await supabase.rpc("current_farmer_id");
  if (!id) return null;
  const { data } = await supabase.from("farmers").select("id, name, is_demo, created_by_exporter").eq("id", id).maybeSingle();
  return data ? { id: data.id, name: data.name, isDemo: data.is_demo, exporterId: data.created_by_exporter } : null;
}

export type FarmerPlot = {
  id: string;
  label: string;
  status: PlotStatus | null;
  verified: boolean;
  openRequests: number;
};

type PlotRow = { id: string; label: string; plot_checks: { status: PlotStatus }[] };

export async function farmerPlots(): Promise<FarmerPlot[]> {
  if (isUiPreview()) return PREVIEW_FARMER_PLOTS;
  const supabase = await createClient();
  const [{ data: plots }, { data: verification }, { data: requests }] = await Promise.all([
    supabase
      .from("plots")
      .select("id, label, plot_checks(status, computed_at)")
      .order("label")
      .order("computed_at", { referencedTable: "plot_checks", ascending: false })
      .limit(1, { referencedTable: "plot_checks" })
      .returns<PlotRow[]>(),
    supabase.from("plot_verification").select("plot_id, verified"),
    supabase.from("evidence_requests").select("plot_id").eq("status", "terkirim"),
  ]);
  const verified = new Set((verification ?? []).filter((v) => v.verified).map((v) => v.plot_id as string));
  return (plots ?? []).map((p) => ({
    id: p.id,
    label: p.label,
    status: p.plot_checks[0]?.status ?? null,
    verified: verified.has(p.id),
    openRequests: (requests ?? []).filter((r) => r.plot_id === p.id).length,
  }));
}

export type FarmerRequest = { id: string; plotId: string; plot: string; message: string; status: string; createdAt: string };

export async function farmerRequests(): Promise<FarmerRequest[]> {
  if (isUiPreview()) return PREVIEW_FARMER_REQUESTS;
  const supabase = await createClient();
  const { data } = await supabase
    .from("evidence_requests")
    .select("id, plot_id, message, status, created_at, plots(label)")
    .order("created_at", { ascending: false })
    .returns<{ id: string; plot_id: string; message: string; status: string; created_at: string; plots: { label: string } | null }[]>();
  return (data ?? []).map((r) => ({
    id: r.id,
    plotId: r.plot_id,
    plot: r.plots?.label ?? "",
    message: r.message,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export type FarmerDelivery = { id: string; date: string; grams: number; pricePerKg: number; plot: string | null; lot: { code: string; market: string } | null };

type DeliveryRow = {
  id: string;
  delivered_on: string;
  weight_g: number;
  price_per_kg_rp: number;
  plots: { label: string } | null;
  // delivery_id is unique in lot_items, so PostgREST embeds one item or null.
  lot_items: { lots: { code: string; market: string } | null } | null;
};

export async function farmerDeliveries(): Promise<FarmerDelivery[]> {
  if (isUiPreview()) return PREVIEW_FARMER_DELIVERIES;
  const supabase = await createClient();
  const { data } = await supabase
    .from("deliveries")
    .select("id, delivered_on, weight_g, price_per_kg_rp, plots(label), lot_items(lots(code, market))")
    .order("delivered_on", { ascending: false })
    .returns<DeliveryRow[]>();
  return (data ?? []).map((d) => ({
    id: d.id,
    date: d.delivered_on,
    grams: d.weight_g,
    pricePerKg: d.price_per_kg_rp,
    plot: d.plots?.label ?? null,
    lot: d.lot_items?.lots ?? null,
  }));
}

export type ExporterConsent = { id: string; name: string; active: boolean; since: string | null };

// The exporter that registered the farmer plus every exporter with a consent row.
export async function exporterConsents(): Promise<ExporterConsent[]> {
  if (isUiPreview()) return PREVIEW_EXPORTER_CONSENTS;
  const supabase = await createClient();
  const profile = await farmerProfile();
  if (!profile) return [];
  const { data: consents } = await supabase
    .from("consents")
    .select("exporter_id, granted_at, revoked_at")
    .order("granted_at", { ascending: false });
  const ids = [...new Set([profile.exporterId, ...(consents ?? []).map((c) => c.exporter_id as string)])];
  const { data: exporters } = await supabase.from("exporters").select("id, name").in("id", ids).order("name");
  return (exporters ?? []).map((e) => {
    const active = (consents ?? []).find((c) => c.exporter_id === e.id && c.granted_at && !c.revoked_at);
    return { id: e.id, name: e.name, active: Boolean(active), since: active?.granted_at ?? null };
  });
}
