"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { DECISIONS } from "@/lib/evidence";
import { aiText } from "@/lib/ai";
import { whatsappUrl } from "@/lib/evidence-request";
import { createClient } from "@/lib/supabase/server";

export type DecisionState = { error?: string; ok?: string } | null;

// RLS allows the insert only for the signed-in reviewer of this exporter, on a consented plot.
// The reviews_audit trigger writes the audit row in the same transaction.
export async function recordDecision(_: DecisionState, formData: FormData): Promise<DecisionState> {
  const plotId = String(formData.get("plot_id") ?? "");
  const checkId = String(formData.get("check_id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!DECISIONS.some((d) => d.value === decision)) return { error: "Pilih salah satu keputusan." };
  if (reason.length < 10) return { error: "Tulis alasan keputusan, minimal 10 karakter." };

  const supabase = await createClient();
  const [{ data: claims }, { data: exporterId }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.rpc("current_exporter_id"),
  ]);
  const reviewerId = claims?.claims.sub;
  if (!reviewerId || !exporterId) return { error: "Sesi berakhir, silakan masuk lagi." };

  const { error } = await supabase.from("reviews").insert({
    plot_id: plotId,
    check_id: checkId,
    exporter_id: exporterId,
    reviewer_id: reviewerId,
    decision,
    reason,
  });
  if (error) return { error: "Keputusan gagal disimpan. Muat ulang halaman, karena kebun ini mungkin sudah dicek ulang." };
  // Answered requests are settled by the decision; open ones stay open for the farmer.
  await supabase.from("evidence_requests").update({ status: "selesai" }).eq("plot_id", plotId).eq("status", "dijawab");
  refresh();
  return { ok: "Keputusan tersimpan dan tercatat di audit log." };
}

export type RequestState = { error?: string; ok?: string; whatsapp?: string } | null;

// The request appears in the farmer's Pesan screen (Realtime) and comes back with a
// WhatsApp link, because many farmers open WhatsApp before any website.
// The evidence_requests_audit trigger writes the audit row.
export async function requestEvidence(_: RequestState, formData: FormData): Promise<RequestState> {
  const plotId = String(formData.get("plot_id") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  if (message.length < 10) return { error: "Tulis permintaan bukti, minimal 10 karakter." };
  if (message.length > 1000) return { error: "Permintaan terlalu panjang, maksimal 1.000 huruf." };

  const supabase = await createClient();
  const { data: exporterId } = await supabase.rpc("current_exporter_id");
  if (!exporterId) return { error: "Sesi berakhir, silakan masuk lagi." };
  const { data: created, error } = await supabase
    .from("evidence_requests")
    .insert({ plot_id: plotId, exporter_id: exporterId, message })
    .select("id")
    .single();
  if (error || !created) return { error: "Permintaan gagal dikirim. Pastikan petani masih memberi izin data." };
  // A plain-language opener for WhatsApp (A-01); the exporter's own checklist text follows it.
  const plain = await aiText(`/ai/farmer-message/${created.id}`);

  const { data: plot } = await supabase.from("plots").select("farmer_id").eq("id", plotId).maybeSingle();
  const { data: privateRow } = plot
    ? await supabase.from("farmer_private").select("phone").eq("farmer_id", plot.farmer_id).maybeSingle()
    : { data: null };
  const head = await headers();
  const origin = `${head.get("x-forwarded-proto") ?? "http"}://${head.get("host")}`;
  refresh();
  return {
    ok: "Permintaan terkirim ke menu Pesan petani.",
    whatsapp: whatsappUrl(
      privateRow?.phone ?? null,
      `${plain && !plain.is_fallback ? `${plain.text}\n\n` : ""}${message}\n\n${origin}/petani/pesan`,
    ),
  };
}
