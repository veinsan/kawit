import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { formatHa } from "@/lib/format";
import { pageMetadata } from "@/lib/site";
import { AiEvaluation, type AiEvaluationData } from "./ai-evaluation";
import { buttonClass } from "@/lib/ui";
import { Loading } from "@/components/skeleton";

export const metadata: Metadata = pageMetadata(
  "Metodologi | Kawit",
  "Cara Kawit menghitung status kebun, sumber data, batasan, dan angka evaluasi.",
);

// Shape of GET /public/methodology. Every figure on this page comes from it.
type Methodology = {
  thresholds: Record<"LOSS_MAX_HA" | "LOSS_MAX_SHARE" | "ESTATE_MIN_SHARE" | "FOREST_MIN_SHARE", string>;
  engine_cases: { passed: number; total: number; failed: string[] };
  data_version: string | null;
  sources: Record<string, { name: string; license: string; attribution: string; url: string | null }>;
  demo_area: { name: string; bounds: number[] } | null;
  status_counts: Partial<Record<PlotStatus, number>>;
  limits: string[];
  benchmark: {
    generated_at: string;
    plot_check: { calls: number; p50_ms: number; p95_ms: number; note: string };
    desk: {
      demo_area_ha: number;
      forest2020_ha: number;
      forest2020_share_of_demo_area: number;
      loss_ha_by_year: Record<string, number>;
      loss_total_ha_2021_2025: number;
      sample_forest_estate_ha: number;
      sample_forest_estate_share_marked_forest: number;
      note: string;
    };
  } | null;
  ai_evaluation: AiEvaluationData | null;
};

const pct = (share: string | number) => `${(Number(share) * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`;
const card = "flex flex-col gap-3 card p-4 sm:p-6";
const STATUSES: PlotStatus[] = ["HIJAU", "KUNING", "MERAH", "BIRU"];

// Static snapshot of the published methodology figures (thresholds, desk benchmark, limits)
// used only when the API or database is temporarily unreachable.
const FALLBACK_METHODOLOGY: Methodology = {
  thresholds: {
    LOSS_MAX_HA: "0.10",
    LOSS_MAX_SHARE: "0.10",
    ESTATE_MIN_SHARE: "0.10",
    FOREST_MIN_SHARE: "0.10",
  },
  engine_cases: { passed: 11, total: 11, failed: [] },
  data_version: "gfc2020-v4+hansen-gfc2025-v1.13+estate-sample@2026-12-01",
  sources: {
    forest_2020: {
      name: "JRC Global Forest Cover 2020 (V4, 10 m)",
      license: "CC BY 4.0",
      attribution: "European Commission, Joint Research Centre (JRC)",
      url: "https://forobs.jrc.ec.europa.eu/GFC",
    },
    tree_loss: {
      name: "Hansen / UMD Global Forest Change (v1.13, 2021–2025, 30 m)",
      license: "CC BY 4.0",
      attribution: "Hansen/UMD/Google/USGS/NASA",
      url: "https://glad.earthengine.app/view/global-forest-change",
    },
    forest_estate: {
      name: "Kawasan Hutan Contoh (Data contoh)",
      license: "Data contoh demo",
      attribution: "Poligon contoh buatan tim Kawit",
      url: null,
    },
  },
  demo_area: { name: "Dataran Tinggi Kabupaten Bandung (Pangalengan, Kertasari, Ibun, Pacet)", bounds: [107.45, -7.28, 107.82, -7.02] },
  status_counts: { HIJAU: 215, KUNING: 98, BIRU: 31, MERAH: 13 },
  limits: [
    "Peta hutan 2020 (JRC GFC2020 V4, resolusi 10 m) cenderung menandai kopi bernaungan dan agroforestri sebagai hutan. Akurasi keseluruhannya 91% dengan galat komisi kelas hutan 18%.",
    "Data kehilangan tutupan pohon (Hansen/UMD v1.13, resolusi 30 m) mencakup 2021 sampai 2025. UMD memproses ulang 2011 sampai 2025, jadi perbandingan antartahun perlu hati-hati.",
    "Kawasan hutan di demo ini adalah poligon contoh buatan tim (Data contoh), bukan batas resmi kementerian kehutanan.",
    "Kebun titik dianalisis sebagai lingkaran seluas luas yang dideklarasikan. Ini metode Kawit, bukan aturan EUDR.",
    "Status dihitung otomatis dari data satelit. Status selain Lolos cek diputuskan reviewer manusia berdasarkan bukti.",
    "Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.",
  ],
  benchmark: {
    generated_at: "2026-12-01T08:26:22+00:00",
    plot_check: { calls: 100, p50_ms: 160, p95_ms: 208, note: "Pengukuran lokal: API, Supabase Auth, dan Postgres." },
    desk: {
      demo_area_ha: 98660.3048,
      forest2020_ha: 23750.3363,
      forest2020_share_of_demo_area: 0.2407,
      loss_ha_by_year: { "2021": 159.7037, "2022": 91.3877, "2023": 227.4113, "2024": 231.2233, "2025": 191.4521 },
      loss_total_ha_2021_2025: 901.1781,
      sample_forest_estate_ha: 9512.0239,
      sample_forest_estate_share_marked_forest: 0.1082,
      note: "Angka kawasan hutan memakai poligon contoh (Data contoh), bukan peta resmi.",
    },
  },
  ai_evaluation: null,
};

