import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { formatHa } from "@/lib/format";
import { pageMetadata } from "@/lib/site";
import { AiEvaluation, type AiEvaluationData } from "./ai-evaluation";

export const metadata: Metadata = pageMetadata(
  "Metodologi · Kawit",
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
const card = "flex flex-col gap-sm rounded-lg border border-border bg-surface p-md";
const STATUSES: PlotStatus[] = ["HIJAU", "KUNING", "MERAH", "BIRU"];

async function Content() {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/methodology`, { cache: "no-store" });
  if (!response.ok) throw new Error(`methodology ${response.status}`);
  const m: Methodology = await response.json();
  const t = m.thresholds;
  const b = m.benchmark;
  const totalPlots = STATUSES.reduce((s, k) => s + (m.status_counts[k] ?? 0), 0);

  return (
    <>
      <section className={card} aria-labelledby="aturan">
        <h2 id="aturan" className="text-h2">
          Cara status dihitung
        </h2>
        <p>
          Untuk setiap kebun, Kawit mengukur luas yang bertampalan dengan peta hutan 2020, kehilangan tutupan pohon 2021 sampai
          2025, dan kawasan hutan. Aturan dibaca berurutan; aturan pertama yang cocok menentukan status. Semua kondisi yang
          terpenuhi tetap dicatat sebagai alasan.
        </p>
        <ol className="flex flex-col gap-sm">
          <li className="flex flex-wrap items-center gap-sm">
            <StatusBadge status="MERAH" /> Kehilangan tutupan pohon setelah 2020 di atas {formatHa(t.LOSS_MAX_HA)} atau di atas{" "}
            {pct(t.LOSS_MAX_SHARE)} luas kebun.
          </li>
          <li className="flex flex-wrap items-center gap-sm">
            <StatusBadge status="BIRU" /> Kawasan hutan mencakup sedikitnya {pct(t.ESTATE_MIN_SHARE)} luas kebun.
          </li>
          <li className="flex flex-wrap items-center gap-sm">
            <StatusBadge status="KUNING" /> Hutan 2020 mencakup sedikitnya {pct(t.FOREST_MIN_SHARE)} luas kebun, atau ada
            kehilangan kecil di bawah ambang.
          </li>
          <li className="flex flex-wrap items-center gap-sm">
            <StatusBadge status="HIJAU" /> Selain itu.
          </li>
        </ol>
        <p className="text-small text-muted">
          Ambang kawasan hutan di atas nol karena peta kawasan hutan berskala 1:250.000, sehingga batasnya bisa meleset di tepi
          kebun. Kebun titik dianalisis sebagai lingkaran seluas luas yang dideklarasikan, dengan jari-jari √(luas × 10.000 /
          π) meter; ini metode Kawit, bukan aturan EUDR. Semua status selain HIJAU diputuskan reviewer manusia berdasarkan bukti.
        </p>
      </section>

      <section className={card} aria-labelledby="evaluasi">
        <h2 id="evaluasi" className="text-h2">
          Angka evaluasi
        </h2>
        <dl className="grid gap-md sm:grid-cols-3">
          <div className="flex flex-col gap-xs">
            <dt className="text-small text-muted">Kasus hitung tangan</dt>
            <dd className="text-metric tabular-nums">
              {m.engine_cases.passed} dari {m.engine_cases.total}
            </dd>
            <dd className="text-small text-muted">Lolos. Dijalankan ulang di engine setiap halaman ini dibuka.</dd>
          </div>
          {b && (
            <div className="flex flex-col gap-xs">
              <dt className="text-small text-muted">Waktu cek kebun (p95)</dt>
              <dd className="text-metric tabular-nums">{b.plot_check.p95_ms.toLocaleString("id-ID")} ms</dd>
              <dd className="text-small text-muted">
                {b.plot_check.calls} panggilan, pengukuran lokal {new Date(b.generated_at).toLocaleDateString("id-ID")}.
              </dd>
            </div>
          )}
          {b && (
            <div className="flex flex-col gap-xs">
              <dt className="text-small text-muted">Hutan 2020 di area demo</dt>
              <dd className="text-metric tabular-nums">{pct(b.desk.forest2020_share_of_demo_area)}</dd>
              <dd className="text-small text-muted">
                {formatHa(b.desk.forest2020_ha)} dari {formatHa(b.desk.demo_area_ha)}.
              </dd>
            </div>
          )}
        </dl>
        {b && (
          <>
            <h3 className="font-semibold">Kehilangan tutupan pohon per tahun di area demo</h3>
            <table className="w-full max-w-[420px] text-small tabular-nums">
              <tbody>
                {Object.entries(b.desk.loss_ha_by_year).map(([year, ha]) => (
                  <tr key={year} className="border-t border-border">
                    <th scope="row" className="py-xs text-left font-normal text-muted">
                      {year}
                    </th>
                    <td className="py-xs text-right">{formatHa(ha)}</td>
                  </tr>
                ))}
                <tr className="border-t border-border font-semibold">
                  <th scope="row" className="py-xs text-left">
                    2021 sampai 2025
                  </th>
                  <td className="py-xs text-right">{formatHa(b.desk.loss_total_ha_2021_2025)}</td>
                </tr>
              </tbody>
            </table>
            <p className="text-small text-muted">
              Kawasan hutan contoh seluas {formatHa(b.desk.sample_forest_estate_ha)}; {pct(b.desk.sample_forest_estate_share_marked_forest)} di
              antaranya ditandai hutan oleh GFC2020. Angka kawasan hutan memakai poligon contoh (Data contoh), bukan peta resmi.
            </p>
          </>
        )}
        <h3 className="font-semibold">Status {totalPlots.toLocaleString("id-ID")} kebun demo (Data contoh)</h3>
        <ul className="flex flex-wrap gap-md">
          {STATUSES.map((s) => (
            <li key={s} className="flex items-center gap-xs tabular-nums">
              <StatusBadge status={s} /> {(m.status_counts[s] ?? 0).toLocaleString("id-ID")}
            </li>
          ))}
        </ul>
      </section>

      {m.ai_evaluation && (
        <section className={card} aria-labelledby="evaluasi-ai">
          <h2 id="evaluasi-ai" className="text-h2">
            Evaluasi AI
          </h2>
          <AiEvaluation data={m.ai_evaluation} />
        </section>
      )}

      <section className={card} aria-labelledby="sumber">
        <h2 id="sumber" className="text-h2">
          Sumber data
        </h2>
        <ul className="flex flex-col gap-sm">
          {Object.entries(m.sources).map(([key, s]) => (
            <li key={key} className="flex flex-col">
              <span className="font-semibold">
                {s.name} · {s.license}
              </span>
              <span className="text-small text-muted">{s.attribution}</span>
            </li>
          ))}
        </ul>
        <p className="text-small text-muted">
          Versi data: <span className="font-mono">{m.data_version}</span>
          {m.demo_area && <>. Area layanan demo: {m.demo_area.name}, Kabupaten Bandung.</>}
        </p>
      </section>

      <section className={card} aria-labelledby="batasan">
        <h2 id="batasan" className="text-h2">
          Batasan data
        </h2>
        <ul className="flex list-disc flex-col gap-xs pl-lg">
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
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-lg px-md py-lg">
      <header className="flex items-center justify-between gap-md">
        <Link href="/" aria-label="Beranda Kawit">
          <Logo />
        </Link>
        <Link href="/masuk" className="rounded-md bg-primary px-md py-sm font-semibold text-on-primary hover:bg-primary-hover">
          Coba demo
        </Link>
      </header>
      <main className="flex flex-col gap-lg">
        <div className="flex flex-col gap-xs">
          <h1 className="text-display">Metodologi</h1>
          <p className="text-muted">
            Cara Kawit menghitung status kebun, data yang dipakai, apa yang tidak bisa dibuktikan data itu, dan angka evaluasinya.
          </p>
        </div>
        <Suspense fallback={<p className="text-muted">Memuat metodologi...</p>}>
          <Content />
        </Suspense>
      </main>
    </div>
  );
}
