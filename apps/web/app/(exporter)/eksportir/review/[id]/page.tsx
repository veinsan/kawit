import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "@/components/icons";
import { DemoSwitch } from "@/components/demo-switch";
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
import { buttonClass } from "@/lib/ui";
import { cx } from "@/utils/cx";
import { DOC_LABEL } from "../../petani/labels";
import { reviewDetail } from "../data";
import { CompareMaps } from "./compare-maps";
import { AiSummary } from "./ai-summary";
import { DecisionForm } from "./decision-form";
import { LegalBasis } from "./legal-basis";
import { CoffeeSignal } from "./coffee-signal";
import { RequestForm } from "./request-form";
import { Loading } from "@/components/skeleton";

function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
}

const card = "flex flex-col gap-2 card p-4";

function StepNumber({ n, done, current }: { n: number; done: boolean; current: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "flex size-7 shrink-0 items-center justify-center rounded-full text-body-2-semibold tabular-nums",
        done ? "bg-accent-500 text-text-white" : current ? "bg-accent-700 text-text-white" : "bg-neutral-100 text-text-secondary",
      )}
    >
      {done ? <CheckIcon size={15} /> : n}
    </span>
  );
}

function StepHeading({ n, title, note }: { n: number; title: string; note: string }) {
  return (
    <div className="flex items-start gap-3">
      <StepNumber n={n} done={false} current={false} />
      <div className="flex flex-col">
        <h2 className="text-title-3-semibold">
          <span className="sr-only">Langkah {n}: </span>
          {title}
        </h2>
        <p className="text-body-2-regular text-text-secondary">{note}</p>
      </div>
    </div>
  );
}

