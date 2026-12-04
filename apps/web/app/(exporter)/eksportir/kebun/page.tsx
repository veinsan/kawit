import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { ListFilter } from "@/components/list-filter";
import { PlusIcon } from "@/components/icons";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { matchesQuery, parseListQuery } from "@/lib/list-query";
import { formatHa } from "@/lib/format";
import { plotList } from "./data";
import { buttonClass } from "@/lib/ui";
import { Loading } from "@/components/skeleton";
import { PlotThumb } from "@/components/plot-thumb";
import { referenceUrls } from "@/lib/reference";
import { plotPositions } from "../data";

// Most urgent first: plots that need action lead the list; the sort is stable, so labels stay ordered.
const SEVERITY: Record<PlotStatus, number> = { MERAH: 0, BIRU: 1, KUNING: 2, HIJAU: 3 };
const severity = (s: PlotStatus | undefined) => (s ? SEVERITY[s] : 4);

async function PlotTable({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [all, query, references, positions] = await Promise.all([plotList(), searchParams.then(parseListQuery), referenceUrls(), plotPositions()]);
  const imagery = references ? { url: references.imagery2024, bounds: references.bounds } : null;
  if (all.length === 0) {
    return <p className="text-text-secondary">Belum ada kebun. Tambahkan kebun atau impor dari halaman Petani.</p>;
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
        <div className="w-full overflow-x-auto [-webkit-overflow-scrolling:touch]">
          <table className="bui-table bui-table-sm min-w-[540px]">
      <thead className="text-body-2-regular text-text-secondary">
        <tr>
          <th className="py-1 font-medium">Kebun</th>
          <th className="py-1 font-medium">Petani</th>
          <th className="py-1 font-medium">Bentuk</th>
          <th className="py-1 text-right! font-medium">Luas dinyatakan</th>
          <th className="py-1 pl-4 font-medium">Status</th>
        </tr>
      </thead>
      <tbody>
        {plots.map((plot) => {
          const status = plot.plot_checks[0]?.status;
          return (
            <tr key={plot.id}>
              <td className="py-2">
                <Link href={`/eksportir/kebun/${plot.id}`} className="flex items-center gap-3 font-semibold text-accent-700 underline-offset-4 hover:underline">
                  <PlotThumb imagery={imagery} position={positions.get(plot.id)} status={status} />
                  {plot.label}
                </Link>
              </td>
              <td className="py-2">{plot.farmers?.name}</td>
              <td className="py-2">{plot.is_polygon ? "Poligon" : "Titik"}</td>
              <td className="py-2 text-right tabular-nums">{formatHa(plot.declared_area_ha)}</td>
              <td className="py-2 pl-4">
                {status ? <StatusBadge status={status} /> : <span className="text-text-secondary">Belum dicek</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
        </div>
      )}
    </>
  );
}

export default function KebunPage({ searchParams }: PageProps<"/eksportir/kebun">) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-1-semibold">Kebun</h1>
          <p className="text-text-secondary">Status berasal dari cek terakhir tiap kebun terhadap data hutan.</p>
        </div>
        <Link
          href="/eksportir/kebun/baru"
          className={buttonClass("primary")}
        >
          <PlusIcon size={18} /> Tambah kebun
        </Link>
      </div>
      <section className="card flex flex-col gap-4 p-4">
        <Suspense fallback={<Loading label="Memuat kebun..." kind="list" />}>
          <PlotTable searchParams={searchParams} />
        </Suspense>
      </section>
    </section>
  );
}
