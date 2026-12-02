import type { PlotStatus } from "@/components/status-badge";

export type ListQuery = { status: PlotStatus | null; q: string };

export const STATUSES: PlotStatus[] = ["HIJAU", "KUNING", "MERAH", "BIRU"];

// Reads ?status= and ?q= from a page's searchParams; unknown values fall back to no filter.
export function parseListQuery(params: Record<string, string | string[] | undefined>): ListQuery {
  const status = typeof params.status === "string" ? params.status.toUpperCase() : "";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  return { status: STATUSES.includes(status as PlotStatus) ? (status as PlotStatus) : null, q };
}

export function matchesQuery(query: ListQuery, status: PlotStatus | null | undefined, text: (string | null | undefined)[]): boolean {
  if (query.status && status !== query.status) return false;
  if (!query.q) return true;
  const needle = query.q.toLowerCase();
  return text.some((t) => t?.toLowerCase().includes(needle));
}
