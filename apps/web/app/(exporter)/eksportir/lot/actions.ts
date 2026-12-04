"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/delete-button";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string } | null;

export async function createLot(_: FormState, formData: FormData): Promise<FormState> {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const market = String(formData.get("market") ?? "");
  const season = String(formData.get("harvest_season") ?? "").trim();
  if (!/^[A-Z0-9-]{3,30}$/.test(code)) return { error: "Kode lot harus 3 sampai 30 karakter, berisi huruf, angka, atau tanda hubung." };
  if (market !== "eu" && market !== "reguler") return { error: "Pilih pasar lot." };
  // The coffee profile the buyer sees on the origin page; all optional.
  const variety = String(formData.get("variety") ?? "").trim().slice(0, 120) || null;
  const process = String(formData.get("process") ?? "").trim().slice(0, 60) || null;
  const meters = (name: string) => {
    const raw = String(formData.get(name) ?? "").replace(/\./g, "").trim();
    return raw === "" ? null : Number(raw);
  };
  const altitudeMin = meters("altitude_min_m");
  const altitudeMax = meters("altitude_max_m");
  const badAltitude = [altitudeMin, altitudeMax].some((m) => m !== null && (!Number.isInteger(m) || m < 0 || m > 4000));
  if (badAltitude || (altitudeMin !== null && altitudeMax !== null && altitudeMin > altitudeMax)) {
    return { error: "Ketinggian berupa angka meter, 0 sampai 4.000, dengan batas bawah tidak melebihi batas atas." };
  }

  const supabase = await createClient();
  const { data: exporterId } = await supabase.rpc("current_exporter_id");
  // Public page slug for the QR code (L-04); random so lots cannot be guessed.
  const slug = `${code.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}`;
  const { error } = await supabase
    .from("lots")
    .insert({
      exporter_id: exporterId,
      code,
      market,
      harvest_season: season || null,
      public_slug: slug,
      variety,
      process,
      altitude_min_m: altitudeMin,
      altitude_max_m: altitudeMax,
    });
  if (error) return { error: error.code === "23505" ? "Kode lot sudah dipakai." : "Lot gagal dibuat." };
  refresh();
  return { ok: `Lot ${code} dibuat.` };
}

export async function recordDelivery(_: FormState, formData: FormData): Promise<FormState> {
  const farmerId = String(formData.get("farmer_id") ?? "");
  const plotId = String(formData.get("plot_id") ?? "") || null;
  const kg = Number(String(formData.get("kg") ?? "").replace(",", "."));
  const price = Number(String(formData.get("price") ?? "").replace(/\./g, ""));
  const date = String(formData.get("delivered_on") ?? "");
  if (!farmerId) return { error: "Pilih petani." };
  if (!(kg > 0) || kg > 100_000) return { error: "Berat harus lebih dari 0 kg." };
  if (!Number.isInteger(price) || price < 0) return { error: "Harga per kg dalam rupiah bulat, contoh 110000." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Isi tanggal setoran." };

  const supabase = await createClient();
  const { data: exporterId } = await supabase.rpc("current_exporter_id");
  const { error } = await supabase.from("deliveries").insert({
    exporter_id: exporterId,
    farmer_id: farmerId,
    plot_id: plotId,
    weight_g: Math.round(kg * 1000), // weight is stored as integer grams
    price_per_kg_rp: price,
    delivered_on: date,
  });
  if (error) return { error: "Setoran gagal disimpan." };
  refresh();
  return { ok: "Setoran tercatat." };
}

export type AddResult = { added: string[]; refused: { id: string; message: string }[] };

// One insert per delivery, so lot_items_eu_guard refuses only the ineligible ones.
export async function addToLot(lotId: string, deliveryIds: string[]): Promise<AddResult> {
  const supabase = await createClient();
  const result: AddResult = { added: [], refused: [] };
  for (const id of deliveryIds) {
    const { error } = await supabase.from("lot_items").insert({ lot_id: lotId, delivery_id: id });
    if (!error) result.added.push(id);
    else if (error.code === "23505") result.refused.push({ id, message: "Setoran ini sudah ada di lot lain." });
    else result.refused.push({ id, message: error.message });
  }
  if (result.added.length) refresh();
  return result;
}

// The API re-checks every delivery, stores the snapshot and GeoJSON, then the print page opens.
export async function createDossier(lotId: string): Promise<FormState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { error: "Sesi berakhir, silakan masuk lagi." };
  let dossierId: string;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/lots/${lotId}/dossier`, {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    });
    const result = await response.json();
    if (!response.ok) return { error: typeof result.detail === "string" ? result.detail : "Dossier gagal dibuat." };
    dossierId = result.id;
  } catch {
    return { error: "Server dossier tidak bisa dihubungi. Coba lagi nanti." };
  }
  redirect(`/eksportir/lot/${lotId}/dossier/${dossierId}`);
}

export async function removeFromLot(formData: FormData): Promise<void> {
  const supabase = await createClient();
  await supabase.from("lot_items").delete().eq("id", String(formData.get("item_id") ?? ""));
  refresh();
}

// Only a delivery outside every lot can go: lot_items would cascade, and a dossier may already list it.
export async function deleteDelivery(_: DeleteState, formData: FormData): Promise<DeleteState> {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: item } = await supabase.from("lot_items").select("id").eq("delivery_id", id).maybeSingle();
  if (item) return { error: "Keluarkan dulu setoran ini dari lotnya." };
  const { error } = await supabase.from("deliveries").delete().eq("id", id);
  if (error) return { error: "Setoran gagal dihapus." };
  refresh();
  return null;
}