async function Workspace({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [plot, references] = await Promise.all([reviewDetail(id), referenceUrls()]);
  if (!plot) notFound();
  const latest = plot.latest;
  // The three steps of a review, ticked from the plot's own record; HIJAU plots need none.
  const hasEvidence = plot.evidence.length > 0;
  const decided = plot.reviews.some((r) => r.onLatest);
  const steps =
    latest && latest.status !== "HIJAU"
      ? [
          { href: "#periksa", title: "Periksa hasil cek", note: "Citra, angka, dan aturan", done: false, current: false },
          { href: "#bukti", title: "Minta bukti", note: hasEvidence ? "Bukti petani sudah masuk" : "Kirim permintaan ke petani", done: hasEvidence, current: !hasEvidence && !decided },
          { href: "#putuskan", title: "Putuskan", note: decided ? "Keputusan tercatat" : "Catat keputusan dan alasan", done: decided, current: hasEvidence && !decided },
        ]
      : null;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link href="/eksportir/review" className="inline-flex w-fit items-center gap-1 rounded-full py-1 pr-2 text-body-2-semibold text-accent-700 hover:underline">
            <ArrowLeftIcon size={16} />
            Kembali ke antrean
          </Link>
          <h1 className="text-title-1-semibold">{plot.label}</h1>
          <p className="text-text-secondary">
            {plot.farmer.name}
            {plot.farmer.isDemo && <span className="text-body-2-regular"> (Data contoh)</span>}, {plot.farmer.group},{" "}
            {plot.farmer.village}, {plot.farmer.kecamatan}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {latest && <StatusBadge status={latest.status} />}
          <span
            className={`rounded-full border px-2 py-1 text-body-2-semibold ${
              plot.verified ? "border-accent-600 bg-accent-50 text-accent-700" : "border-separator-border text-text-secondary"
            }`}
          >
            {plot.verified ? "Terverifikasi: boleh masuk lot Eropa" : "Belum terverifikasi"}
          </span>
        </div>
      </div>

      {steps && (
        <ol aria-label="Langkah review" className="grid gap-2 sm:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.href} aria-current={step.current ? "step" : undefined}>
              <a
                href={step.href}
                className={cx(
                  "flex h-full items-center gap-3 rounded-2xl border p-3 outline-none transition-colors hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-accent-500",
                  step.current ? "border-accent-500 bg-accent-50" : "border-separator-border bg-background-primary-default",
                )}
              >
                <StepNumber n={i + 1} done={step.done} current={step.current} />
                <span className="flex flex-col">
                  <span className="text-body-semibold">{step.title}</span>
                  <span className="text-body-2-regular text-text-secondary">{step.note}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      )}

      <div className="grid grid-cols-12 gap-6">
        <div id="periksa" className="col-span-12 flex scroll-mt-6 flex-col gap-6 xl:col-span-8">
          {steps && <StepHeading n={1} title="Periksa hasil cek" note="Bandingkan citra sebelum dan sesudah batas EUDR, lalu baca angka dan aturannya." />}
          <CompareMaps
            references={references}
            geometry={plot.geometry}
            declaredAreaHa={plot.declaredAreaHa}
            status={latest?.status ?? "KUNING"}
          />

          {latest && (
            <div className="grid gap-6 lg:grid-cols-2">
              {latest.status !== "HIJAU" && (
                <section className={card} aria-labelledby="ringkasan">
                  <h3 id="ringkasan" className="text-title-3-semibold">
                    Ringkasan untuk reviewer
                  </h3>
                  <Suspense fallback={<Loading label="Menyusun ringkasan..." kind="lines" />}>
                    <AiSummary checkId={latest.id} />
                  </Suspense>
                </section>
              )}
              <section id="hasil-cek" className={card}>
                <h3 className="text-title-3-semibold">Hasil cek</h3>
                <ul className="flex list-disc flex-col gap-1 pl-4 text-body-2-regular">
                  {latest.reasonCodes.map((code) => (
                    <li key={code}>{REASON_TEXT[code] ?? code}</li>
                  ))}
                </ul>
                <CheckFacts check={latest} />
                <Suspense fallback={null}>
                  <CoffeeSignal coffeeHa={latest.coffeeHa} analysisAreaHa={latest.analysisAreaHa} />
                </Suspense>
                <p className="text-body-2-regular text-text-secondary">
                  Dicek {formatDate(latest.computedAt)}. Luas dinyatakan {formatHa(plot.declaredAreaHa)}.
                </p>
              </section>
            </div>
          )}

          {latest && (
            <section className={card} aria-labelledby="dasar-aturan">
              <h3 id="dasar-aturan" className="text-title-3-semibold">
                Dasar aturan
              </h3>
              <Suspense fallback={<Loading label="Memuat dasar aturan..." kind="lines" />}>
                <LegalBasis reasonCodes={latest.reasonCodes} />
              </Suspense>
            </section>
          )}
        </div>

        <aside className="col-span-12 flex flex-col gap-6 xl:col-span-4">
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
            <section id="bukti" className={cx(card, "scroll-mt-6")}>
              <StepHeading n={2} title="Minta bukti" note="Petani menerima permintaan di menu Pesan, dan bisa juga lewat WhatsApp." />
              <h3 className="text-body-semibold">Bukti yang dibutuhkan</h3>
              <ul className="flex flex-col gap-1 text-body-2-regular">
                {EVIDENCE_CHECKLIST[latest.status].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span aria-hidden="true" className="mt-[3px] size-3 shrink-0 rounded-2lg border border-muted" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="text-body-2-regular">
                Dokumen lahan tercatat: <span className="font-semibold">{DOC_LABEL[plot.farmer.docStatus]}</span>
              </p>
              <div className="border-t border-separator-border pt-3">
                <RequestForm plotId={plot.id} template={requestMessage(plot.label, EVIDENCE_CHECKLIST[latest.status])} />
              </div>
              {plot.requests.length > 0 && (
                <ol className="flex flex-col gap-2 border-t border-separator-border pt-2 text-body-2-regular">
                  {plot.requests.map((r) => (
                    <li key={r.id} className="flex flex-col gap-1">
                      <span className="flex justify-between gap-2">
                        <span className={r.status === "terkirim" ? "font-semibold text-status-kuning" : "font-semibold text-accent-700"}>
                          {REQUEST_STATUS[r.status] ?? r.status}
                        </span>
                        <span className="tabular-nums text-text-secondary">{dateTime(r.createdAt)}</span>
                      </span>
                      <span className="line-clamp-2 text-text-secondary">{r.message}</span>
                    </li>
                  ))}
                </ol>
              )}
              {plot.farmer.isDemo && plot.requests.some((r) => r.status === "terkirim") && (
                <DemoSwitch role="farmer" next="/petani/pesan" className={buttonClass("secondary", "small", "w-fit")}>
                  Tur demo: jawab sebagai petani <ArrowRightIcon size={14} />
                </DemoSwitch>
              )}
              <h3 className="border-t border-separator-border pt-3 text-body-semibold">Bukti dari petani</h3>
              {plot.evidence.length === 0 ? (
                <p className="text-body-2-regular text-text-secondary">Belum ada bukti yang dikirim petani.</p>
              ) : (
                <ul className="flex flex-col gap-2 text-body-2-regular">
                  {plot.evidence.map((e) => (
                    <li key={e.id} className="flex gap-2 border-t border-separator-border pt-2 first:border-t-0 first:pt-0">
                      {e.photoUrl && (
                        <a href={e.photoUrl} target="_blank" rel="noopener" className="shrink-0">
                          {/* Signed Storage URL, which next/image would have to proxy. */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={e.photoUrl} alt="Foto kebun dari petani" className="size-[88px] rounded-3xl object-cover" />
                        </a>
                      )}
                      <span className="flex flex-col gap-1">
                        <span className="font-semibold">{e.kind === "photo" ? "Foto kebun" : e.kind === "gps" ? "Lokasi GPS" : "Dokumen"}</span>
                        <span className="text-text-secondary">{dateTime(e.createdAt)} WIB{e.requestId && ", menjawab permintaan"}</span>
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
          )}

          <section id="putuskan" className={cx(card, "scroll-mt-6")}>
            {latest && latest.status !== "HIJAU" ? (
              <>
                <StepHeading n={3} title="Putuskan" note="Keputusan menentukan apakah setoran kebun ini boleh masuk lot Eropa." />
                {plot.evidence.length === 0 && (
                  <p className="rounded-2xl bg-neutral-100 p-3 text-body-2-regular text-text-secondary">
                    Belum ada bukti dari petani. Biasanya bukti diminta dulu (langkah 2), tapi keputusan tetap bisa dicatat.
                  </p>
                )}
                <DecisionForm plotId={plot.id} checkId={latest.id} />
              </>
            ) : (
              <h2 className="text-title-3-semibold">Keputusan</h2>
            )}
            <h3 className="border-t border-separator-border pt-3 text-body-semibold">Riwayat keputusan</h3>
            {plot.reviews.length === 0 ? (
              <p className="text-body-2-regular text-text-secondary">Belum ada keputusan.</p>
            ) : (
              <ol className="flex flex-col gap-2 text-body-2-regular">
                {plot.reviews.map((r) => (
                  <li key={r.id} className="flex flex-col gap-1 border-t border-separator-border pt-2 first:border-t-0 first:pt-0">
                    <span className="flex justify-between gap-2">
                      <span className="font-semibold">{DECISION_LABEL[r.decision]}</span>
                      <span className="tabular-nums text-text-secondary">{formatDate(r.created_at)}</span>
                    </span>
                    <span>{r.reason}</span>
                    {!r.onLatest && <span className="text-text-secondary">Untuk bentuk kebun lama, tidak berlaku lagi.</span>}
                  </li>
                ))}
              </ol>
            )}
          </section>
          <p className="text-body-2-regular text-text-secondary">Kawit menyiapkan bukti, sedangkan keputusan kepatuhan EUDR ada di tangan operator UE.</p>
        </aside>
      </div>
    </>
  );
}

export default function ReviewWorkspacePage({ params }: PageProps<"/eksportir/review/[id]">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<Loading label="Memuat kebun..." kind="map" />}>
        <Workspace params={params} />
      </Suspense>
    </section>
  );
}
