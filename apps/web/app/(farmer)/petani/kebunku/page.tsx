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
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1-bold">Kebunku</h1>
        <p className="text-text-secondary">
          Halo, {profile?.name}
          {profile?.isDemo && <span className="ml-2 rounded-full bg-accent-50 px-2 text-body-2-semibold text-accent-700">Data contoh</span>}
        </p>
      </div>
      {plots.length === 0 && <p>Belum ada kebun. Minta eksportir mencatat kebun Bapak dan Ibu.</p>}
      {plots.map((plot) => {
        const style = plot.status ? STATUS_STYLES[plot.status] : null;
        return (
          <article key={plot.id} className="flex flex-col gap-4 card p-6">
            <div className="flex items-center gap-4">
              {plot.status && style && (
                <span className={`flex size-[64px] shrink-0 items-center justify-center rounded-full ${style.soft} ${style.text}`}>
                  <StatusIcon status={plot.status} size={48} />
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
              <Link href="/petani/pesan" className="rounded-3xl bg-status-kuning-soft px-4 py-2 font-semibold text-status-kuning">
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
