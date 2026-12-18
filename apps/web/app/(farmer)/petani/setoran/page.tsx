import { Suspense } from "react";
import { formatDate, formatKg, formatRupiah } from "@/lib/format";
import { farmerDeliveries } from "../data";

async function Deliveries() {
  const rows = await farmerDeliveries();
  if (rows.length === 0) {
    return (
      <>
        <header className="flex flex-col gap-1 border-b border-separator-border pt-2 pb-4">
          <h1 className="text-display-4-semibold">Setoran</h1>
        </header>
        <p className="rounded-3xl border border-separator-border bg-background-primary-default p-6 text-body-regular text-text-secondary">
          Belum ada setoran kopi.
        </p>
      </>
    );
  }
  const total = rows.reduce((sum, d) => sum + Math.round((d.grams * d.pricePerKg) / 1000), 0);
  return (
    <>
      <header className="flex flex-col gap-1 border-b border-separator-border pt-2 pb-4">
        <h1 className="text-display-4-semibold">Setoran</h1>
        <p className="text-body-regular text-text-secondary tabular-nums">
          {rows.length} kali setoran
        </p>
      </header>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[280px_1fr] md:items-start lg:grid-cols-[320px_1fr]">
        <div className="flex flex-col gap-1 rounded-3xl border border-separator-border bg-background-primary-default p-6 md:sticky md:top-24">
          <span className="text-body-2-regular text-text-secondary">Total diterima</span>
          <span className="text-display-4-semibold tabular-nums text-accent-700">{formatRupiah(total)}</span>
        </div>
        <ul className="divide-y divide-separator-border overflow-hidden rounded-3xl border border-separator-border bg-background-primary-default">
        {rows.map((d) => (
          <li key={d.id} className="flex flex-col gap-2 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-body-semibold text-text-primary">{formatDate(d.date)}</span>
              <span className="text-title-3-semibold tabular-nums text-accent-700">
                {formatRupiah(Math.round((d.grams * d.pricePerKg) / 1000))}
              </span>
            </div>
            <p className="text-body-2-regular tabular-nums text-text-secondary">
              {formatKg(d.grams)} × {formatRupiah(d.pricePerKg)}/kg{d.plot && ` · ${d.plot}`}
            </p>
            {d.lot && (
              <p
                className={`self-start rounded-full px-3 py-0.5 text-caption-1-semibold ${
                  d.lot.market === "eu" ? "bg-accent-50 text-accent-700" : "bg-background-secondary-default text-text-secondary"
                }`}
              >
                {d.lot.market === "eu" ? `Masuk lot Eropa ${d.lot.code}` : `Lot reguler ${d.lot.code}`}
              </p>
            )}
          </li>
        ))}
        </ul>
      </div>
    </>
  );
}

export default function SetoranPage() {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<h1 className="text-title-1-bold">Setoran</h1>}>
        <Deliveries />
      </Suspense>
    </section>
  );
}
