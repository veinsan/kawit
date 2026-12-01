import type { PlotStatus } from "@/components/status-badge";

// Evidence checklist per status, from docs/ARCHITECTURE.md section 4.4.
export const EVIDENCE_CHECKLIST: Record<Exclude<PlotStatus, "HIJAU">, string[]> = {
  KUNING: ["Foto di bawah tajuk pohon naungan", "Pernyataan tahun tanam kopi"],
  MERAH: ["Kunjungan verifikasi lapangan", "Foto kondisi kebun saat ini", "Penjelasan penyebab kehilangan tutupan pohon"],
  BIRU: [
    "Perjanjian kerja sama LMDH atau izin perhutanan sosial",
    "Foto sistem agroforestri di kebun",
    "Pernyataan tidak ada tegakan yang dibuka setelah 2020",
  ],
};

export const DECISIONS = [
  { value: "lolos", label: "Lolos", hint: "Bukti lengkap. Setoran boleh masuk lot Eropa." },
  { value: "lolos_catatan", label: "Lolos dengan catatan", hint: "Boleh masuk lot Eropa, dengan catatan untuk dipantau." },
  { value: "verifikasi_lapangan", label: "Perlu verifikasi lapangan", hint: "Belum boleh masuk lot Eropa sampai dikunjungi." },
  { value: "ditolak", label: "Ditolak", hint: "Setoran hanya untuk lot reguler." },
] as const;

export type Decision = (typeof DECISIONS)[number]["value"];

export const DECISION_LABEL: Record<Decision, string> = Object.fromEntries(
  DECISIONS.map((d) => [d.value, d.label]),
) as Record<Decision, string>;
