import type { CheckValues } from "@/components/check-facts";
import type { PlotStatus } from "@/components/status-badge";
import type { Decision } from "@/lib/evidence";
import { distanceMeters, plotAnchor } from "@/lib/evidence-request";
import { createClient } from "@/lib/supabase/server";
import { isUiPreview, PREVIEW_REVIEW_QUEUE } from "@/lib/ui-preview";

type Review = { id: string; decision: Decision; reason: string; created_at: string; check_id: string };

type QueueRow = {
  id: string;
  label: string;
  farmers: { name: string; farmer_groups: { name: string } | null } | null;
  plot_checks: { id: string; status: PlotStatus; computed_at: string; reviews: Review[] }[];
};

export type QueueItem = {
  id: string;
  label: string;
  farmer: string;
  group: string;
  status: Exclude<PlotStatus, "HIJAU">;
  checkedAt: string;
  decision: Decision | null;
};

const PRIORITY: Record<Exclude<PlotStatus, "HIJAU">, number> = { MERAH: 0, BIRU: 1, KUNING: 2 };

// Plots whose latest check is not HIJAU, with the latest decision on that check, if any.
export async function reviewQueue(): Promise<QueueItem[]> {
  if (isUiPreview()) return PREVIEW_REVIEW_QUEUE;
  const supabase = await createClient();
  const { data } = await supabase
    .from("plots")
    .select("id, label, farmers(name, farmer_groups(name)), plot_checks(id, status, computed_at, reviews(id, decision, reason, created_at, check_id))")
    .order("computed_at", { referencedTable: "plot_checks", ascending: false })
    .limit(1, { referencedTable: "plot_checks" })
    .returns<QueueRow[]>();

  const items: QueueItem[] = [];
  for (const plot of data ?? []) {
    const check = plot.plot_checks[0];
    if (!check || check.status === "HIJAU") continue;
    const latest = [...check.reviews].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    items.push({
      id: plot.id,
      label: plot.label,
      farmer: plot.farmers?.name ?? "",
      group: plot.farmers?.farmer_groups?.name ?? "",
      status: check.status,
      checkedAt: check.computed_at,
      decision: latest?.decision ?? null,
    });
  }
  return items.sort((a, b) => PRIORITY[a.status] - PRIORITY[b.status] || a.label.localeCompare(b.label, "id"));
}

type EvidenceRow = {
  id: string;
  kind: string;
  created_at: string;
  storage_path: string | null;
  lat: number | null;
  lon: number | null;
  accuracy_m: number | null;
  request_id: string | null;
};

type DetailRow = {
  id: string;
  farmer_id: string;
  label: string;
  declared_area_ha: number;
  geom: { type: "Point" | "Polygon"; coordinates: unknown };
  farmers: {
    name: string;
    doc_status: string;
    is_demo: boolean;
    farmer_groups: { name: string; village: string; kecamatan: string } | null;
  } | null;
  plot_checks: {
    id: string;
    status: PlotStatus;
    reason_codes: string[];
    analysis_area_ha: number;
    forest2020_ha: number;
    loss_ha_by_year: Record<string, string>;
    loss_total_ha: number;
    estate_overlap_ha: number;
    computed_at: string;
    coffee_ha: number | null;
  }[];
  evidence: EvidenceRow[];
};

export type Evidence = {
  id: string;
  kind: string;
  createdAt: string;
  photoUrl: string | null;
  accuracyM: number | null;
  distanceM: number | null;
  requestId: string | null;
};

export type EvidenceRequest = { id: string; message: string; status: string; createdAt: string; answeredAt: string | null };

export type ReviewDetail = {
  id: string;
  label: string;
  declaredAreaHa: number;
  geometry: { type: "Point" | "Polygon"; coordinates: unknown };
  farmer: { name: string; docStatus: string; isDemo: boolean; group: string; village: string; kecamatan: string };
  latest: (CheckValues & { id: string; status: PlotStatus; reasonCodes: string[]; computedAt: string; coffeeHa: number | null }) | null;
  reviews: (Review & { onLatest: boolean })[];
  evidence: Evidence[];
  requests: EvidenceRequest[];
  // Farmer's WhatsApp number (62...), readable only with active consent; null for demo farmers.
  phone: string | null;
  verified: boolean;
};

