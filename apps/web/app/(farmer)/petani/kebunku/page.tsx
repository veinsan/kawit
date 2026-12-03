import Link from "next/link";
import { Suspense } from "react";
import { LiveRefresh } from "@/components/live-refresh";
import { STATUS_STYLES, StatusIcon } from "@/components/status-badge";
import { farmerSentence } from "@/lib/farmer";
import { farmerPlots, farmerProfile } from "../data";
import { buttonClass } from "@/lib/ui";

async function Plots() {
  const [profile, plots] = await Promise.all([farmerProfile(), farmerPlots()]);
  return (
    <>
      <header className="relative isolate flex flex-col gap-1.5 overflow-hidden rounded-3xl border border-accent-gold/30 bg-gradient-to-br from-accent-900 via-accent-800 to-accent-700 p-6 text-text-white shadow-[0_20px_50px_-24px_rgba(4,20,15,0.5)]">
        <svg
          aria-hidden="true"
          viewBox="0 0 440 160"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 -z-10 size-full opacity-35"
        >
          <path d="M-20 120C90 75 210 105 460 45" stroke="#8FB5A0" strokeWidth="1" opacity="0.4" />
          <path d="M-20 150C110 105 230 135 460 80" stroke="#B8892B" strokeWidth="1" opacity="0.34" />
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 -bottom-4 -z-10 font-[family-name:var(--font-aksara)] text-[84px] leading-none text-accent-gold/[0.09] select-none"
        >
          ᮊᮝᮤᮒ᮪
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-title-1-bold text-text-white">Kebunku</h1>
          {profile?.isDemo && (
            <span className="rounded-full border border-accent-gold/45 bg-white/10 px-2.5 py-0.5 text-caption-1-semibold text-accent-200">
              Data contoh
            </span>
          )}
        </div>
        <p className="text-text-white/80">Halo, {profile?.name}</p>
      </header>
      {plots.length === 0 && <p>Belum ada kebun. Minta eksportir mencatat kebun Bapak dan Ibu.</p>}
      {plots.map((plot) => {
        const style = plot.status ? STATUS_STYLES[plot.status] : null;
        return (
          <article key={plot.id} className="card kawung-pattern flex flex-col gap-4 p-6">
            <div className="flex items-center gap-4">
              {plot.status && style && (
                <span className={`flex size-16 shrink-0 items-center justify-center rounded-full border ${style.border} ${style.soft} ${style.text}`}>
                  <StatusIcon status={plot.status} size={32} />
                </span>
              )}
              <div className="flex flex-col">
                <h2 className="text-title-1-bold">{plot.label}</h2>
                <p className={`font-bold ${style?.text ?? "text-text-secondary"}`}>
                  {plot.status ?? "Belum dicek"}
                  {plot.verified && plot.status !== "HIJAU" && " · Lolos"}
                </p>
              </div>
            </div>
            <p>{farmerSentence(plot.status, plot.verified)}</p>
            {plot.openRequests > 0 && (
              <Link
                href="/petani/pesan"
                className="rounded-2xl border border-status-kuning/30 bg-status-kuning-soft px-4 py-3 font-semibold text-status-kuning transition-colors duration-150 hover:border-status-kuning/60"
              >
                Ada {plot.openRequests} permintaan bukti. Lihat di Pesan.
              </Link>
            )}
            <Link
              href={`/petani/kebunku/${plot.id}`}
              className={buttonClass("primary", "medium", "text-title-3-semibold h-14 rounded-2xl")}
            >
              Saya sedang di kebun
            </Link>
          </article>
        );
      })}
    </>
  );
}

export default function KebunkuPage() {
  return (
    <section className="flex flex-col gap-6">
      <LiveRefresh channel="farmer-requests" sources={[{ table: "evidence_requests" }]} notice="Ada pesan baru dari eksportir." />
      <Suspense fallback={<h1 className="text-title-1-bold">Kebunku</h1>}>
        <Plots />
      </Suspense>
    </section>
  );
}
