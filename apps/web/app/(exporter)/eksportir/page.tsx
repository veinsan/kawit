import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { formatKg } from "@/lib/format";
import { referenceUrls } from "@/lib/reference";
import { blockedLots, exporterProfile, farmersWithoutConsent, kpis } from "./data";
import { MiniMap } from "./mini-map";
import { plotFeatures } from "./peta/data";
import { reviewQueue } from "./review/data";

const card = "flex flex-col gap-2 card p-4";
const STATUSES: PlotStatus[] = ["HIJAU", "KUNING", "MERAH", "BIRU"];

function percent(part: number, whole: number): string {
  return whole === 0 ? "–" : `${Math.round((part / whole) * 100).toLocaleString("id-ID")}%`;
}

async function Header() {
  const exporter = await exporterProfile();
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-title-1-semibold">Dasbor</h1>
      <p className="text-text-secondary">
        {exporter?.name}
        {exporter?.isDemo && <span className="ml-2 rounded-full bg-accent-50 px-2 text-body-2-semibold text-accent-700">Data contoh</span>}
      </p>
    </div>
  );
}

async function KpiCards() {
  const k = await kpis();
  const cards = [
    { label: "Kebun terpetakan", value: k.plots.toLocaleString("id-ID"), note: `${k.farmers_consented.toLocaleString("id-ID")} petani berizin` },
    { label: "Petani terpetakan", value: percent(k.farmers_mapped, k.farmers_consented), note: `${k.farmers_mapped.toLocaleString("id-ID")} punya kebun di peta` },
    { label: "Kebun terverifikasi", value: percent(k.plots_verified, k.plots), note: `${k.plots_verified.toLocaleString("id-ID")} boleh masuk lot Eropa` },
    { label: "Kg siap Eropa", value: formatKg(k.verified_eu_g), note: "Di lot Eropa yang semua setorannya lolos" },
    { label: "Lot Eropa siap", value: k.lots_ready.toLocaleString("id-ID"), note: k.lots_blocked ? `${k.lots_blocked} lot tertahan` : "Tidak ada lot tertahan" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className={card}>
          <dt className="text-body-2-regular text-text-secondary">{c.label}</dt>
          <dd className="text-title-1-semibold tabular-nums">{c.value}</dd>
          <dd className="text-body-2-regular text-text-secondary">{c.note}</dd>
        </div>
      ))}
    </dl>
  );
}

async function Overview() {
  const [references, plots] = await Promise.all([referenceUrls(), plotFeatures()]);
  const counts = STATUSES.map((s) => [s, plots.points.features.filter((f) => f.properties.status === s).length] as const);
  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-title-3-semibold">Peta kebun</h2>
        <Link href="/eksportir/peta" className="text-body-2-semibold text-accent-700 underline">
          Buka peta risiko
        </Link>
      </div>
      <MiniMap references={references} points={plots.points} />
      <ul className="flex flex-wrap gap-2">
        {counts.map(([status, n]) => (
          <li key={status} className="flex items-center gap-1 text-body-2-regular">
            <StatusBadge status={status} /> <span className="tabular-nums">{n.toLocaleString("id-ID")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function TaskQueue() {
  const [k, queue, farmers, lots] = await Promise.all([kpis(), reviewQueue(), farmersWithoutConsent(5), blockedLots()]);
  const open = queue.filter((q) => q.decision === null).slice(0, 5);
  return (
    <section className={card}>
      <h2 className="text-title-3-semibold">Antrean tugas</h2>

      <h3 className="font-semibold">Kebun perlu review ({k.plots_to_review.toLocaleString("id-ID")})</h3>
      {open.length === 0 ? (
        <p className="text-body-2-regular text-text-secondary">Semua kebun sudah diputuskan.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-separator-border text-body-2-regular">
          {open.map((q) => (
            <li key={q.id} className="flex items-center justify-between gap-2 py-1">
              <Link href={`/eksportir/review/${q.id}`} className="font-semibold text-accent-700 underline">
                {q.label}
              </Link>
              <span className="flex items-center gap-2 text-text-secondary">
                {q.farmer} <StatusBadge status={q.status} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {k.plots_to_review > open.length && (
        <Link href="/eksportir/review" className="text-body-2-semibold text-accent-700 underline">
          Lihat semua antrean review
        </Link>
      )}

      <h3 className="mt-2 font-semibold">Petani tanpa izin data ({k.farmers_without_consent.toLocaleString("id-ID")})</h3>
      {farmers.length === 0 ? (
        <p className="text-body-2-regular text-text-secondary">Semua petani sudah memberi izin.</p>
      ) : (
        <ul className="flex flex-col text-body-2-regular">
          {farmers.map((f) => (
            <li key={f.id} className="flex flex-col py-1">
              <span className="font-semibold">{f.name}</span>
              <span className="text-text-secondary">
                {f.revoked ? "Izin dicabut" : "Belum memberi izin"} · {f.group}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Link href="/eksportir/petani" className="text-body-2-semibold text-accent-700 underline">
        Kelola izin petani
      </Link>

      <h3 className="mt-2 font-semibold">Lot Eropa tertahan ({lots.length.toLocaleString("id-ID")})</h3>
      {lots.length === 0 ? (
        <p className="text-body-2-regular text-text-secondary">Tidak ada lot Eropa yang tertahan.</p>
      ) : (
        <ul className="flex flex-col text-body-2-regular">
          {lots.map((l) => (
            <li key={l.lot_id} className="flex justify-between gap-2 py-1">
              <Link href={`/eksportir/lot/${l.lot_id}`} className="font-semibold text-accent-700 underline">
                {l.code}
              </Link>
              <span className="text-text-secondary">
                {l.ineligible} dari {l.deliveries} setoran tidak lagi memenuhi syarat
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function DasborPage() {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<h1 className="text-title-1-semibold">Dasbor</h1>}>
        <Header />
      </Suspense>
      <Suspense fallback={<p className="text-text-secondary">Menghitung KPI...</p>}>
        <KpiCards />
      </Suspense>
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-7">
          <Suspense fallback={<p className="text-text-secondary">Memuat peta...</p>}>
            <Overview />
          </Suspense>
        </div>
        <div className="col-span-12 xl:col-span-5">
          <Suspense fallback={<p className="text-text-secondary">Memuat antrean...</p>}>
            <TaskQueue />
          </Suspense>
        </div>
      </div>
      <p className="text-body-2-regular text-text-secondary">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
    </section>
  );
}
