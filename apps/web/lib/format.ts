// Number formats from CLAUDE.md: Rp110.000, 1.250 kg, 0,8500 ha.

export function formatRupiah(rupiah: number): string {
  return `Rp${Math.round(rupiah).toLocaleString("id-ID")}`;
}

/** Weight is stored in grams and shown in kilograms. */
export function formatKg(grams: number): string {
  return `${(grams / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg`;
}

export function formatHa(hectares: number | string | null | undefined): string {
  if (hectares === null || hectares === undefined || hectares === "") return "–";
  return `${Number(hectares).toLocaleString("id-ID", { minimumFractionDigits: 4, maximumFractionDigits: 4 })} ha`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
