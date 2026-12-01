import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatKg } from "@/lib/format";
import { deliveries, lotList } from "../data";
import { LotBuilder } from "./lot-builder";

async function Builder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [lots, rows] = await Promise.all([lotList(), deliveries()]);
  const lot = lots.find((l) => l.id === id);
  if (!lot) notFound();
  return (
    <>
      <div className="flex flex-col gap-xs">
        <Link href="/eksportir/lot" className="text-small font-semibold text-primary underline">
          Kembali ke daftar lot
        </Link>
        <h1 className="text-h1">
          {lot.code} <span className="text-h2 text-muted">· {lot.market === "eu" ? "Lot Eropa" : "Lot reguler"}</span>
        </h1>
        <p className="text-muted">
          Musim {lot.harvestSeason ?? "–"} · {lot.deliveries} setoran · {formatKg(lot.grams)}.{" "}
          {lot.market === "eu"
            ? "Database menolak setoran dari kebun yang belum terverifikasi atau petani tanpa izin aktif."
            : "Lot reguler menerima semua setoran."}
        </p>
      </div>
      <LotBuilder lot={{ id: lot.id, market: lot.market }} rows={rows} regularLots={lots.filter((l) => l.market === "reguler")} />
      <p className="text-small text-muted">Kawit menyiapkan bukti. Keputusan kepatuhan EUDR ada di operator UE.</p>
    </>
  );
}

export default function LotDetailPage({ params }: PageProps<"/eksportir/lot/[id]">) {
  return (
    <section className="flex flex-col gap-lg">
      <Suspense fallback={<p className="text-muted">Memuat lot...</p>}>
        <Builder params={params} />
      </Suspense>
    </section>
  );
}
