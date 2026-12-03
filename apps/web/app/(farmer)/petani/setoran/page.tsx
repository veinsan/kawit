import { Suspense } from "react";
import { formatDate, formatKg, formatRupiah } from "@/lib/format";
import { farmerDeliveries } from "../data";

async function Deliveries() {
  const rows = await farmerDeliveries();
  if (rows.length === 0) return <p>Belum ada setoran.</p>;
  const total = rows.reduce((sum, d) => sum + Math.round((d.grams * d.pricePerKg) / 1000), 0);
  return (
    <>
      <header className="relative isolate flex flex-col gap-1 overflow-hidden rounded-3xl border border-accent-gold/30 bg-gradient-to-br from-accent-900 via-accent-800 to-accent-700 p-6 text-text-white shadow-[0_20px_50px_-24px_rgba(4,20,15,0.5)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 -bottom-4 -z-10 font-[family-name:var(--font-aksara)] text-[80px] leading-none text-accent-gold/[0.09] select-none"
        >
          ᮊᮝᮤᮒ᮪
        </span>
        <h1 className="text-title-1-bold text-text-white">Setoran</h1>
        <p className="text-text-white/80 tabular-nums">
          {rows.length} setoran · total <span className="font-semibold text-text-white">{formatRupiah(total)}</span>
        </p>
      </header>
      <ul className="flex flex-col gap-4">
        {rows.map((d) => (
          <li key={d.id} className="card flex flex-col gap-2 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-bold">{formatDate(d.date)}</span>
              <span className="font-bold tabular-nums text-accent-700">{formatRupiah(Math.round((d.grams * d.pricePerKg) / 1000))}</span>
            </div>
            <p className="tabular-nums text-text-secondary">
              {formatKg(d.grams)} × {formatRupiah(d.pricePerKg)}/kg{d.plot && ` · ${d.plot}`}
            </p>
            {d.lot && (
              <p
                className={`self-start rounded-full px-3 py-0.5 text-body-2-semibold ${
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
      <Suspense fallback={<h1 className="text-title-1-bold">Setoran</h1>}>
        <Deliveries />
      </Suspense>
    </section>
  );
}
