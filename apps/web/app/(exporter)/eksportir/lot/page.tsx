import Link from "next/link";
import { Suspense } from "react";
import { formatKg } from "@/lib/format";
import { lotFlow } from "@/lib/lot-flow";
import { deliveries, farmerPlots, lotList } from "./data";
import { DeliveryForm, LotForm } from "./forms";
import { LotFlow } from "./lot-flow";

const card = "rounded-md border border-border bg-surface p-md";

async function Lots() {
  const [lots, rows, farmers] = await Promise.all([lotList(), deliveries(), farmerPlots()]);
  const unassigned = rows.filter((d) => !d.lotId);
  const unassignedReady = unassigned.filter((d) => d.verified);
  return (
    <>
      <section className={`${card} flex flex-col gap-sm`}>
        <h2 className="text-h2">Lot musim ini</h2>
        <table className="w-full text-left">
          <thead className="text-small text-muted">
            <tr>
              <th className="py-xs font-medium">Kode</th>
              <th className="py-xs font-medium">Pasar</th>
              <th className="py-xs font-medium">Musim</th>
              <th className="py-xs text-right font-medium">Setoran</th>
              <th className="py-xs text-right font-medium">Berat</th>
            </tr>
          </thead>
          <tbody>
            {lots.map((lot) => (
              <tr key={lot.id} className="border-t border-border">
                <td className="py-sm">
                  <Link href={`/eksportir/lot/${lot.id}`} className="font-semibold text-primary underline">
                    {lot.code}
                  </Link>
                </td>
                <td className="py-sm">{lot.market === "eu" ? "Eropa" : "Reguler"}</td>
                <td className="py-sm tabular-nums">{lot.harvestSeason ?? "–"}</td>
                <td className="py-sm text-right tabular-nums">{lot.deliveries}</td>
                <td className="py-sm text-right tabular-nums">{formatKg(lot.grams)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-small text-muted">
          {unassigned.length} setoran belum masuk lot ({formatKg(unassigned.reduce((s, d) => s + d.grams, 0))}),{" "}
          {unassignedReady.length} di antaranya dari kebun terverifikasi.
        </p>
      </section>
      <section className={`${card} flex flex-col gap-sm`}>
        <h2 className="text-h2">Alur setoran musim ini</h2>
        <p className="text-small text-muted">Dari kelompok tani, lewat status kebun, ke lot. Lebar alur sebanding dengan berat green bean.</p>
        <LotFlow {...lotFlow(rows, lots)} />
      </section>
      <div className="grid grid-cols-12 gap-lg">
        <section className={`${card} col-span-12 lg:col-span-5`}>
          <LotForm />
        </section>
        <section className={`${card} col-span-12 lg:col-span-7`}>
          <DeliveryForm farmers={farmers} />
        </section>
      </div>
    </>
  );
}

export default function LotPage() {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="text-h1">Lot</h1>
        <p className="text-muted">
          Lot Eropa hanya menerima setoran dari kebun terverifikasi: HIJAU, atau lolos review. Setoran lain masuk lot
          reguler.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Memuat lot...</p>}>
        <Lots />
      </Suspense>
    </section>
  );
}
