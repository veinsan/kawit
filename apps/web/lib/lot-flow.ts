// Lot flow diagram data (docs/PRD.md US-10): farmer group -> plot verification -> lot.
// Deliveries from plots that are not verified are "blocked": they cannot enter an EU lot.

export type FlowKind = "group" | "verified" | "blocked" | "eu" | "reguler" | "none";
export type FlowNode = { name: string; kind: FlowKind; kg: number };
export type FlowLink = { source: number; target: number; value: number; blocked: boolean };

type Delivery = { group: string; verified: boolean; lotId: string | null; grams: number };
type Lot = { id: string; code: string; market: "eu" | "reguler" };

export function lotFlow(deliveries: Delivery[], lots: Lot[]): { nodes: FlowNode[]; links: FlowLink[] } {
  const nodes: FlowNode[] = [];
  const index = new Map<string, number>();
  const node = (key: string, name: string, kind: FlowKind) => {
    if (!index.has(key)) {
      index.set(key, nodes.length);
      nodes.push({ name, kind, kg: 0 });
    }
    return index.get(key)!;
  };
  const grams = new Map<string, { source: number; target: number; grams: number; blocked: boolean }>();
  const add = (source: number, target: number, g: number, blocked: boolean) => {
    const key = `${source}>${target}`;
    const link = grams.get(key) ?? { source, target, grams: 0, blocked };
    link.grams += g;
    grams.set(key, link);
  };

  const lotById = new Map(lots.map((l) => [l.id, l]));
  // Groups first, sorted, so the diagram reads the same on every load.
  for (const group of [...new Set(deliveries.map((d) => d.group))].sort((a, b) => a.localeCompare(b, "id"))) {
    node(`g:${group}`, group || "Tanpa kelompok", "group");
  }
  const verified = node("v:ok", "Kebun terverifikasi", "verified");
  const blocked = node("v:blocked", "Kebun belum lolos", "blocked");

  // Lots in a fixed order (EU, then regular, then not yet in a lot), only those with deliveries.
  const used = new Set(deliveries.map((d) => d.lotId));
  for (const lot of [...lots].sort((a, b) => a.market.localeCompare(b.market) || a.code.localeCompare(b.code))) {
    if (used.has(lot.id)) node(`l:${lot.id}`, lot.code, lot.market);
  }
  if (used.has(null)) node("l:none", "Belum masuk lot", "none");

  for (const d of deliveries) {
    const status = d.verified ? verified : blocked;
    const lot = d.lotId ? lotById.get(d.lotId) : undefined;
    const target = lot ? node(`l:${lot.id}`, lot.code, lot.market) : node("l:none", "Belum masuk lot", "none");
    add(index.get(`g:${d.group}`)!, status, d.grams, !d.verified);
    add(status, target, d.grams, !d.verified);
    nodes[target].kg += d.grams / 1000;
  }
  for (const link of grams.values()) {
    if (nodes[link.source].kind === "group") {
      nodes[link.source].kg += link.grams / 1000;
      nodes[link.target].kg += link.grams / 1000;
    }
  }

  return {
    nodes,
    links: [...grams.values()].map((l) => ({ source: l.source, target: l.target, value: l.grams / 1000, blocked: l.blocked })),
  };
}
