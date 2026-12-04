import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon, MapIcon, PlusIcon } from "@/components/icons";
import { STATUS_STYLES, StatusBadge, type PlotStatus, STATUS_LABEL } from "@/components/status-badge";
import { formatKg } from "@/lib/format";
import { referenceUrls } from "@/lib/reference";
import { buttonClass } from "@/lib/ui";
import { cx } from "@/utils/cx";
import { PlotThumb } from "@/components/plot-thumb";
import { blockedLots, cachedPlotFeatures, exporterProfile, farmersWithoutConsent, kpis, plotPositions, readyEuLots } from "./data";
import { DemoTour } from "./demo-tour";
import { MiniMap } from "./mini-map";
import { reviewQueue } from "./review/data";
import { Loading } from "@/components/skeleton";

const STATUSES: PlotStatus[] = ["HIJAU", "KUNING", "MERAH", "BIRU"];
// Solid fills for the share bar; the badge keeps the text tones.
const STATUS_FILL: Record<PlotStatus, string> = {
  HIJAU: "bg-status-hijau",
  KUNING: "bg-status-kuning",
  MERAH: "bg-status-merah",
  BIRU: "bg-status-biru",
};
const link = "text-body-2-semibold text-accent-700 underline-offset-4 hover:underline focus-visible:underline outline-none";
const statCard = "card flex flex-col gap-1 p-5 outline-none transition-colors duration-150 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-accent-500";

function percent(part: number, whole: number): string {
  return whole === 0 ? "–" : `${Math.round((part / whole) * 100).toLocaleString("id-ID")}%`;
}

async function Header() {
  const exporter = await exporterProfile();
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1-semibold">Dasbor</h1>
        <p className="text-body-regular text-text-secondary">
          {exporter?.name}
          {exporter?.isDemo && <span className="text-text-tertiary"> (Data contoh)</span>}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/eksportir/peta" className={buttonClass("secondary")}>
          <MapIcon size={16} /> Peta Risiko
        </Link>
        <Link href="/eksportir/kebun/baru" className={buttonClass("primary")}>
          <PlusIcon size={16} /> Tambah Kebun
        </Link>
      </div>
    </header>
  );
}

async function Figures() {
  const [k, lots] = await Promise.all([kpis(), readyEuLots()]);
  const stats = [
    { href: "/eksportir/kebun", label: "Kebun terpetakan", value: k.plots.toLocaleString("id-ID"), note: `${k.farmers_consented.toLocaleString("id-ID")} petani berizin` },
    { href: "/eksportir/kebun?status=HIJAU", label: "Kebun terverifikasi", value: percent(k.plots_verified, k.plots), note: `${k.plots_verified.toLocaleString("id-ID")} boleh masuk lot Eropa` },
    { href: "/eksportir/petani", label: "Petani terpetakan", value: percent(k.farmers_mapped, k.farmers_consented), note: `${k.farmers_mapped.toLocaleString("id-ID")} punya kebun di peta` },
  ];
  return (
    <div className="grid grid-cols-12 gap-4">
      <Link href="/eksportir/lot" className={cx(statCard, "col-span-12 justify-between gap-4 lg:col-span-5")}>
        <span className="flex flex-col gap-1">
          <span className="text-body-2-regular text-text-secondary">Kg siap Eropa</span>
          <span className="text-display-4-semibold tabular-nums text-accent-700">{formatKg(k.verified_eu_g)}</span>
          <span className="text-body-2-regular text-text-secondary">Di lot Eropa yang semua setorannya lolos</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-separator-border pt-3 text-body-2-regular text-text-secondary">
          <span>
            Lot Eropa siap <span className="tabular-nums text-text-primary">{k.lots_ready.toLocaleString("id-ID")}</span>
          </span>
          {lots.map((l) => (
            // The lot code as it is stencilled on the sacks.
            <span key={l.lot_id} className="rounded-md border border-separator-border px-1.5 py-0.5 font-mono text-caption-1-regular text-text-primary">
              {l.code}
            </span>
          ))}
          <span className="ml-auto">{k.lots_blocked ? `${k.lots_blocked} lot tertahan` : "Tidak ada lot tertahan"}</span>
        </span>
      </Link>
      <dl className="col-span-12 grid gap-4 sm:grid-cols-3 lg:col-span-7">
        {stats.map((s) => (
          <div key={s.label} className="contents">
            <Link href={s.href} className={statCard}>
              <dt className="text-body-2-regular text-text-secondary">{s.label}</dt>
              <dd className="text-title-1-semibold tabular-nums">{s.value}</dd>
              <dd className="text-body-2-regular text-text-secondary">{s.note}</dd>
            </Link>
          </div>
        ))}
      </dl>
    </div>
  );
}

