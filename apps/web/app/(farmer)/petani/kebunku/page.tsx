import Link from "next/link";
import { Suspense } from "react";
import { LiveRefresh } from "@/components/live-refresh";
import { STATUS_STYLES, StatusIcon, STATUS_LABEL } from "@/components/status-badge";
import { farmerSentence } from "@/lib/farmer";
import { farmerPlots, farmerProfile } from "../data";
import { buttonClass } from "@/lib/ui";

async function Plots() {
  const [profile, plots] = await Promise.all([farmerProfile(), farmerPlots()]);
  const openCount = plots.reduce((sum, p) => sum + (p.openRequests > 0 ? 1 : 0), 0);
  return (
    <>
      <header className="flex flex-col gap-1 border-b border-separator-border pt-2 pb-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <h1 className="text-display-4-semibold">Kebunku</h1>
          {profile?.isDemo && <span className="text-body-2-regular text-text-tertiary">Data contoh</span>}
        </div>
        <p className="text-body-regular text-text-secondary">
          Halo, {profile?.name}.{" "}
          {plots.length > 0 && (
            <span className="tabular-nums">
              {plots.length} kebun{openCount > 0 ? `, ${openCount} perlu kirim foto` : ""}
            </span>
          )}
        </p>
      </header>
      {plots.length === 0 && (
        <p className="rounded-3xl border border-separator-border bg-background-primary-default p-6 text-body-regular text-text-secondary">
          Belum ada kebun. Minta eksportir mencatat kebun Bapak dan Ibu.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plots.map((plot) => {
          const style = plot.status ? STATUS_STYLES[plot.status] : null;
          const needsPhoto = plot.openRequests > 0;
          return (
            <article
              key={plot.id}
              className="flex flex-col justify-between gap-4 rounded-3xl border border-separator-border bg-background-primary-default p-6"
            >
              <div className="flex items-center gap-4">
                {plot.status && style && (
                  <span className={`flex size-14 shrink-0 items-center justify-center rounded-full border ${style.border} ${style.soft} ${style.text}`}>
                    <StatusIcon status={plot.status} size={28} />
                  </span>
                )}
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h2 className="text-title-2-semibold text-text-primary">{plot.label}</h2>
                  <p className={`text-body-semibold ${style?.text ?? "text-text-secondary"}`}>
                    {plot.status ? STATUS_LABEL[plot.status] : "Belum dicek"}
                    {plot.verified && plot.status !== "HIJAU" && ", sudah lolos"}
                  </p>
                </div>
              </div>
              <p className="text-body-regular text-text-secondary">{farmerSentence(plot.status, plot.verified)}</p>
              {needsPhoto ? (
                <div className="flex flex-col gap-2.5 border-t border-separator-border pt-4">
                  <p className="text-body-2-semibold text-status-kuning">
                    Eksportir meminta {plot.openRequests} foto dari kebun ini.
                  </p>
                  <Link
                    href="/petani/pesan"
                    className={buttonClass("primary", "medium", "h-14 w-full rounded-2xl text-title-3-semibold")}
                  >
                    Kirim foto bukti sekarang
                  </Link>
                </div>
              ) : (
                <Link
                  href={`/petani/kebunku/${plot.id}`}
                  className={buttonClass("secondary", "medium", "h-14 w-full rounded-2xl text-title-3-semibold")}
                >
                  Kirim foto dari kebun
                </Link>
              )}
            </article>
          );
        })}
      </div>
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
