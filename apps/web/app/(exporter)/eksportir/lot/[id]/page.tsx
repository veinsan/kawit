import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LotQr } from "@/components/lot-qr";
import { formatDate, formatKg } from "@/lib/format";
import { deliveries, lotList } from "../data";
import { dossierList } from "../dossier";
import { DossierButton } from "./dossier-button";
import { LotBuilder } from "./lot-builder";
import { Loading } from "@/components/skeleton";

async function Dossiers({ lotId, empty }: { lotId: string; empty: boolean }) {
  const list = await dossierList(lotId);
  return (
    <section className="flex flex-col gap-2 card p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-title-3-semibold">Dossier EUDR</h2>
          <p className="text-body-2-regular text-text-secondary">
            File GeoJSON format TRACES dan halaman cetak. Setiap setoran dicek ulang saat dossier dibuat.
          </p>
        </div>
        <DossierButton lotId={lotId} disabled={empty} />
      </div>
      {list.length === 0 ? (
        <p className="text-body-2-regular text-text-secondary">Belum ada dossier untuk lot ini.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-separator-border">
          {list.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-4 py-2 text-body-2-regular">
              <span className="font-semibold">{formatDate(d.created_at)}</span>
              <span className="tabular-nums text-text-secondary">
                {d.snapshot.totals.plots} kebun, {formatKg(d.snapshot.totals.weight_g)}
              </span>
              <Link href={`/eksportir/lot/${lotId}/dossier/${d.id}`} className="font-semibold text-accent-700 underline">
                Halaman cetak
              </Link>
              {d.downloadUrl && (
                <a href={d.downloadUrl} className="font-semibold text-accent-700 underline">
                  Unduh GeoJSON
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Builder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [lots, rows] = await Promise.all([lotList(), deliveries()]);
  const lot = lots.find((l) => l.id === id);
  if (!lot) notFound();
  return (
    <>
      <div className="flex flex-col gap-1">
        <Link href="/eksportir/lot" className="inline-flex w-fit items-center gap-1 rounded-full py-1 pr-2 text-body-2-semibold text-accent-700 hover:underline">
          <ArrowLeftIcon size={16} />
          Kembali ke daftar lot
        </Link>
        <h1 className="text-title-1-semibold">
          {lot.code} <span className="text-title-3-semibold text-text-secondary">({lot.market === "eu" ? "Lot Eropa" : "Lot reguler"})</span>
        </h1>
        <p className="text-text-secondary">
          Musim {lot.harvestSeason ?? "–"}, {lot.deliveries} setoran, {formatKg(lot.grams)}.{" "}
          {lot.market === "eu"
            ? "Lot ini otomatis menolak setoran dari kebun yang belum terverifikasi atau dari petani tanpa izin aktif."
            : "Lot reguler menerima semua setoran."}
        </p>
      </div>
      {lot.market === "eu" && <Dossiers lotId={lot.id} empty={lot.deliveries === 0} />}
      {lot.publicSlug && (
        <section className="flex flex-wrap items-start gap-6 card p-4">
          <LotQr slug={lot.publicSlug} download={`${lot.code}-qr.svg`} />
          <div className="flex max-w-[480px] flex-col gap-1">
            <h2 className="text-title-3-semibold">QR asal-usul</h2>
            <p className="text-body-2-regular text-text-secondary">
              Cetak di label karung. Pembeli memindai kode ini dan melihat desa, jumlah kebun, status verifikasi, dan masa
              panen, tanpa nama petani atau titik kebun.
            </p>
          </div>
        </section>
      )}
      <LotBuilder lot={{ id: lot.id, market: lot.market }} rows={rows} regularLots={lots.filter((l) => l.market === "reguler")} />
      <p className="text-body-2-regular text-text-secondary">Kawit menyiapkan bukti, sedangkan keputusan kepatuhan EUDR ada di tangan operator UE.</p>
    </>
  );
}

export default function LotDetailPage({ params }: PageProps<"/eksportir/lot/[id]">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<Loading label="Memuat lot..." kind="table" />}>
        <Builder params={params} />
      </Suspense>
    </section>
  );
}
