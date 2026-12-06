"use client";

import { useState } from "react";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { cx } from "@/utils/cx";

// Plain meanings for the words a judge meets on every screen.
const TERMS: { term: string; text: string; status?: true }[] = [
  { term: "EUDR", text: "Aturan Uni Eropa tentang produk bebas deforestasi (Regulation (EU) 2023/1115). Kopi hanya boleh dijual di sana kalau kebunnya tidak membuka hutan setelah 31 Desember 2020." },
  { term: "Kopi naungan", text: "Kopi yang ditanam di bawah pohon pelindung, atau agroforestri. Dari satelit tampak seperti hutan, padahal Komisi Eropa menganggapnya lahan pertanian." },
  { term: "Kawasan hutan dan LMDH", text: "Lahan hutan negara, di Jawa banyak dikelola Perhutani. Petani boleh berkebun di sana lewat kerja sama Lembaga Masyarakat Desa Hutan (LMDH) atau izin perhutanan sosial." },
  { term: "Lot", text: "Kumpulan setoran kopi yang dikirim bersama, misalnya satu kontainer. Lot Eropa hanya menerima setoran dari kebun yang sudah lolos." },
  { term: "Dossier dan TRACES", text: "Dossier adalah kumpulan bukti untuk satu lot yang diserahkan ke importir. TRACES adalah sistem Komisi Eropa tempat importir melapor, dan Kawit menyiapkan file kebunnya dalam format sistem itu." },
  { term: "Status kebun", text: "Hasil cek satelit, selalu dengan warna, nama, dan ikon. Selain Lolos cek, setiap status diperiksa reviewer sebelum setorannya boleh masuk lot Eropa.", status: true },
];

const STATUS_MEANING: { status: PlotStatus; text: string }[] = [
  { status: "HIJAU", text: "Tidak ada tanda hutan di kebun." },
  { status: "KUNING", text: "Peta membaca pohon, sering karena kopi naungan." },
  { status: "MERAH", text: "Tutupan pohon hilang setelah 2020." },
  { status: "BIRU", text: "Kebun berada di kawasan hutan negara." },
];

/** The glossary as one running list of terms; the chosen term's meaning sits in the card beside it. */
export function Istilah() {
  const [active, setActive] = useState(0);
  const t = TERMS[active];

  return (
    <section id="istilah" aria-labelledby="istilah-title" className="scroll-mt-8 py-20 sm:py-28">
      <div className="grid gap-10 lg:grid-cols-[6fr_5fr] lg:items-center lg:gap-16">
        <div className="flex flex-col gap-5">
          <h2 id="istilah-title" className="text-body-regular text-text-secondary">
            Istilah yang sering muncul di Kawit
          </h2>
          <ul className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {TERMS.map((term, i) => (
              <li key={term.term} className="flex items-baseline gap-3">
                <button
                  type="button"
                  aria-pressed={active === i}
                  aria-controls="istilah-arti"
                  onClick={() => setActive(i)}
                  onMouseEnter={() => setActive(i)}
                  className={cx(
                    "rounded-lg text-left text-title-1-regular outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:text-display-4-regular",
                    active === i ? "text-text-primary" : "text-text-tertiary hover:text-text-secondary",
                  )}
                >
                  {term.term}
                </button>
                {i < TERMS.length - 1 && (
                  <span aria-hidden="true" className="text-title-1-regular text-neutral-300 sm:text-display-4-regular">
                    /
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div
          id="istilah-arti"
          aria-live="polite"
          className="flex min-h-[300px] flex-col justify-end gap-4 rounded-[18px] bg-gradient-to-b from-accent-600 to-accent-900 p-7 text-text-white shadow-[0_28px_60px_-30px_rgba(4,20,15,0.6)] sm:p-9"
        >
          <p className="text-title-2-semibold text-text-white">{t.term}</p>
          <p className="max-w-[52ch] text-body-regular text-text-white/85">{t.text}</p>
          {t.status && (
            <ul className="mt-1 grid gap-3 rounded-2xl bg-background-primary-default p-4 sm:grid-cols-2">
              {STATUS_MEANING.map((m) => (
                <li key={m.status} className="flex flex-col items-start gap-1.5">
                  <StatusBadge status={m.status} />
                  <span className="text-body-2-regular text-text-secondary">{m.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
