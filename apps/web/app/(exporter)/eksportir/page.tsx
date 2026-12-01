import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { formatKg } from "@/lib/format";
import { referenceUrls } from "@/lib/reference";
import { blockedLots, exporterProfile, farmersWithoutConsent, kpis } from "./data";
import { MiniMap } from "./mini-map";
import { plotFeatures } from "./peta/data";
import { reviewQueue } from "./review/data";

const card = "flex flex-col gap-sm rounded-md border border-border bg-surface p-md";
const STATUSES: PlotStatus[] = ["HIJAU", "KUNING", "MERAH", "BIRU"];

function percent(part: number, whole: number): string {
  return whole === 0 ? "–" : `${Math.round((part / whole) * 100).toLocaleString("id-ID")}%`;
}

async function Header() {
  const exporter = await exporterProfile();
  return (
    <div className="flex flex-col gap-xs">
      <h1 className="text-h1">Dasbor</h1>
      <p className="text-muted">
        {exporter?.name}
        {exporter?.isDemo && <span className="ml-sm rounded-full bg-primary-soft px-sm text-small font-semibold text-primary">Data contoh</span>}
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
    <dl className="grid grid-cols-2 gap-md md:grid-cols-3 xl:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className={card}>
          <dt className="text-small text-muted">{c.label}</dt>
          <dd className="text-metric tabular-nums">{c.value}</dd>
          <dd className="text-small text-muted">{c.note}</dd>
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
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h2 className="text-h2">Peta kebun</h2>
        <Link href="/eksportir/peta" className="text-small font-semibold text-primary underline">
          Buka peta risiko
        </Link>
      </div>
      <MiniMap references={references} points={plots.points} />
      <ul className="flex flex-wrap gap-sm">
        {counts.map(([status, n]) => (
          <li key={status} className="flex items-center gap-xs text-small">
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
      <h2 className="text-h2">Antrean tugas</h2>

      <h3 className="font-semibold">Kebun perlu review ({k.plots_to_review.toLocaleString("id-ID")})</h3>
      {open.length === 0 ? (
        <p className="text-small text-muted">Semua kebun sudah diputuskan.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border text-small">
          {open.map((q) => (
            <li key={q.id} className="flex items-center justify-between gap-sm py-xs">
              <Link href={`/eksportir/review/${q.id}`} className="font-semibold text-primary underline">
                {q.label}
              </Link>
              <span className="flex items-center gap-sm text-muted">
                {q.farmer} <StatusBadge status={q.status} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {k.plots_to_review > open.length && (
        <Link href="/eksportir/review" className="text-small font-semibold text-primary underline">
          Lihat semua antrean review
        </Link>
      )}

      <h3 className="mt-sm font-semibold">Petani tanpa izin data ({k.farmers_without_consent.toLocaleString("id-ID")})</h3>
      {farmers.length === 0 ? (
        <p className="text-small text-muted">Semua petani sudah memberi izin.</p>
      ) : (
        <ul className="flex flex-col text-small">
          {farmers.map((f) => (
            <li key={f.id} className="flex flex-col py-xs">
              <span className="font-semibold">{f.name}</span>
              <span className="text-muted">
                {f.revoked ? "Izin dicabut" : "Belum memberi izin"} · {f.group}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Link href="/eksportir/petani" className="text-small font-semibold text-primary underline">
        Kelola izin petani
      </Link>

      <h3 className="mt-sm font-semibold">Lot Eropa tertahan ({lots.length.toLocaleString("id-ID")})</h3>
      {lots.length === 0 ? (
        <p className="text-small text-muted">Tidak ada lot Eropa yang tertahan.</p>
      ) : (
        <ul className="flex flex-col text-small">
          {lots.map((l) => (
            <li key={l.lot_id} className="flex justify-between gap-sm py-xs">
              <Link href={`/eksportir/lot/${l.lot_id}`} className="font-semibold text-primary underline">
                {l.code}
              </Link>
              <span className="text-muted">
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
    <section className="flex flex-col gap-lg">
      <Suspense fallback={<h1 className="text-h1">Dasbor</h1>}>
        <Header />
      </Suspense>
      <Suspense fallback={<p className="text-muted">Menghitung KPI...</p>}>
        <KpiCards />
      </Suspense>
      <div className="grid grid-cols-12 gap-lg">
        <div className="col-span-12 xl:col-span-7">
          <Suspense fallback={<p className="text-muted">Memuat peta...</p>}>
            <Overview />
          </Suspense>
        </div>
        <div className="col-span-12 xl:col-span-5">
          <Suspense fallback={<p className="text-muted">Memuat antrean...</p>}>
            <TaskQueue />
          </Suspense>
        </div>
      </div>
      <p className="text-small text-muted">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
    </section>
  );
}
