import Link from "next/link";
import { Suspense } from "react";
import { LiveRefresh } from "@/components/live-refresh";
import { STATUS_STYLES, StatusIcon, STATUS_LABEL } from "@/components/status-badge";
import { farmerSentence } from "@/lib/farmer";
import { farmerPlots, farmerProfile } from "../data";
import { buttonClass } from "@/lib/ui";

async function Plots() {
  const [profile, plots] = await Promise.all([farmerProfile(), farmerPlots()]);
  return (
    <>
      <header className="flex flex-col gap-1.5 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-display-4-semibold">Kebunku</h1>
          {profile?.isDemo && (
            <span className="text-body-2-regular text-text-tertiary">
              Data contoh
            </span>
          )}
        </div>
        <p className="text-text-secondary">Halo, {profile?.name}</p>
      </header>
      {plots.length === 0 && <p>Belum ada kebun. Minta eksportir mencatat kebun Bapak dan Ibu.</p>}
      {plots.map((plot) => {
        const style = plot.status ? STATUS_STYLES[plot.status] : null;
        return (
          <article key={plot.id} className="card flex flex-col gap-4 p-6">
            <div className="flex items-center gap-4">
              {plot.status && style && (
                <span className={`flex size-16 shrink-0 items-center justify-center rounded-full border ${style.border} ${style.soft} ${style.text}`}>
                  <StatusIcon status={plot.status} size={32} />
                </span>
              )}
              <div className="flex flex-col">
                <h2 className="text-title-1-bold">{plot.label}</h2>
                <p className={`font-bold ${style?.text ?? "text-text-secondary"}`}>
                  {plot.status ? STATUS_LABEL[plot.status] : "Belum dicek"}
                  {plot.verified && plot.status !== "HIJAU" && ", sudah lolos"}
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