async function Overview() {
  const [references, plots] = await Promise.all([referenceUrls(), cachedPlotFeatures()]);
  const counts = STATUSES.map((s) => ({ status: s, n: plots.points.features.filter((f) => f.properties.status === s).length }));
  const total = counts.reduce((sum, c) => sum + c.n, 0);
  return (
    <section aria-labelledby="peta-kebun" className="card flex flex-1 flex-col overflow-hidden p-0">
      <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-4">
        <h2 id="peta-kebun" className="text-title-3-semibold">
          Peta kebun
        </h2>
        <Link href="/eksportir/peta" className={cx(link, "inline-flex items-center gap-1")}>
          Buka peta risiko <ArrowRightIcon size={15} />
        </Link>
      </div>
      <MiniMap references={references} points={plots.points} />
      <div className="flex flex-col gap-3 px-5 pt-4 pb-5">
        {/* One bar for the share of plots by status; the map above shows where they are. */}
        <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={counts.map((c) => `${STATUS_LABEL[c.status]} ${c.n}`).join(", ")}>
          {counts.map((c) => (
            <span key={c.status} className={STATUS_FILL[c.status]} style={{ width: `${total ? (c.n / total) * 100 : 0}%` }} />
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {counts.map((c) => (
            <li key={c.status}>
              <Link
                href={`/eksportir/kebun?status=${c.status}`}
                className="inline-flex items-center gap-2 rounded-lg py-1 text-body-2-regular outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
              >
                <StatusBadge status={c.status} />
                <span className={cx("tabular-nums", STATUS_STYLES[c.status].text)}>{c.n.toLocaleString("id-ID")}</span>
                <span className="tabular-nums text-text-tertiary">{percent(c.n, total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function QueueCard({ id, title, count, children }: { id: string; title: string; count: number; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="card flex flex-col gap-3 p-5">
      <h2 id={id} className="flex items-baseline justify-between gap-2 text-title-3-semibold">
        {title}
        <span className="font-mono text-body-2-regular tabular-nums text-text-secondary">{count.toLocaleString("id-ID")}</span>
      </h2>
      {children}
    </section>
  );
}

async function TaskQueue() {
  const [k, queue, farmers, lots, references, positions] = await Promise.all([
    kpis(),
    reviewQueue(),
    farmersWithoutConsent(3),
    blockedLots(),
    referenceUrls(),
    plotPositions(),
  ]);
  const imagery = references ? { url: references.imagery2024, bounds: references.bounds } : null;
  const open = queue.filter((q) => q.decision === null).slice(0, 5);
  return (
    <div className="flex flex-1 flex-col gap-4 xl:[&>section:last-child]:flex-1">
      <h2 className="sr-only">Antrean tugas</h2>
      <QueueCard id="perlu-review" title="Kebun perlu review" count={k.plots_to_review}>
        {open.length === 0 ? (
          <p className="text-body-2-regular text-text-secondary">Semua kebun sudah diputuskan.</p>
        ) : (
          <ul className="flex flex-col">
            {open.map((q) => (
              <li key={q.id}>
                <Link
                  href={`/eksportir/review/${q.id}`}
                  className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2 outline-none transition-colors duration-150 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-accent-500"
                >
                  <PlotThumb imagery={imagery} position={positions.get(q.id)} status={q.status} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-body-medium">{q.label}</span>
                    <span className="truncate text-body-2-regular text-text-secondary">{q.farmer}</span>
                  </span>
                  <StatusBadge status={q.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {k.plots_to_review > open.length && (
          <Link href="/eksportir/review" className={link}>
            Lihat semua
          </Link>
        )}
      </QueueCard>

      <QueueCard id="tanpa-izin" title="Petani tanpa izin data" count={k.farmers_without_consent}>
        {farmers.length === 0 ? (
          <p className="text-body-2-regular text-text-secondary">Semua petani sudah memberi izin.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {farmers.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-body-medium">{f.name}</span>
                  <span className="truncate text-body-2-regular text-text-secondary">{f.group}</span>
                </span>
                {/* The kind of missing consent as a tag, not a sentence that repeats the card title. */}
                <span
                  className={cx(
                    "shrink-0 rounded-md px-2 py-1 text-caption-1-semibold",
                    f.revoked ? "bg-neutral-800 text-text-white" : "border border-neutral-300 text-text-secondary",
                  )}
                >
                  {f.revoked ? "Izin dicabut" : "Belum izin"}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href="/eksportir/petani" className={link}>
          Kelola izin petani
        </Link>
      </QueueCard>

      <QueueCard id="lot-tertahan" title="Lot Eropa tertahan" count={lots.length}>
        {lots.length === 0 ? (
          <p className="text-body-2-regular text-text-secondary">Tidak ada.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {lots.map((l) => (
              <li key={l.lot_id} className="flex items-baseline justify-between gap-2 text-body-2-regular">
                <Link href={`/eksportir/lot/${l.lot_id}`} className={cx(link, "font-mono")}>
                  {l.code}
                </Link>
                <span className="text-text-secondary">
                  {l.ineligible} dari {l.deliveries} setoran tidak memenuhi syarat
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueueCard>
    </div>
  );
}

export default function DasborPage() {
  return (
    <section className="mx-auto flex w-full max-w-[1440px] flex-col gap-6">
      <Suspense fallback={<h1 className="text-title-1-semibold">Dasbor</h1>}>
        <Header />
      </Suspense>
      <Suspense fallback={null}>
        <DemoTour />
      </Suspense>
      <Suspense fallback={<Loading label="Menghitung KPI..." kind="stats" />}>
        <Figures />
      </Suspense>
      <div className="grid grid-cols-12 gap-6">
        {/* Both columns end on one line: the shorter one stretches (the map grows, or the last queue card does). */}
        <div className="col-span-12 flex flex-col xl:col-span-8">
          <Suspense fallback={<Loading label="Memuat peta..." kind="map" />}>
            <Overview />
          </Suspense>
        </div>
        <div className="col-span-12 flex flex-col xl:col-span-4">
          <Suspense fallback={<Loading label="Memuat antrean..." kind="list" />}>
            <TaskQueue />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
