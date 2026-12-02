"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { DeleteState } from "@/components/delete-button";
import type { PlotStatus } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";

export type PlotGeometry =
  | { type: "Point"; coordinates: [number, number] }
  | { type: "Polygon"; coordinates: [number, number][][] };

export type PlotInput = {
  id?: string;
  farmerId: string;
  label: string;
  declaredAreaHa: string;
  geometry: PlotGeometry;
};

export type SaveResult =
  | { ok: true; plotId: string; status: PlotStatus; reasonCodes: string[]; analysisAreaHa: string }
  | { ok: false; error: string };

// The API validates, saves, and checks in one transaction, so a rejected shape is never stored.
export async function savePlot(input: PlotInput): Promise<SaveResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { ok: false, error: "Sesi berakhir, silakan masuk lagi." };
  if (!input.label.trim()) return { ok: false, error: "Isi nama kebun." };
  if (!(Number(input.declaredAreaHa) > 0)) return { ok: false, error: "Luas kebun harus lebih dari 0 ha." };

  const body = {
    label: input.label,
    declared_area_ha: input.declaredAreaHa,
    geometry: input.geometry,
    ...(input.id ? {} : { farmer_id: input.farmerId }),
  };
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/plots${input.id ? `/${input.id}` : ""}`, {
      method: input.id ? "PUT" : "POST",
      headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) {
      // Rule messages arrive as a string; field validation from FastAPI arrives as a list.
      const error =
        typeof result.detail === "string"
          ? result.detail
          : "Periksa isian: nama kebun maksimal 80 huruf dan luas berupa angka dengan paling banyak 4 desimal.";
      return { ok: false, error };
    }
    refresh();
    return {
      ok: true,
      plotId: result.plot_id,
      status: result.check.status,
      reasonCodes: result.check.reason_codes,
      analysisAreaHa: result.check.analysis_area_ha,
    };
  } catch {
    return { ok: false, error: "Server cek kebun tidak bisa dihubungi. Coba lagi nanti." };
  }
}

// Checks, reviews, and evidence rows cascade with the plot (FR-04).
// shortcut: evidence photos stay in the private bucket unreadable once their rows are gone; remove them via the API if storage cost matters.
export async function deletePlot(_: DeleteState, formData: FormData): Promise<DeleteState> {
  const supabase = await createClient();
  const { error } = await supabase.from("plots").delete().eq("id", String(formData.get("id") ?? ""));
  // 23503: deliveries point at this plot, and delivery records must stay traceable to it.
  if (error?.code === "23503") return { error: "Kebun ini sudah punya setoran, jadi tidak bisa dihapus." };
  if (error) return { error: "Kebun gagal dihapus." };
  redirect("/eksportir/kebun");
}
