import { Suspense } from "react";
import { formatDate, formatKg, formatRupiah } from "@/lib/format";
import { farmerDeliveries } from "../data";

async function Deliveries() {
  const rows = await farmerDeliveries();
  if (rows.length === 0) return <p>Belum ada setoran.</p>;
  const total = rows.reduce((sum, d) => sum + Math.round((d.grams * d.pricePerKg) / 1000), 0);
  return (
    <>
      <p className="text-text-secondary">
        {rows.length} setoran, total <span className="font-semibold text-text-primary">{formatRupiah(total)}</span>.
      </p>
      <ul className="flex flex-col gap-4">
        {rows.map((d) => (
          <li key={d.id} className="flex flex-col gap-1 card p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold">{formatDate(d.date)}</span>
              <span className="font-bold tabular-nums">{formatRupiah(Math.round((d.grams * d.pricePerKg) / 1000))}</span>
            </div>
            <p className="tabular-nums text-text-secondary">
              {formatKg(d.grams)} × {formatRupiah(d.pricePerKg)}/kg{d.plot && ` · ${d.plot}`}
            </p>
            {d.lot && (
              <p
                className={`self-start rounded-full px-2 text-body-2-semibold ${
                  d.lot.market === "eu" ? "bg-accent-50 text-accent-700" : "bg-background-secondary-default text-text-secondary"
                }`}
              >
                {d.lot.market === "eu" ? `Masuk lot Eropa ${d.lot.code}` : `Lot reguler ${d.lot.code}`}
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function SetoranPage() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-title-1-bold">Setoran</h1>
      <Suspense fallback={<p className="text-text-secondary">Memuat setoran...</p>}>
        <Deliveries />
      </Suspense>
    </section>
  );
}
