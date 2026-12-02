"use server";

import { refresh } from "next/cache";
import type { DeleteState } from "@/components/delete-button";
import { createClient } from "@/lib/supabase/server";

// Every write runs as the signed-in exporter; RLS decides what is allowed.

export type ActionState = { error?: string; ok?: string } | null;

export type ImportResult = {
  accepted: { line: number; farmer: string; plot: string | null; status: string | null }[];
  rejected: { line: number; reason: string }[];
  groups_created: number;
  farmers_created: number;
  plots_created: number;
};
export type ImportState = { error?: string; result?: ImportResult } | null;

const DOC_STATUS = ["shm", "stdb", "lmdh", "ps_permit", "none"];

function text(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

function phoneOrNull(raw: string): string | null | false {
  if (!raw) return null;
  let digits = raw.replace(/[\s\-().]/g, "").replace(/^\+/, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  return /^628\d{7,12}$/.test(digits) ? digits : false;
}

export async function createGroup(_: ActionState, formData: FormData): Promise<ActionState> {
  const [name, village, kecamatan] = ["name", "village", "kecamatan"].map((n) => text(formData, n));
  if (!name || !village || !kecamatan) return { error: "Isi nama kelompok, desa, dan kecamatan." };
  const supabase = await createClient();
  const { data: exporterId } = await supabase.rpc("current_exporter_id");
  const { error } = await supabase
    .from("farmer_groups")
    .insert({ exporter_id: exporterId, name, village, kecamatan });
  if (error) return { error: "Kelompok gagal disimpan." };
  refresh();
  return { ok: `${name} ditambahkan.` };
}

export async function createFarmer(_: ActionState, formData: FormData): Promise<ActionState> {
  const name = text(formData, "name");
  const groupId = text(formData, "group_id");
  const docStatus = text(formData, "doc_status") || "none";
  const paperConsent = formData.get("paper_consent") === "on";
  const phone = phoneOrNull(text(formData, "phone"));
  if (!name || !groupId) return { error: "Isi nama petani dan pilih kelompok." };
  if (!DOC_STATUS.includes(docStatus)) return { error: "Status dokumen tidak dikenal." };
  if (phone === false) return { error: "Nomor telepon tidak valid. Contoh: 081234567890." };
  if (phone && !paperConsent) return { error: "Nomor telepon hanya disimpan setelah petani memberi izin." };

  const supabase = await createClient();
  const { data: exporterId } = await supabase.rpc("current_exporter_id");
  const { data: farmer, error } = await supabase
    .from("farmers")
    .insert({ name, group_id: groupId, doc_status: docStatus, created_by_exporter: exporterId })
    .select("id")
    .single();
  if (error || !farmer) return { error: "Petani gagal disimpan." };

  if (paperConsent) {
    const { error: consentError } = await supabase.from("consents").insert({
      farmer_id: farmer.id,
      exporter_id: exporterId,
      method: "paper_form",
      granted_at: new Date().toISOString(),
    });
    if (consentError) return { error: "Petani tersimpan, tetapi izin gagal dicatat." };
    if (phone) await supabase.from("farmer_private").insert({ farmer_id: farmer.id, phone });
  }
  refresh();
  return { ok: `${name} ditambahkan.` };
}

export async function updateFarmer(formData: FormData): Promise<void> {
  const id = text(formData, "id");
  const name = text(formData, "name");
  const docStatus = text(formData, "doc_status");
  if (!id || !name || !DOC_STATUS.includes(docStatus)) return;
  const supabase = await createClient();
  await supabase.from("farmers").update({ name, doc_status: docStatus }).eq("id", id);
  refresh();
}

export async function recordPaperConsent(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: exporterId } = await supabase.rpc("current_exporter_id");
  await supabase.from("consents").insert({
    farmer_id: text(formData, "id"),
    exporter_id: exporterId,
    method: "paper_form",
    granted_at: new Date().toISOString(),
  });
  refresh();
}

export async function deleteFarmer(_: DeleteState, formData: FormData): Promise<DeleteState> {
  const supabase = await createClient();
  const { error } = await supabase.from("farmers").delete().eq("id", text(formData, "id"));
  // 23503: deliveries or a farmer account still point at this farmer, and they are records to keep.
  if (error?.code === "23503") return { error: "Petani sudah punya setoran atau akun, jadi tidak bisa dihapus." };
  if (error) return { error: "Petani gagal dihapus." };
  refresh();
  return null;
}

export async function deleteGroup(_: DeleteState, formData: FormData): Promise<DeleteState> {
  const supabase = await createClient();
  const { error } = await supabase.from("farmer_groups").delete().eq("id", text(formData, "id"));
  if (error) return { error: "Kelompok gagal dihapus." };
  refresh();
  return null;
}

export async function importCsv(_: ImportState, formData: FormData): Promise<ImportState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Pilih berkas CSV." };
  if (file.size > 1_000_000) return { error: "Berkas CSV maksimal 1 MB." };

  const supabase = await createClient();
  // The API verifies this token with Supabase Auth before reading anything.
  const { data } = await supabase.auth.getSession();
  if (!data.session) return { error: "Sesi berakhir, silakan masuk lagi." };

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/imports/csv`, {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "text/csv" },
      body: await file.text(),
    });
    const body = await response.json();
    if (!response.ok) return { error: typeof body.detail === "string" ? body.detail : "Impor gagal." };
    refresh();
    return { result: body as ImportResult };
  } catch {
    return { error: "Server impor tidak bisa dihubungi. Coba lagi nanti." };
  }
}
