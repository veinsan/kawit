import type { PlotStatus } from "@/components/status-badge";
import type { Decision } from "@/lib/evidence";
import { createClient } from "@/lib/supabase/server";

// Shape written by POST /lots/{id}/dossier (apps/api/app/routes/dossiers.py). Areas are strings
// with four decimals so they stay exact.
export type DossierSnapshot = {
  lot: { code: string; market: string; harvest_season: string | null };
  exporter: { name: string; is_demo: boolean };
  generated_at: string;
  totals: { plots: number; farmers: number; deliveries: number; weight_g: number };
  plots: {
    id: string;
    label: string;
    farmer: string;
    group: string | null;
    village: string | null;
    kecamatan: string | null;
    geometry_type: "Point" | "Polygon";
    declared_area_ha: string;
    area_ha: string | null;
    status: PlotStatus;
    reason_codes: string[];
    check: { analysis_area_ha: string; forest2020_ha: string; loss_total_ha: string; estate_overlap_ha: string; computed_at: string };
    review: { decision: Decision; reason: string; created_at: string } | null;
    deliveries: number;
    weight_g: number;
  }[];
  thresholds: Record<string, string>[];
  data_versions: unknown[];
  sources: Record<string, { name: string; license: string; attribution: string }>;
  limits: string[];
  // Dossiers made before the legal-basis RAG (A-02) have no such field.
  legal_basis?: { reason_code: string; claims: { text: string; quote: string; locator: string; source_title: string; page_url: string }[] }[];
  geojson: { path: string; features: number };
};

export type DossierRow = { id: string; lot_id: string; created_at: string; geojson_path: string; snapshot: DossierSnapshot };

export type DossierItem = DossierRow & { downloadUrl: string | null };

function fileName(row: DossierRow): string {
  return `${row.snapshot.lot.code}-${row.created_at.slice(0, 10)}.geojson`;
}

// Signed for ten minutes; the bucket is private and readable only in the exporter's own folder.
async function withDownload(rows: DossierRow[]): Promise<DossierItem[]> {
  const supabase = await createClient();
  return Promise.all(
    rows.map(async (row) => {
      const { data } = await supabase.storage
        .from("dossiers")
        .createSignedUrl(row.geojson_path, 600, { download: fileName(row) });
      return { ...row, downloadUrl: data?.signedUrl ?? null };
    }),
  );
}

export async function dossierList(lotId: string): Promise<DossierItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("dossiers")
    .select("id, lot_id, created_at, geojson_path, snapshot")
    .eq("lot_id", lotId)
    .order("created_at", { ascending: false })
    .returns<DossierRow[]>();
  return withDownload(data ?? []);
}

export async function dossier(id: string): Promise<DossierItem | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("dossiers")
    .select("id, lot_id, created_at, geojson_path, snapshot")
    .eq("id", id)
    .returns<DossierRow[]>()
    .maybeSingle();
  if (!data) return null;
  return (await withDownload([data]))[0];
}
