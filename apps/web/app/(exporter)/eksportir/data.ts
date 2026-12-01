import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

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
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("exporter_kpis");
  if (error) throw new Error(`exporter_kpis: ${error.message}`);
  return data as Kpis;
});

export async function exporterProfile(): Promise<{ name: string; isDemo: boolean } | null> {
  const supabase = await createClient();
  const { data: id } = await supabase.rpc("current_exporter_id");
  if (!id) return null;
  const { data } = await supabase.from("exporters").select("name, is_demo").eq("id", id).maybeSingle();
  return data ? { name: data.name, isDemo: data.is_demo } : null;
}

export type BlockedLot = { lot_id: string; code: string; ineligible: number; deliveries: number };

export async function blockedLots(): Promise<BlockedLot[]> {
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
