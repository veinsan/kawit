import type { PlotStatus } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";

export type Market = "eu" | "reguler";

export type LotSummary = {
  id: string;
  code: string;
  market: Market;
  harvestSeason: string | null;
  publicSlug: string | null;
  deliveries: number;
  grams: number;
};

type LotRow = {
  id: string;
  code: string;
  market: Market;
  harvest_season: string | null;
  public_slug: string | null;
  lot_items: { deliveries: { weight_g: number } | null }[];
};

export async function lotList(): Promise<LotSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("lots")
    .select("id, code, market, harvest_season, public_slug, lot_items(deliveries(weight_g))")
    .order("code")
    .returns<LotRow[]>();
  return (data ?? []).map((lot) => ({
    id: lot.id,
    code: lot.code,
    market: lot.market,
    harvestSeason: lot.harvest_season,
    publicSlug: lot.public_slug,
    deliveries: lot.lot_items.length,
    grams: lot.lot_items.reduce((sum, item) => sum + (item.deliveries?.weight_g ?? 0), 0),
  }));
}

export type DeliveryRow = {
  id: string;
  itemId: string | null;
  lotId: string | null;
  farmer: string;
  group: string;
  plotId: string | null;
  plot: string | null;
  status: PlotStatus | null;
  verified: boolean;
  grams: number;
  pricePerKg: number;
  deliveredOn: string;
};

type RawDelivery = {
  id: string;
  weight_g: number;
  price_per_kg_rp: number;
  delivered_on: string;
  plot_id: string | null;
  farmers: { name: string; farmer_groups: { name: string } | null } | null;
  plots: { label: string } | null;
  // delivery_id is unique in lot_items, so PostgREST embeds one item or null.
  lot_items: { id: string; lot_id: string } | null;
};

type PlotStatusRow = { id: string; plot_checks: { status: PlotStatus }[] };

// Every delivery of this exporter with its plot's latest status and EU eligibility.
export async function deliveries(): Promise<DeliveryRow[]> {
  const supabase = await createClient();
  const [{ data: rows }, { data: plots }, { data: verification }] = await Promise.all([
    supabase
      .from("deliveries")
      .select("id, weight_g, price_per_kg_rp, delivered_on, plot_id, farmers(name, farmer_groups(name)), plots(label), lot_items(id, lot_id)")
      .order("delivered_on", { ascending: false })
      .returns<RawDelivery[]>(),
    supabase
      .from("plots")
      .select("id, plot_checks(status, computed_at)")
      .order("computed_at", { referencedTable: "plot_checks", ascending: false })
      .limit(1, { referencedTable: "plot_checks" })
      .returns<PlotStatusRow[]>(),
    supabase.from("plot_verification").select("plot_id, verified"),
  ]);
  const status = new Map((plots ?? []).map((p) => [p.id, p.plot_checks[0]?.status ?? null]));
  const verified = new Set((verification ?? []).filter((v) => v.verified).map((v) => v.plot_id as string));
  return (rows ?? []).map((d) => ({
    id: d.id,
    itemId: d.lot_items?.id ?? null,
    lotId: d.lot_items?.lot_id ?? null,
    farmer: d.farmers?.name ?? "",
    group: d.farmers?.farmer_groups?.name ?? "",
    plotId: d.plot_id,
    plot: d.plots?.label ?? null,
    status: d.plot_id ? (status.get(d.plot_id) ?? null) : null,
    verified: d.plot_id ? verified.has(d.plot_id) : false,
    grams: d.weight_g,
    pricePerKg: d.price_per_kg_rp,
    deliveredOn: d.delivered_on,
  }));
}

export type FarmerPlots = { id: string; name: string; plots: { id: string; label: string }[] };

// Farmers this exporter knows; plots appear only for farmers with active consent (RLS).
export async function farmerPlots(): Promise<FarmerPlots[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("farmers")
    .select("id, name, plots(id, label)")
    .order("name")
    .returns<FarmerPlots[]>();
  return data ?? [];
}
