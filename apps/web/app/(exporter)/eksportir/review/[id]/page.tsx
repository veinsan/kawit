import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckFacts } from "@/components/check-facts";
import { LiveRefresh } from "@/components/live-refresh";
import { StatusBadge } from "@/components/status-badge";
import { DECISION_LABEL, EVIDENCE_CHECKLIST } from "@/lib/evidence";
import { requestMessage } from "@/lib/evidence-request";
import { REQUEST_STATUS } from "@/lib/farmer";
import { formatDate, formatHa } from "@/lib/format";
import { REASON_TEXT } from "@/lib/reasons";
import { referenceUrls } from "@/lib/reference";
import { DOC_LABEL } from "../../petani/labels";
import { reviewDetail } from "../data";
import { CompareMaps } from "./compare-maps";
import { AiSummary } from "./ai-summary";
import { DecisionForm } from "./decision-form";
import { LegalBasis } from "./legal-basis";
import { CoffeeSignal } from "./coffee-signal";
import { RequestForm } from "./request-form";

function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
}

const card = "flex flex-col gap-sm card p-md";

async function Workspace({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [plot, references] = await Promise.all([reviewDetail(id), referenceUrls()]);
  if (!plot) notFound();
  const latest = plot.latest;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <Link href="/eksportir/review" className="inline-flex w-fit items-center gap-xs rounded-full py-xs pr-sm text-small font-semibold text-primary hover:underline">
            <ArrowLeftIcon size={16} />
            Kembali ke antrean
          </Link>
          <h1 className="text-h1">{plot.label}</h1>
          <p className="text-muted">
            {plot.farmer.name}
            {plot.farmer.isDemo && <span className="ml-sm text-small">Data contoh</span>} · {plot.farmer.group},{" "}
            {plot.farmer.village}, {plot.farmer.kecamatan}
          </p>
        </div>
        <div className="flex items-center gap-sm">
          {latest && <StatusBadge status={latest.status} />}
          <span
            className={`rounded-full border px-sm py-xs text-small font-semibold ${
              plot.verified ? "border-primary bg-primary-soft text-primary" : "border-border text-muted"
            }`}
          >
            {plot.verified ? "Terverifikasi: boleh masuk lot Eropa" : "Belum terverifikasi"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-lg">
        <div className="col-span-12 flex flex-col gap-lg xl:col-span-8">
          <CompareMaps
            references={references}
            geometry={plot.geometry}
            declaredAreaHa={plot.declaredAreaHa}
            status={latest?.status ?? "KUNING"}
          />

          {latest && latest.status !== "HIJAU" && (
            <section className={card} aria-labelledby="ringkasan">
              <h2 id="ringkasan" className="text-h2">
                Ringkasan untuk reviewer
              </h2>
              <Suspense fallback={<p className="text-small text-muted">Menyusun ringkasan...</p>}>
                <AiSummary checkId={latest.id} />
              </Suspense>
            </section>
          )}

          {latest && (
            <section className={card} aria-labelledby="dasar-aturan">
              <h2 id="dasar-aturan" className="text-h2">
                Dasar aturan
              </h2>
              <Suspense fallback={<p className="text-small text-muted">Memuat dasar aturan...</p>}>
                <LegalBasis reasonCodes={latest.reasonCodes} />
              </Suspense>
            </section>
          )}

          {latest && (
            <div className="grid grid-cols-2 gap-lg">
              <section id="hasil-cek" className={card}>
                <h2 className="text-h2">Hasil cek</h2>
                <ul className="flex list-disc flex-col gap-xs pl-md text-small">
                  {latest.reasonCodes.map((code) => (
                    <li key={code}>{REASON_TEXT[code] ?? code}</li>
                  ))}
                </ul>
                <CheckFacts check={latest} />
                <Suspense fallback={null}>
                  <CoffeeSignal coffeeHa={latest.coffeeHa} analysisAreaHa={latest.analysisAreaHa} />
                </Suspense>
                <p className="text-small text-muted">
                  Dicek {formatDate(latest.computedAt)}. Luas dinyatakan {formatHa(plot.declaredAreaHa)}.
                </p>
              </section>

              <section className={card}>
                <h2 className="text-h2">Bukti yang dibutuhkan</h2>
                {latest.status === "HIJAU" ? (
                  <p className="text-small text-muted">Kebun HIJAU tidak memerlukan bukti tambahan.</p>
                ) : (
                  <ul className="flex flex-col gap-xs text-small">
                    {EVIDENCE_CHECKLIST[latest.status].map((item) => (
                      <li key={item} className="flex items-start gap-sm">
                        <span aria-hidden="true" className="mt-[3px] size-3 shrink-0 rounded-sm border border-muted" />
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-small">
                  Dokumen lahan tercatat: <span className="font-semibold">{DOC_LABEL[plot.farmer.docStatus]}</span>
                </p>
                <h3 className="font-semibold">Bukti dari petani</h3>
                {plot.evidence.length === 0 ? (
                  <p className="text-small text-muted">Belum ada bukti yang dikirim petani.</p>
                ) : (
                  <ul className="flex flex-col gap-sm text-small">
                    {plot.evidence.map((e) => (
                      <li key={e.id} className="flex gap-sm border-t border-border pt-sm first:border-t-0 first:pt-0">
                        {e.photoUrl && (
                          <a href={e.photoUrl} target="_blank" rel="noopener" className="shrink-0">
                            {/* Signed Storage URL, which next/image would have to proxy. */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={e.photoUrl} alt="Foto kebun dari petani" className="size-[88px] rounded-md object-cover" />
                          </a>
                        )}
                        <span className="flex flex-col gap-xs">
                          <span className="font-semibold">{e.kind === "photo" ? "Foto kebun" : e.kind === "gps" ? "Lokasi GPS" : "Dokumen"}</span>
                          <span className="text-muted">{dateTime(e.createdAt)} WIB{e.requestId && " · menjawab permintaan"}</span>
                          {e.distanceM !== null && (
                            // Over 100 m the photo was probably not taken in this plot; worth a question.
                            <span className={`tabular-nums ${e.distanceM > 100 ? "font-semibold text-status-merah" : ""}`}>
                              Diambil {Math.round(e.distanceM).toLocaleString("id-ID")} m dari titik kebun
                              {e.accuracyM !== null && `, akurasi GPS ${Math.round(e.accuracyM)} m`}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>

        <aside className="col-span-12 flex flex-col gap-lg xl:col-span-4">
          <LiveRefresh
            channel={`review-${plot.id}`}
            sources={[
              { table: "evidence", filter: `plot_id=eq.${plot.id}` },
              { table: "evidence_requests", filter: `plot_id=eq.${plot.id}` },
              { table: "plot_checks", filter: `plot_id=eq.${plot.id}`, notice: "Kebun ini baru dicek ulang. Halaman sudah diperbarui." },
            ]}
            notice="Ada kabar baru dari petani. Halaman sudah diperbarui."
          />
          {latest && latest.status !== "HIJAU" && (
            <section className={card}>
              <DecisionForm plotId={plot.id} checkId={latest.id} />
            </section>
          )}
          {latest && latest.status !== "HIJAU" && (
            <section className={card}>
              <RequestForm plotId={plot.id} template={requestMessage(plot.label, EVIDENCE_CHECKLIST[latest.status])} />
              {plot.requests.length > 0 && (
                <ol className="flex flex-col gap-sm border-t border-border pt-sm text-small">
                  {plot.requests.map((r) => (
                    <li key={r.id} className="flex flex-col gap-xs">
                      <span className="flex justify-between gap-sm">
                        <span className={r.status === "terkirim" ? "font-semibold text-status-kuning" : "font-semibold text-primary"}>
                          {REQUEST_STATUS[r.status] ?? r.status}
                        </span>
                        <span className="tabular-nums text-muted">{dateTime(r.createdAt)}</span>
                      </span>
                      <span className="line-clamp-2 text-muted">{r.message}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}
          <section className={card}>
            <h2 className="text-h2">Riwayat keputusan</h2>
            {plot.reviews.length === 0 ? (
              <p className="text-small text-muted">Belum ada keputusan.</p>
            ) : (
              <ol className="flex flex-col gap-sm text-small">
                {plot.reviews.map((r) => (
                  <li key={r.id} className="flex flex-col gap-xs border-t border-border pt-sm first:border-t-0 first:pt-0">
                    <span className="flex justify-between gap-sm">
                      <span className="font-semibold">{DECISION_LABEL[r.decision]}</span>
                      <span className="tabular-nums text-muted">{formatDate(r.created_at)}</span>
                    </span>
                    <span>{r.reason}</span>
                    {!r.onLatest && <span className="text-muted">Untuk bentuk kebun lama, tidak berlaku lagi.</span>}
                  </li>
                ))}
              </ol>
            )}
          </section>
          <p className="text-small text-muted">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
        </aside>
      </div>
    </>
  );
}

export default function ReviewWorkspacePage({ params }: PageProps<"/eksportir/review/[id]">) {
  return (
    <section className="flex flex-col gap-lg">
      <Suspense fallback={<p className="text-muted">Memuat kebun...</p>}>
        <Workspace params={params} />
      </Suspense>
    </section>
  );
}
