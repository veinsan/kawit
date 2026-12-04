import Link from "next/link";
import { Suspense } from "react";
import { formatKg } from "@/lib/format";
import { lotFlow } from "@/lib/lot-flow";
import { deliveries, farmerPlots, lotList } from "./data";
import { DeliveryForm, LotForm } from "./forms";
import { LotFlow } from "./lot-flow";
import { Loading } from "@/components/skeleton";

const card = "card p-4";

async function Lots() {
  const [lots, rows, farmers] = await Promise.all([lotList(), deliveries(), farmerPlots()]);
  const unassigned = rows.filter((d) => !d.lotId);
  const unassignedReady = unassigned.filter((d) => d.verified);
  return (
    <>
      <section className={`${card} flex flex-col gap-2`}>
        <h2 className="text-title-3-semibold">Lot musim ini</h2>
        <div className="w-full overflow-x-auto [-webkit-overflow-scrolling:touch]">
          <table className="bui-table bui-table-sm min-w-[460px]">
          <thead className="text-body-2-regular text-text-secondary">
            <tr>
              <th className="py-1 font-medium">Kode</th>
              <th className="py-1 font-medium">Pasar</th>
              <th className="py-1 font-medium">Musim</th>
              <th className="py-1 text-right! font-medium">Setoran</th>
              <th className="py-1 text-right! font-medium">Berat</th>
            </tr>
          </thead>
          <tbody>
            {lots.map((lot) => (
              <tr key={lot.id}>
                <td className="py-2">
                  <Link href={`/eksportir/lot/${lot.id}`} className="font-semibold text-accent-700 underline">
                    {lot.code}
                  </Link>
                </td>
                <td className="py-2">{lot.market === "eu" ? "Eropa" : "Reguler"}</td>
                <td className="py-2 tabular-nums">{lot.harvestSeason ?? "–"}</td>
                <td className="py-2 text-right tabular-nums">{lot.deliveries}</td>
                <td className="py-2 text-right tabular-nums">{formatKg(lot.grams)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <p className="text-body-2-regular text-text-secondary">
          {unassigned.length} setoran belum masuk lot ({formatKg(unassigned.reduce((s, d) => s + d.grams, 0))}),{" "}
          {unassignedReady.length} di antaranya dari kebun terverifikasi.
        </p>
      </section>
      <section className={`${card} flex flex-col gap-2`}>
        <h2 className="text-title-3-semibold">Alur setoran musim ini</h2>
        <p className="text-body-2-regular text-text-secondary">Dari kelompok tani, lewat status kebun, ke lot. Lebar alur sebanding dengan berat green bean.</p>
        <LotFlow {...lotFlow(rows, lots)} />
      </section>
      <div className="grid grid-cols-12 gap-6">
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
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1-semibold">Lot</h1>
        <p className="text-text-secondary">
          Lot Eropa hanya menerima setoran dari kebun terverifikasi, yaitu yang berstatus HIJAU atau sudah lolos review. Setoran
          lain masuk lot reguler.
        </p>
      </div>
      <Suspense fallback={<Loading label="Memuat lot..." kind="table" />}>
        <Lots />
      </Suspense>
    </section>
  );
}
