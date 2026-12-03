import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { ListFilter } from "@/components/list-filter";
import { StatusBadge, type PlotStatus } from "@/components/status-badge";
import { matchesQuery, parseListQuery } from "@/lib/list-query";
import { DECISION_LABEL } from "@/lib/evidence";
import { formatDate } from "@/lib/format";
import { reviewQueue, type QueueItem } from "./data";

function QueueTable({ items, empty }: { items: QueueItem[]; empty: string }) {
  if (items.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <div className="w-full overflow-x-auto [-webkit-overflow-scrolling:touch]">
      <table className="bui-table bui-table-sm min-w-[600px]">
      <thead className="text-body-2-regular text-text-secondary">
        <tr>
          <th className="py-1 font-medium">Kebun</th>
          <th className="py-1 font-medium">Petani</th>
          <th className="py-1 font-medium">Kelompok</th>
          <th className="py-1 font-medium">Status</th>
          <th className="py-1 font-medium">Dicek</th>
          <th className="py-1 font-medium">Keputusan</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <td className="py-2">
              <Link href={`/eksportir/review/${item.id}`} className="font-semibold text-accent-700 underline">
                {item.label}
              </Link>
            </td>
            <td className="py-2">{item.farmer}</td>
            <td className="py-2 text-body-2-regular text-text-secondary">{item.group}</td>
            <td className="py-2">
              <StatusBadge status={item.status} />
            </td>
            <td className="py-2 text-body-2-regular tabular-nums text-text-secondary">{formatDate(item.checkedAt)}</td>
            <td className="py-2 text-body-2-regular">{item.decision ? DECISION_LABEL[item.decision] : "Belum"}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  );
}

async function Queue({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [all, query] = await Promise.all([reviewQueue(), searchParams.then(parseListQuery)]);
  // Field verification keeps a plot open: it is still not allowed into EU lots.
  const isOpen = (i: QueueItem) => i.decision === null || i.decision === "verifikasi_lapangan";
  const counts: Partial<Record<PlotStatus, number>> = { KUNING: 0, MERAH: 0, BIRU: 0 };
  for (const i of all.filter(isOpen)) counts[i.status] = (counts[i.status] ?? 0) + 1;
  const items = all.filter((i) => matchesQuery(query, i.status, [i.label, i.farmer, i.group]));
  const open = items.filter(isOpen);
  const decided = items.filter((i) => !isOpen(i));
  const filtered = query.status !== null || query.q !== "";
  return (
    <>
      <section className="flex flex-col gap-4 card p-4">
        <h2 className="text-title-3-semibold">
          Perlu keputusan <span className="tabular-nums text-text-secondary">({open.length})</span>
        </h2>
        <ListFilter path="/eksportir/review" query={query} counts={counts} total={all.filter(isOpen).length} placeholder="Cari kebun, petani, kelompok" />
        <QueueTable items={open} empty={filtered ? "Tidak ada kebun yang cocok dengan saringan ini." : "Semua kebun yang ditandai sudah diputuskan."} />
      </section>
      <details className="card p-4">
        <summary className="cursor-pointer text-title-3-semibold">
          Sudah diputuskan <span className="tabular-nums text-text-secondary">({decided.length})</span>
        </summary>
        <div className="mt-2">
          <QueueTable items={decided} empty="Belum ada keputusan." />
        </div>
      </details>
    </>
  );
}

export default function ReviewPage({ searchParams }: PageProps<"/eksportir/review">) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1-semibold">Review</h1>
        <p className="text-text-secondary">
          Kebun berstatus KUNING, MERAH, atau BIRU perlu keputusan manusia sebelum setorannya boleh masuk lot Eropa.
        </p>
      </div>
      <Suspense fallback={<p className="text-text-secondary">Memuat antrean...</p>}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
