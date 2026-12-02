import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LotQr } from "@/components/lot-qr";
import { StatusBadge } from "@/components/status-badge";
import { createClient } from "@/lib/supabase/server";
import { DECISION_LABEL } from "@/lib/evidence";
import { formatDate, formatHa, formatKg } from "@/lib/format";
import { REASON_TEXT } from "@/lib/reasons";
import { dossier } from "../../../dossier";
import { PrintButton } from "./print-button";

// Thresholds are stored as decimal strings such as "0.10".
const pct = (share: string | undefined) => (share === undefined ? "–" : `${Math.round(Number(share) * 100)}%`);
const hectares = (value: string | undefined) =>
  value === undefined ? "–" : `${Number(value).toLocaleString("id-ID", { minimumFractionDigits: 2 })} ha`;

const cell = "border-b border-border px-xs py-xs text-left align-top";

function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
  });
}

async function Dossier({ params }: { params: Promise<{ id: string; dossierId: string }> }) {
  const { id, dossierId } = await params;
  const d = await dossier(dossierId);
  if (!d || d.lot_id !== id) notFound();
  const s = d.snapshot;
  const supabase = await createClient();
  const { data: lotRow } = await supabase.from("lots").select("public_slug").eq("id", id).maybeSingle();
  const thresholds = s.thresholds[0] ?? {};

  return (
    <>
      <div className="flex flex-wrap items-center gap-md print:hidden">
        <Link href={`/eksportir/lot/${id}`} className="inline-flex w-fit items-center gap-xs rounded-full py-xs pr-sm text-small font-semibold text-primary hover:underline">
          <ArrowLeftIcon size={16} />
          Kembali ke lot {s.lot.code}
        </Link>
        <PrintButton />
        {d.downloadUrl && (
          <a href={d.downloadUrl} className="text-small font-semibold text-primary underline">
            Unduh GeoJSON ({s.geojson.features} fitur)
          </a>
        )}
      </div>

      <article className="relative mx-auto flex w-full max-w-[210mm] flex-col gap-lg overflow-hidden border border-border bg-surface p-[15mm] text-small print:max-w-none print:border-0 print:p-0">
        {/* Decorative aksara watermark; the Latin text carries the meaning. */}
        <span aria-hidden="true" className="pointer-events-none absolute right-md top-md font-aksara text-[96px] leading-none text-accent-gold opacity-15">
          ᮊᮝᮤᮒ᮪
        </span>

        <header className="flex items-start justify-between gap-md border-b-2 border-primary pb-sm">
          <div className="flex flex-col gap-xs">
          <p className="font-semibold text-primary">Kawit · Dossier bukti kebun EUDR</p>
          <h1 className="text-h1">Lot {s.lot.code}</h1>
          <p>
            {s.exporter.name}
            {s.exporter.is_demo && <span className="ml-sm rounded-full bg-primary-soft px-sm font-semibold text-primary">Data contoh</span>}
          </p>
          <p className="text-muted">
            Lot Eropa · Musim panen {s.lot.harvest_season ?? "–"} · Dibuat {dateTime(s.generated_at)} WIB
          </p>
          </div>
          {lotRow?.public_slug && <LotQr slug={lotRow.public_slug} size={96} />}
        </header>

        <dl className="grid grid-cols-4 gap-sm">
          {[
            ["Kebun", s.totals.plots.toLocaleString("id-ID")],
            ["Petani", s.totals.farmers.toLocaleString("id-ID")],
            ["Setoran", s.totals.deliveries.toLocaleString("id-ID")],
            ["Berat green bean", formatKg(s.totals.weight_g)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-border p-sm">
              <dt className="text-muted">{label}</dt>
              <dd className="text-h2 tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <p>
          Semua setoran berasal dari kebun terverifikasi: status HIJAU, atau keputusan reviewer Lolos atau Lolos dengan
          catatan pada cek terakhir, dengan izin data petani yang aktif saat dossier dibuat. Geolokasi tiap kebun ada di
          file GeoJSON format TRACES ({s.geojson.features} fitur, koordinat WGS84 enam desimal).
        </p>

        <section className="flex flex-col gap-sm">
          <h2 className="text-h2">Daftar kebun</h2>
          <table className="w-full border-collapse tabular-nums">
            <thead className="text-muted">
              <tr>
                <th className={cell}>No</th>
                <th className={cell}>Kebun</th>
                <th className={cell}>Petani</th>
                <th className={cell}>Bentuk</th>
                <th className={`${cell} text-right`}>Luas</th>
                <th className={cell}>Status</th>
                <th className={cell}>Review</th>
                <th className={`${cell} text-right`}>Berat</th>
              </tr>
            </thead>
            <tbody>
              {s.plots.map((p, i) => (
                <tr key={p.id} className="break-inside-avoid">
                  <td className={cell}>{i + 1}</td>
                  <td className={cell}>
                    <span className="font-semibold">{p.label}</span>
                    <span className="block text-muted">
                      {[p.village && `Desa ${p.village}`, p.kecamatan && `Kec. ${p.kecamatan}`].filter(Boolean).join(", ")}
                    </span>
                  </td>
                  <td className={cell}>
                    {p.farmer}
                    {p.group && <span className="block text-muted">{p.group}</span>}
                  </td>
                  <td className={cell}>{p.geometry_type === "Point" ? "Titik" : "Poligon"}</td>
                  <td className={`${cell} whitespace-nowrap text-right`}>
                    {formatHa(p.geometry_type === "Polygon" ? (p.area_ha ?? p.declared_area_ha) : p.declared_area_ha)}
                  </td>
                  <td className={cell}>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className={cell}>
                    {p.review ? (
                      <>
                        <span className="font-semibold">{DECISION_LABEL[p.review.decision]}</span>
                        <span className="block text-muted">
                          {formatDate(p.review.created_at)}: {p.review.reason}
                        </span>
                      </>
                    ) : (
                      <span className="text-muted">Tidak perlu</span>
                    )}
                  </td>
                  <td className={`${cell} whitespace-nowrap text-right`}>{formatKg(p.weight_g)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="flex break-inside-avoid flex-col gap-xs">
          <h2 className="text-h2">Metode dan ambang</h2>
          <p>
            Status dihitung dari luas analisis kebun yang bertampalan dengan peta hutan 2020, kehilangan tutupan pohon
            2021 sampai 2025, dan kawasan hutan. Urutan aturan: MERAH, BIRU, KUNING, lalu HIJAU.
          </p>
          <ul className="list-disc pl-lg">
            <li>MERAH jika kehilangan tutupan pohon di atas {hectares(thresholds.LOSS_MAX_HA)} atau di atas {pct(thresholds.LOSS_MAX_SHARE)} luas kebun.</li>
            <li>BIRU jika kawasan hutan mencakup sedikitnya {pct(thresholds.ESTATE_MIN_SHARE)} luas kebun.</li>
            <li>KUNING jika hutan 2020 mencakup sedikitnya {pct(thresholds.FOREST_MIN_SHARE)} luas kebun, atau ada kehilangan kecil.</li>
          </ul>
          <p className="text-muted">Versi data: {s.data_versions.map(String).join(", ")}</p>
        </section>

        <section className="flex break-inside-avoid flex-col gap-xs">
          <h2 className="text-h2">Sumber data</h2>
          <ul className="flex flex-col gap-xs">
            {Object.entries(s.sources).map(([key, src]) => (
              <li key={key}>
                <span className="font-semibold">{src.name}</span> · {src.license}
                <span className="block text-muted">{src.attribution}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex break-inside-avoid flex-col gap-xs">
          <h2 className="text-h2">Batasan data</h2>
          <ul className="list-disc pl-lg">
            {s.limits.map((limit) => (
              <li key={limit}>{limit}</li>
            ))}
          </ul>
        </section>

        {s.legal_basis && s.legal_basis.length > 0 && (
          <section className="flex flex-col gap-xs">
            <h2 className="text-h2">Dasar aturan</h2>
            <p className="text-muted">
              Disusun AI hanya dari teks resmi; setiap kutipan dicek persis ada di sumbernya dan disetujui tim sebelum dipakai.
            </p>
            {s.legal_basis.map((group) => (
              <div key={group.reason_code} className="flex break-inside-avoid flex-col gap-xs">
                <h3 className="font-semibold">{REASON_TEXT[group.reason_code] ?? group.reason_code}</h3>
                <ul className="list-disc pl-lg">
                  {group.claims.map((claim) => (
                    <li key={`${claim.locator}-${claim.text}`}>
                      {claim.text} <span className="italic">“{claim.quote}”</span> ({claim.source_title}
                      {claim.locator !== claim.source_title && `, ${claim.locator}`})
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        <footer className="border-t border-border pt-sm text-muted">
          Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE. Dossier {d.id}.
        </footer>
      </article>
    </>
  );
}

export default function DossierPage({ params }: PageProps<"/eksportir/lot/[id]/dossier/[dossierId]">) {
  return (
    <section className="flex flex-col gap-lg print:gap-0">
      <Suspense fallback={<p className="text-muted">Memuat dossier...</p>}>
        <Dossier params={params} />
      </Suspense>
    </section>
  );
}
