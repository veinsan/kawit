import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon, MapIcon, PlusIcon } from "@/components/icons";
import { KawungDivider } from "@/components/kawung-ornament";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { formatKg } from "@/lib/format";
import { referenceUrls } from "@/lib/reference";
import { buttonClass } from "@/lib/ui";
import { blockedLots, exporterProfile, farmersWithoutConsent, kpis } from "./data";
import { DemoTour } from "./demo-tour";
import { MiniMap } from "./mini-map";
import { plotFeatures } from "./peta/data";
import { reviewQueue } from "./review/data";

const card = "flex flex-col gap-3 card p-5";
const STATUSES: PlotStatus[] = ["HIJAU", "KUNING", "MERAH", "BIRU"];

function percent(part: number, whole: number): string {
  return whole === 0 ? "–" : `${Math.round((part / whole) * 100).toLocaleString("id-ID")}%`;
}

async function Header() {
  const exporter = await exporterProfile();
  return (
    <header className="relative isolate flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl border border-accent-gold/30 bg-gradient-to-r from-accent-900 via-accent-800 to-accent-700 px-4 py-4 text-text-white shadow-[0_20px_50px_-24px_rgba(4,20,15,0.5)] sm:px-6 sm:py-5">
      {/* Subtle topographic contours & aksara watermark matching landing page */}
      <svg
        aria-hidden="true"
        viewBox="0 0 960 180"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 -z-10 size-full opacity-35"
      >
        <path d="M-20 140C180 85 380 120 600 75C760 42 870 60 980 20" stroke="#8FB5A0" strokeWidth="1" opacity="0.4" />
        <path d="M-20 170C200 120 400 150 620 105C780 72 890 90 980 55" stroke="#B8892B" strokeWidth="1" opacity="0.32" />
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-6 -bottom-4 -z-10 hidden font-[family-name:var(--font-aksara)] text-[96px] leading-none text-accent-gold/[0.08] select-none sm:block"
      >
        ᮊᮝᮤᮒ᮪
      </span>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-title-1-semibold text-text-white">Dasbor</h1>
          {exporter?.isDemo && (
            <span className="rounded-full border border-accent-gold/45 bg-white/10 px-2.5 py-0.5 text-caption-1-semibold text-accent-200 backdrop-blur-xs">
              Data contoh
            </span>
          )}
        </div>
        <p className="text-body-regular text-text-white/75">{exporter?.name}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link href="/eksportir/peta" className={buttonClass("secondary", "medium", "rounded-full px-4")}>
          <MapIcon size={16} /> Peta Risiko
        </Link>
        <Link href="/eksportir/kebun/baru" className={buttonClass("primary", "medium", "rounded-full px-4")}>
          <PlusIcon size={16} /> Tambah Kebun
        </Link>
      </div>
    </header>
  );
}

async function KpiCards() {
  const k = await kpis();
  const cards = [
    { href: "/eksportir/kebun", label: "Kebun terpetakan", value: k.plots.toLocaleString("id-ID"), note: `${k.farmers_consented.toLocaleString("id-ID")} petani berizin` },
    { href: "/eksportir/petani", label: "Petani terpetakan", value: percent(k.farmers_mapped, k.farmers_consented), note: `${k.farmers_mapped.toLocaleString("id-ID")} punya kebun di peta` },
    { href: "/eksportir/kebun?status=HIJAU", label: "Kebun terverifikasi", value: percent(k.plots_verified, k.plots), note: `${k.plots_verified.toLocaleString("id-ID")} boleh masuk lot Eropa` },
    { href: "/eksportir/lot", label: "Kg siap Eropa", value: formatKg(k.verified_eu_g), note: "Di lot Eropa yang semua setorannya lolos" },
    { href: "/eksportir/lot", label: "Lot Eropa siap", value: k.lots_ready.toLocaleString("id-ID"), note: k.lots_blocked ? `${k.lots_blocked} lot tertahan` : "Tidak ada lot tertahan" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="contents">
          <Link
            href={c.href}
            className="card kawung-pattern group flex flex-col gap-1.5 p-4 outline-none transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent-gold sm:p-5"
          >
            <dt className="flex items-center justify-between gap-2 text-body-2-regular text-text-secondary">
              <span>{c.label}</span>
              <span
                aria-hidden="true"
                className="shrink-0 opacity-0 transition-[opacity,transform] duration-150 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <ArrowRightIcon size={14} />
              </span>
            </dt>
            <dd className="text-title-1-semibold tabular-nums text-accent-700">{c.value}</dd>
            <dd className="text-body-2-regular text-text-secondary">{c.note}</dd>
          </Link>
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
        <Link href="/eksportir/peta" className="inline-flex items-center gap-1 text-body-2-semibold text-accent-700 underline">
          Buka peta risiko <ArrowRightIcon size={15} />
        </Link>
      </div>
      <div className="overflow-hidden rounded-2xl border border-separator-border">
        <MiniMap references={references} points={plots.points} />
      </div>
      <ul className="flex flex-wrap gap-2">
        {counts.map(([status, n]) => (
          <li key={status}>
            <Link
              href={`/eksportir/kebun?status=${status}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-1.5 py-0.5 text-body-2-regular outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-accent-gold"
            >
              <StatusBadge status={status} /> <span className="tabular-nums">{n.toLocaleString("id-ID")}</span>
            </Link>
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
            <li key={q.id} className="-mx-2 flex items-center justify-between gap-2 rounded-xl px-2 py-2 transition-colors duration-150 hover:bg-accent-50/55">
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
      <Suspense fallback={null}>
        <DemoTour />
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
      <KawungDivider className="pt-2" />
      <p className="text-body-2-regular text-text-secondary">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
    </section>
  );
}
