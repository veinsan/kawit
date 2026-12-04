import type { PlotStatus } from "@/components/status-badge";

// One plain sentence per plot for the farmer view (docs/PRD.md US-12). Short words only.
const SENTENCE: Record<PlotStatus, string> = {
  HIJAU: "Kebun aman. Kopi dari kebun ini boleh masuk lot Eropa.",
  KUNING: "Dari satelit, kebun ini terlihat banyak pohon. Kirim foto dari bawah pohon naungan supaya bisa diperiksa.",
  MERAH: "Ada pohon yang hilang di kebun ini setelah tahun 2020. Petugas eksportir perlu memeriksanya langsung.",
  BIRU: "Kebun ini ada di kawasan hutan negara. Kirim bukti kerja sama LMDH dan foto kebun.",
};

export function farmerSentence(status: PlotStatus | null, verified: boolean): string {
  if (!status) return "Kebun ini belum dicek.";
  if (verified && status !== "HIJAU") return "Bukti sudah diperiksa. Kopi dari kebun ini boleh masuk lot Eropa.";
  return SENTENCE[status];
}

export const REQUEST_STATUS: Record<string, string> = {
  terkirim: "Menunggu bukti",
  dijawab: "Bukti terkirim",
  selesai: "Selesai",
};
