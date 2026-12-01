import Link from "next/link";
import { Suspense } from "react";
import { LiveRefresh } from "@/components/live-refresh";
import { STATUS_STYLES, StatusIcon } from "@/components/status-badge";
import { farmerSentence } from "@/lib/farmer";
import { farmerPlots, farmerProfile } from "../data";

async function Plots() {
  const [profile, plots] = await Promise.all([farmerProfile(), farmerPlots()]);
  return (
    <>
      <div className="flex flex-col gap-xs">
        <h1 className="text-farmer-title">Kebunku</h1>
        <p className="text-muted">
          Halo, {profile?.name}
          {profile?.isDemo && <span className="ml-sm rounded-full bg-primary-soft px-sm text-small font-semibold text-primary">Data contoh</span>}
        </p>
      </div>
      {plots.length === 0 && <p>Belum ada kebun. Minta eksportir mencatat kebun Bapak dan Ibu.</p>}
      {plots.map((plot) => {
        const style = plot.status ? STATUS_STYLES[plot.status] : null;
        return (
          <article key={plot.id} className="flex flex-col gap-md rounded-lg border border-border bg-surface p-lg">
            <div className="flex items-center gap-md">
              {plot.status && style && (
                <span className={`flex size-[64px] shrink-0 items-center justify-center rounded-full ${style.soft} ${style.text}`}>
                  <StatusIcon status={plot.status} size={48} />
                </span>
              )}
              <div className="flex flex-col">
                <h2 className="text-farmer-title">{plot.label}</h2>
                <p className={`font-bold ${style?.text ?? "text-muted"}`}>
                  {plot.status ?? "Belum dicek"}
                  {plot.verified && plot.status !== "HIJAU" && " · Lolos"}
                </p>
              </div>
            </div>
            <p>{farmerSentence(plot.status, plot.verified)}</p>
            {plot.openRequests > 0 && (
              <Link href="/petani/pesan" className="rounded-lg bg-status-kuning-soft px-md py-sm font-semibold text-status-kuning">
                Ada {plot.openRequests} permintaan bukti. Lihat di Pesan.
              </Link>
            )}
            <Link
              href={`/petani/kebunku/${plot.id}`}
              className="flex min-h-[56px] items-center justify-center rounded-lg bg-primary px-md font-semibold text-on-primary"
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
    <section className="flex flex-col gap-lg">
      <LiveRefresh channel="farmer-requests" sources={[{ table: "evidence_requests" }]} notice="Ada pesan baru dari eksportir." />
      <Suspense fallback={<h1 className="text-farmer-title">Kebunku</h1>}>
        <Plots />
      </Suspense>
    </section>
  );
}
