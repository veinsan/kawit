import { cache } from "react";
import { DEMO_BIRU_PLOT, DEMO_EU_LOT_CODE, DEMO_MERAH_PLOT, type TourFacts } from "@/lib/demo-tour";
import { createClient } from "@/lib/supabase/server";
import {
  isUiPreview,
  PREVIEW_BLOCKED_LOTS,
  PREVIEW_EXPORTER_PROFILE,
  PREVIEW_FARMERS_WITHOUT_CONSENT,
  PREVIEW_KPIS,
  PREVIEW_READY_EU_LOTS,
  PREVIEW_TOUR_FACTS,
} from "@/lib/ui-preview";
import { plotFeatures } from "./peta/data";

// Shape of public.exporter_kpis() (migration 20261203000001). Weight in grams.
export type Kpis = {
  plots: number;
  plots_verified: number;
  farmers_consented: number;
  farmers_mapped: number;
  farmers_without_consent: number;
  plots_to_review: number;
  lots_ready: number;
  lots_blocked: number;
  verified_eu_g: number;
};

// Cached per request: the KPI cards and the task queue read the same figures.
export const kpis = cache(async (): Promise<Kpis> => {
  if (isUiPreview()) return PREVIEW_KPIS;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("exporter_kpis");
  if (error) throw new Error(`exporter_kpis: ${error.message}`);
  return data as Kpis;
});

export async function exporterProfile(): Promise<{ name: string; isDemo: boolean } | null> {
  if (isUiPreview()) return PREVIEW_EXPORTER_PROFILE;
  const supabase = await createClient();
  const { data: id } = await supabase.rpc("current_exporter_id");
  if (!id) return null;
  const { data } = await supabase.from("exporters").select("name, is_demo").eq("id", id).maybeSingle();
  return data ? { name: data.name, isDemo: data.is_demo } : null;
}

// What the demo story has left in the data so far (lib/demo-tour.ts), read under the exporter's RLS.
export async function tourFacts(): Promise<TourFacts> {
  if (isUiPreview()) return PREVIEW_TOUR_FACTS;
  const supabase = await createClient();
  const [requests, evidence, verified, merah, lot] = await Promise.all([
    supabase.from("evidence_requests").select("id", { count: "exact", head: true }).eq("plot_id", DEMO_BIRU_PLOT),
    supabase.from("evidence").select("id", { count: "exact", head: true }).eq("plot_id", DEMO_BIRU_PLOT),
    supabase.from("plot_verification").select("verified").eq("plot_id", DEMO_BIRU_PLOT).maybeSingle<{ verified: boolean }>(),
    supabase.from("deliveries").select("lot_items(lots(market))").eq("plot_id", DEMO_MERAH_PLOT)
      .returns<{ lot_items: { lots: { market: string } | null } | null }[]>(),
    supabase.from("lots").select("id, dossiers(id)").eq("code", DEMO_EU_LOT_CODE).maybeSingle<{ id: string; dossiers: { id: string }[] }>(),
  ]);
  return {
    requested: (requests.count ?? 0) > 0,
    answered: (evidence.count ?? 0) > 0,
    decided: verified.data?.verified ?? false,
    merahMoved: (merah.data ?? []).some((d) => d.lot_items?.lots?.market === "reguler"),
    dossier: (lot.data?.dossiers.length ?? 0) > 0,
    euLotId: lot.data?.id ?? null,
  };
}

// EU lots whose every delivery is eligible, for the readiness card.
export async function readyEuLots(): Promise<{ lot_id: string; code: string; weight_g: number }[]> {
  if (isUiPreview()) return PREVIEW_READY_EU_LOTS;
  const supabase = await createClient();
  const { data } = await supabase
    .from("lot_readiness")
    .select("lot_id, code, weight_g, deliveries, ineligible")
    .eq("market", "eu")
    .eq("ineligible", 0)
    .gt("deliveries", 0)
    .order("code")
    .returns<{ lot_id: string; code: string; weight_g: number }[]>();
  return data ?? [];
}

export type BlockedLot = { lot_id: string; code: string; ineligible: number; deliveries: number };

export async function blockedLots(): Promise<BlockedLot[]> {
  if (isUiPreview()) return PREVIEW_BLOCKED_LOTS;
  const supabase = await createClient();
  const { data } = await supabase
    .from("lot_readiness")
    .select("lot_id, code, ineligible, deliveries")
    .eq("market", "eu")
    .gt("ineligible", 0)
    .order("code")
    .returns<BlockedLot[]>();
  return data ?? [];
}

type FarmerConsentRow = {
  id: string;
  name: string;
  farmer_groups: { name: string } | null;
  consents: { granted_at: string | null; revoked_at: string | null }[];
};

// Farmers this exporter created who have no active consent, so their plots stay hidden.
export async function farmersWithoutConsent(limit: number): Promise<{ id: string; name: string; group: string; revoked: boolean }[]> {
  if (isUiPreview()) return PREVIEW_FARMERS_WITHOUT_CONSENT.slice(0, limit);
  const supabase = await createClient();
  const { data: exporterId } = await supabase.rpc("current_exporter_id");
  const { data } = await supabase
    .from("farmers")
    .select("id, name, farmer_groups(name), consents(granted_at, revoked_at)")
    .eq("created_by_exporter", exporterId)
    .order("name")
    .returns<FarmerConsentRow[]>();
  return (data ?? [])
    .filter((f) => !f.consents.some((c) => c.granted_at && !c.revoked_at))
    .slice(0, limit)
    .map((f) => ({ id: f.id, name: f.name, group: f.farmer_groups?.name ?? "", revoked: f.consents.some((c) => c.revoked_at) }));
}

// Cached per request: the dashboard map and the plot thumbnails read the same rows.
// (peta/data.ts holds server actions, so it can only export plain async functions.)
export const cachedPlotFeatures = cache(plotFeatures);

/** Plot id to its point (or polygon centre), for the thumbnails in lists. */
export async function plotPositions(): Promise<Map<string, [number, number]>> {
  const { points } = await cachedPlotFeatures();
  return new Map(points.features.map((f) => [f.properties.id, [f.geometry.coordinates[0], f.geometry.coordinates[1]]]));
}