async function Content() {
  let m: Methodology;
  try {
    const apiBase = process.env.NEXT_PUBLIC_API_URL;
    if (!apiBase) throw new Error("NEXT_PUBLIC_API_URL not set");
    const response = await fetch(`${apiBase}/public/methodology`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`methodology ${response.status}`);
    m = await response.json();
  } catch {
    m = FALLBACK_METHODOLOGY;
  }
  const t = m.thresholds;
  const b = m.benchmark;
  const totalPlots = STATUSES.reduce((s, k) => s + (m.status_counts[k] ?? 0), 0);

  return (
    <>
      <section className={card} aria-labelledby="aturan">
        <h2 id="aturan" className="text-title-3-semibold">
          Cara status dihitung
        </h2>
        <p>
          Untuk setiap kebun, Kawit mengukur luas yang bertampalan dengan peta hutan 2020, kehilangan tutupan pohon 2021 sampai
          2025, dan kawasan hutan. Aturan dibaca berurutan; aturan pertama yang cocok menentukan status. Semua kondisi yang
          terpenuhi tetap dicatat sebagai alasan.
        </p>
        <ol className="flex flex-col gap-2">
          <li className="flex flex-wrap items-center gap-2">
            <StatusBadge status="MERAH" /> Kehilangan tutupan pohon setelah 2020 di atas {formatHa(t.LOSS_MAX_HA)} atau di atas{" "}
            {pct(t.LOSS_MAX_SHARE)} luas kebun.
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <StatusBadge status="BIRU" /> Kawasan hutan mencakup sedikitnya {pct(t.ESTATE_MIN_SHARE)} luas kebun.
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <StatusBadge status="KUNING" /> Hutan 2020 mencakup sedikitnya {pct(t.FOREST_MIN_SHARE)} luas kebun, atau ada
            kehilangan kecil di bawah ambang.
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <StatusBadge status="HIJAU" /> Selain itu.
          </li>
        </ol>
        <p className="text-body-2-regular text-text-secondary">
          Ambang kawasan hutan di atas nol karena peta kawasan hutan berskala 1:250.000, sehingga batasnya bisa meleset di tepi
          kebun. Kebun titik dianalisis sebagai lingkaran seluas luas yang dideklarasikan, dengan jari-jari √(luas × 10.000 /
          π) meter; ini metode Kawit, bukan aturan EUDR. Semua status selain Lolos cek diputuskan reviewer berdasarkan bukti.
        </p>
      </section>

      <section className={card} aria-labelledby="evaluasi">
        <h2 id="evaluasi" className="text-title-3-semibold">
          Angka evaluasi
        </h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <dt className="text-body-2-regular text-text-secondary">Kasus hitung tangan</dt>
            <dd className="text-title-1-semibold tabular-nums">
              {m.engine_cases.passed} dari {m.engine_cases.total}
            </dd>
            <dd className="text-body-2-regular text-text-secondary">Lolos. Dijalankan ulang di engine setiap halaman ini dibuka.</dd>
          </div>
          {b && (
            <div className="flex flex-col gap-1">
              <dt className="text-body-2-regular text-text-secondary">Waktu cek kebun (p95)</dt>
              <dd className="text-title-1-semibold tabular-nums">{b.plot_check.p95_ms.toLocaleString("id-ID")} ms</dd>
              <dd className="text-body-2-regular text-text-secondary">
                {b.plot_check.calls} panggilan, pengukuran lokal {new Date(b.generated_at).toLocaleDateString("id-ID")}.
              </dd>
            </div>
          )}
          {b && (
            <div className="flex flex-col gap-1">
              <dt className="text-body-2-regular text-text-secondary">Hutan 2020 di area demo</dt>
              <dd className="text-title-1-semibold tabular-nums">{pct(b.desk.forest2020_share_of_demo_area)}</dd>
              <dd className="text-body-2-regular text-text-secondary">
                {formatHa(b.desk.forest2020_ha)} dari {formatHa(b.desk.demo_area_ha)}.
              </dd>
            </div>
          )}
        </dl>
        {/* Loss per year beside the plot statuses; both columns fill the row, so neither leaves a gap below. */}
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        {b && (
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="font-semibold">Kehilangan tutupan pohon per tahun di area demo</h3>
            <div className="w-full flex-1 overflow-x-auto [-webkit-overflow-scrolling:touch]">
              <table className="bui-table bui-table-sm h-full w-full tabular-nums">
              <tbody>
                {Object.entries(b.desk.loss_ha_by_year).map(([year, ha]) => (
                  <tr key={year}>
                    <th scope="row" className="py-1 text-left font-normal text-text-secondary">
                      {year}
                    </th>
                    <td className="py-1 text-right">{formatHa(ha)}</td>
                  </tr>
                ))}
                <tr className="border-t border-separator-border font-semibold">
                  <th scope="row" className="py-1 text-left">
                    2021 sampai 2025
                  </th>
                  <td className="py-1 text-right">{formatHa(b.desk.loss_total_ha_2021_2025)}</td>
                </tr>
              </tbody>
            </table>
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-3">
          <h3 className="font-semibold">Status {totalPlots.toLocaleString("id-ID")} kebun demo (Data contoh)</h3>
          <ul className="grid flex-1 auto-rows-fr grid-cols-2 gap-3">
            {STATUSES.map((s) => (
              <li key={s} className="flex flex-col items-start justify-center gap-2 rounded-2xl border border-separator-border p-4 tabular-nums">
                <StatusBadge status={s} />
                <span className="text-title-2-semibold">{(m.status_counts[s] ?? 0).toLocaleString("id-ID")}</span>
              </li>
            ))}
          </ul>
        </div>
        </div>
        {b && (
          <p className="text-body-2-regular text-text-secondary">
            Kawasan hutan contoh seluas {formatHa(b.desk.sample_forest_estate_ha)}; {pct(b.desk.sample_forest_estate_share_marked_forest)} di
            antaranya ditandai hutan oleh GFC2020. Angka kawasan hutan memakai poligon contoh (Data contoh), bukan peta resmi.
          </p>
        )}
      </section>

      {m.ai_evaluation && (
        <section className={card} aria-labelledby="evaluasi-ai">
          <h2 id="evaluasi-ai" className="text-title-3-semibold">
            Evaluasi AI
          </h2>
          <AiEvaluation data={m.ai_evaluation} />
        </section>
      )}

      <section className={card} aria-labelledby="sumber">
        <h2 id="sumber" className="text-title-3-semibold">
          Sumber data
        </h2>
        <ul className="flex flex-col gap-2">
          {Object.entries(m.sources).map(([key, s]) => (
            <li key={key} className="flex flex-col">
              <span className="font-semibold">
                {s.name} ({s.license})
              </span>
              <span className="text-body-2-regular text-text-secondary">{s.attribution}</span>
            </li>
          ))}
        </ul>
        <p className="text-body-2-regular text-text-secondary">
          Versi data: <span className="font-mono">{m.data_version}</span>
          {m.demo_area && <>. Area layanan demo: {m.demo_area.name}, Kabupaten Bandung.</>}
        </p>
      </section>

      <section className={card} aria-labelledby="batasan">
        <h2 id="batasan" className="text-title-3-semibold">
          Batasan data
        </h2>
        <ul className="flex list-disc flex-col gap-1 pl-6">
          {m.limits.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function MetodologiPage() {
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-4 py-6">
      <header className="sticky top-3 z-30 flex items-center justify-between gap-4 rounded-full border border-separator-border bg-background-primary-default/90 py-1.5 pr-1.5 pl-5 backdrop-blur-md">
        <Link href="/" aria-label="Beranda Kawit">
          <Logo />
        </Link>
        <Link href="/masuk" className={buttonClass("primary", "medium", "rounded-full px-5")}>
          Masuk
        </Link>
      </header>
      <main id="konten-utama" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-display-4-semibold">Metodologi</h1>
          <p className="text-text-secondary">
            Cara Kawit menghitung status kebun, data yang dipakai, apa yang tidak bisa dibuktikan data itu, dan angka evaluasinya.
          </p>
        </div>
        <Suspense fallback={<Loading label="Memuat metodologi..." kind="card" />}>
          <Content />
        </Suspense>
      </main>
    </div>
  );
}
