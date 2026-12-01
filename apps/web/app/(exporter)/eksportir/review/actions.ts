"use server";

import { refresh } from "next/cache";
import { DECISIONS } from "@/lib/evidence";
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
  if (reason.length < 10) return { error: "Tulis alasan keputusan, minimal 10 huruf." };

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
  if (error) return { error: "Keputusan gagal disimpan. Muat ulang halaman, mungkin kebun sudah dicek ulang." };
  refresh();
  return { ok: "Keputusan tersimpan dan tercatat di log audit." };
}
