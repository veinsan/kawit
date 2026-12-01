import { Suspense } from "react";
import { formatDate, formatKg, formatRupiah } from "@/lib/format";
import { farmerDeliveries } from "../data";

async function Deliveries() {
  const rows = await farmerDeliveries();
  if (rows.length === 0) return <p>Belum ada setoran.</p>;
  const total = rows.reduce((sum, d) => sum + Math.round((d.grams * d.pricePerKg) / 1000), 0);
  return (
    <>
      <p className="text-muted">
        {rows.length} setoran, total <span className="font-semibold text-ink">{formatRupiah(total)}</span>.
      </p>
      <ul className="flex flex-col gap-md">
        {rows.map((d) => (
          <li key={d.id} className="flex flex-col gap-xs rounded-lg border border-border bg-surface p-md">
            <div className="flex items-baseline justify-between gap-sm">
              <span className="font-bold">{formatDate(d.date)}</span>
              <span className="font-bold tabular-nums">{formatRupiah(Math.round((d.grams * d.pricePerKg) / 1000))}</span>
            </div>
            <p className="tabular-nums text-muted">
              {formatKg(d.grams)} × {formatRupiah(d.pricePerKg)}/kg{d.plot && ` · ${d.plot}`}
            </p>
            {d.lot && (
              <p
                className={`self-start rounded-full px-sm text-small font-semibold ${
                  d.lot.market === "eu" ? "bg-primary-soft text-primary" : "bg-background text-muted"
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
    <section className="flex flex-col gap-lg">
      <h1 className="text-farmer-title">Setoran</h1>
      <Suspense fallback={<p className="text-muted">Memuat setoran...</p>}>
        <Deliveries />
      </Suspense>
    </section>
  );
}
