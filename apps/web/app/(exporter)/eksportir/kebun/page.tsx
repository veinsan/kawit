import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/status-badge";
import { plotList } from "./data";

function hectares(value: number | null): string {
  return value === null ? "–" : `${value.toLocaleString("id-ID", { minimumFractionDigits: 4, maximumFractionDigits: 4 })} ha`;
}

async function PlotTable() {
  const plots = await plotList();
  if (plots.length === 0) {
    return <p className="text-muted">Belum ada kebun. Tambahkan kebun atau impor dari halaman Petani.</p>;
  }
  return (
    <table className="w-full text-left">
      <thead className="text-small text-muted">
        <tr>
          <th className="py-xs font-medium">Kebun</th>
          <th className="py-xs font-medium">Petani</th>
          <th className="py-xs font-medium">Bentuk</th>
          <th className="py-xs text-right font-medium">Luas dinyatakan</th>
          <th className="py-xs pl-md font-medium">Status</th>
        </tr>
      </thead>
      <tbody>
        {plots.map((plot) => {
          const status = plot.plot_checks[0]?.status;
          return (
            <tr key={plot.id} className="border-t border-border">
              <td className="py-sm">
                <Link href={`/eksportir/kebun/${plot.id}`} className="font-semibold text-primary underline">
                  {plot.label}
                </Link>
              </td>
              <td className="py-sm">{plot.farmers?.name}</td>
              <td className="py-sm">{plot.is_polygon ? "Poligon" : "Titik"}</td>
              <td className="py-sm text-right tabular-nums">{hectares(plot.declared_area_ha)}</td>
              <td className="py-sm pl-md">
                {status ? <StatusBadge status={status} /> : <span className="text-muted">Belum dicek</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function KebunPage() {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="text-h1">Kebun</h1>
          <p className="text-muted">Status berasal dari cek terakhir tiap kebun terhadap data hutan.</p>
        </div>
        <Link
          href="/eksportir/kebun/baru"
          className="min-h-[40px] rounded-md bg-primary px-md py-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Tambah kebun
        </Link>
      </div>
      <section className="rounded-md border border-border bg-surface p-md">
        <Suspense fallback={<p className="text-muted">Memuat kebun...</p>}>
          <PlotTable />
        </Suspense>
      </section>
    </section>
  );
}
