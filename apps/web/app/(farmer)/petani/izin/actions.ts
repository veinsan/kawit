"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ConsentState = { error?: string; ok?: string } | null;

// Izinkan: a new consent given in the app. RLS lets the farmer write only own rows.
export async function grantConsent(exporterId: string): Promise<ConsentState> {
  const supabase = await createClient();
  const { data: farmerId } = await supabase.rpc("current_farmer_id");
  if (!farmerId) return { error: "Sesi berakhir, silakan masuk lagi." };
  const { error } = await supabase
    .from("consents")
    .insert({ farmer_id: farmerId, exporter_id: exporterId, method: "app", granted_at: new Date().toISOString() });
  // 23505: an open consent already exists, which is the wanted end state.
  if (error && error.code !== "23505") return { error: "Izin gagal disimpan. Coba lagi." };
  refresh();
  return { ok: "Izin diberikan." };
}

// Cabut: from now on the exporter no longer reads plots, phone, or evidence (RLS).
export async function revokeConsent(exporterId: string): Promise<ConsentState> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("consents")
    .update({ revoked_at: new Date().toISOString() })
    .eq("exporter_id", exporterId)
    .is("revoked_at", null);
  if (error) return { error: "Izin gagal dicabut. Coba lagi." };
  refresh();
  return { ok: "Izin dicabut." };
}
