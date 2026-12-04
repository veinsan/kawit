// The demo story of docs/BUSINESS.md section 15 as a checklist for judges. Each step is ticked
// from the data the step leaves behind, so the list stays right across a switch to the farmer
// view, and starts over after `scripts.seed_demo --reset`.

// Core plots and lot from supabase/seed.sql and scripts/seed_demo.py.
export const DEMO_BIRU_PLOT = "d0000000-0000-0000-0000-0000000000c2"; // Kebun Leuweung Malabar, Pak Asep
export const DEMO_MERAH_PLOT = "d0000000-0000-0000-0000-0000000000c4"; // Kebun Cikembang, Pak Dadang
export const DEMO_EU_LOT_CODE = "EU-2026-01";

export type TourFacts = {
  requested: boolean; // an evidence request for the BIRU plot exists
  answered: boolean; // the farmer sent evidence for the BIRU plot
  decided: boolean; // the BIRU plot is verified by a review on its latest check
  merahMoved: boolean; // a delivery of the MERAH plot sits in a regular lot
  dossier: boolean; // the EU lot has a dossier
  euLotId: string | null;
};

export type TourStep = {
  title: string;
  note: string;
  href: string;
  // null: nothing in the data records this step, so it is never ticked.
  done: boolean | null;
  // "farmer": the step happens in the farmer view, reached without signing out.
  as?: "farmer";
};

export function tourSteps(f: TourFacts): TourStep[] {
  const lot = f.euLotId ? `/eksportir/lot/${f.euLotId}` : "/eksportir/lot";
  const biru = `/eksportir/review/${DEMO_BIRU_PLOT}`;
  return [
    { title: "Lihat peta risiko", note: "Semua kebun pemasok dengan warna status dan lapisan hutan dari satelit.", href: "/eksportir/peta", done: null },
    { title: "Minta bukti untuk kebun BIRU", note: "Kebun Leuweung Malabar ada di kawasan hutan negara. Baca hasil ceknya, lalu kirim permintaan bukti ke petani.", href: biru, done: f.requested },
    { title: "Kirim foto sebagai petani", note: "Pindah ke tampilan Pak Asep tanpa keluar, buka Pesan, lalu kirim foto dari kebun.", href: "/petani/pesan", done: f.answered, as: "farmer" },
    { title: "Putuskan: Lolos dengan catatan", note: "Foto petani sudah muncul di halaman review. Catat keputusan dan alasannya.", href: biru, done: f.decided },
    { title: "Coba setoran MERAH di lot Eropa", note: "Tambahkan setoran Kebun Cikembang ke EU-2026-01. Lot menolaknya, lalu pindahkan ke lot reguler.", href: lot, done: f.merahMoved },
    { title: "Buat dossier lot Eropa", note: "Satu klik menghasilkan GeoJSON format TRACES dan halaman siap cetak dengan QR.", href: lot, done: f.dossier },
    { title: "Buka halaman pembeli", note: "Yang dilihat pembeli setelah memindai QR di karung: asal kopi, tanpa nama petani.", href: "/l/contoh", done: null },
  ];
}

/** Index of the first tracked step not done yet, or -1 when every tracked step is done. */
export function nextStepIndex(steps: TourStep[]): number {
  return steps.findIndex((s) => s.done === false);
}
