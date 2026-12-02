import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { ListFilter } from "@/components/list-filter";
import { PlusIcon } from "@/components/icons";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { matchesQuery, parseListQuery } from "@/lib/list-query";
import { formatHa } from "@/lib/format";
import { plotList } from "./data";

// Most urgent first: plots that need action lead the list; the sort is stable, so labels stay ordered.
const SEVERITY: Record<PlotStatus, number> = { MERAH: 0, BIRU: 1, KUNING: 2, HIJAU: 3 };
const severity = (s: PlotStatus | undefined) => (s ? SEVERITY[s] : 4);

async function PlotTable({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [all, query] = await Promise.all([plotList(), searchParams.then(parseListQuery)]);
  if (all.length === 0) {
    return <p className="text-muted">Belum ada kebun. Tambahkan kebun atau impor dari halaman Petani.</p>;
  }
  const counts: Partial<Record<PlotStatus, number>> = { HIJAU: 0, KUNING: 0, MERAH: 0, BIRU: 0 };
  for (const p of all) {
    const s = p.plot_checks[0]?.status;
    if (s) counts[s] = (counts[s] ?? 0) + 1;
  }
  const plots = all
    .filter((p) => matchesQuery(query, p.plot_checks[0]?.status, [p.label, p.farmers?.name]))
    .sort((a, b) => severity(a.plot_checks[0]?.status) - severity(b.plot_checks[0]?.status));
  return (
    <>
      <ListFilter path="/eksportir/kebun" query={query} counts={counts} total={all.length} placeholder="Cari kebun atau petani" />
      {plots.length === 0 ? (
        <EmptyState>Tidak ada kebun yang cocok dengan saringan ini.</EmptyState>
      ) : (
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
              <td className="py-sm text-right tabular-nums">{formatHa(plot.declared_area_ha)}</td>
              <td className="py-sm pl-md">
                {status ? <StatusBadge status={status} /> : <span className="text-muted">Belum dicek</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
      )}
    </>
  );
}

export default function KebunPage({ searchParams }: PageProps<"/eksportir/kebun">) {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="text-h1">Kebun</h1>
          <p className="text-muted">Status berasal dari cek terakhir tiap kebun terhadap data hutan.</p>
        </div>
        <Link
          href="/eksportir/kebun/baru"
          className="btn btn-primary"
        >
          <PlusIcon size={18} /> Tambah kebun
        </Link>
      </div>
      <section className="card flex flex-col gap-md p-md">
        <Suspense fallback={<p className="text-muted">Memuat kebun...</p>}>
          <PlotTable searchParams={searchParams} />
        </Suspense>
      </section>
    </section>
  );
}