export async function reviewDetail(id: string): Promise<ReviewDetail | null> {
  const supabase = await createClient();
  const [{ data, error }, { data: reviews }, { data: verified }] = await Promise.all([
    supabase
      .from("plots")
      .select(
        "id, farmer_id, label, declared_area_ha, geom, farmers(name, doc_status, is_demo, farmer_groups(name, village, kecamatan)), " +
          "plot_checks(id, status, reason_codes, analysis_area_ha, forest2020_ha, loss_ha_by_year, loss_total_ha, estate_overlap_ha, computed_at, coffee_ha), " +
          "evidence(id, kind, created_at, storage_path, lat, lon, accuracy_m, request_id)",
      )
      .eq("id", id)
      .order("computed_at", { referencedTable: "plot_checks", ascending: false })
      .limit(1, { referencedTable: "plot_checks" })
      .order("created_at", { referencedTable: "evidence", ascending: false })
      .maybeSingle<DetailRow>(),
    // reviews link to plots only through plot_checks, so PostgREST cannot embed them here.
    supabase
      .from("reviews")
      .select("id, decision, reason, created_at, check_id")
      .eq("plot_id", id)
      .order("created_at", { ascending: false })
      .returns<Review[]>(),
    // The same rule the EU lot trigger uses.
    supabase.rpc("plot_is_verified", { p_plot: id }),
  ]);
  if (error) throw new Error(`reviewDetail: ${error.message}`);
  if (!data) return null;
  const check = data.plot_checks[0];

  const paths = data.evidence.flatMap((e) => (e.storage_path ? [e.storage_path] : []));
  const [{ data: requests }, { data: privateRow }, { data: signed }] = await Promise.all([
    supabase
      .from("evidence_requests")
      .select("id, message, status, created_at, answered_at")
      .eq("plot_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("farmer_private").select("phone").eq("farmer_id", data.farmer_id).maybeSingle(),
    // The evidence bucket is private; photos open through ten-minute signed URLs.
    paths.length ? supabase.storage.from("evidence").createSignedUrls(paths, 600) : Promise.resolve({ data: [] }),
  ]);
  const photoUrl = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  const anchor = plotAnchor(data.geom);
  return {
    id: data.id,
    label: data.label,
    declaredAreaHa: Number(data.declared_area_ha),
    geometry: data.geom,
    farmer: {
      name: data.farmers?.name ?? "",
      docStatus: data.farmers?.doc_status ?? "none",
      isDemo: data.farmers?.is_demo ?? false,
      group: data.farmers?.farmer_groups?.name ?? "",
      village: data.farmers?.farmer_groups?.village ?? "",
      kecamatan: data.farmers?.farmer_groups?.kecamatan ?? "",
    },
    latest: check
      ? {
          id: check.id,
          status: check.status,
          reasonCodes: check.reason_codes,
          analysisAreaHa: Number(check.analysis_area_ha),
          forest2020Ha: Number(check.forest2020_ha),
          lossByYear: Object.fromEntries(Object.entries(check.loss_ha_by_year).map(([y, v]) => [y, Number(v)])),
          lossTotalHa: Number(check.loss_total_ha),
          estateOverlapHa: Number(check.estate_overlap_ha),
          computedAt: check.computed_at,
          coffeeHa: check.coffee_ha === null ? null : Number(check.coffee_ha),
        }
      : null,
    reviews: (reviews ?? []).map((r) => ({ ...r, onLatest: r.check_id === check?.id })),
    evidence: data.evidence.map((e) => ({
      id: e.id,
      kind: e.kind,
      createdAt: e.created_at,
      photoUrl: e.storage_path ? (photoUrl.get(e.storage_path) ?? null) : null,
      accuracyM: e.accuracy_m === null ? null : Number(e.accuracy_m),
      distanceM: e.lat === null || e.lon === null ? null : distanceMeters([Number(e.lon), Number(e.lat)], anchor),
      requestId: e.request_id,
    })),
    requests: (requests ?? []).map((r) => ({
      id: r.id,
      message: r.message,
      status: r.status,
      createdAt: r.created_at,
      answeredAt: r.answered_at,
    })),
    phone: privateRow?.phone ?? null,
    verified: Boolean(verified),
  };
}
