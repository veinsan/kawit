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
    <table className="w-full text-left">
      <thead className="text-small text-muted">
        <tr>
          <th className="py-xs font-medium">Kebun</th>
          <th className="py-xs font-medium">Petani</th>
          <th className="py-xs font-medium">Kelompok</th>
          <th className="py-xs font-medium">Status</th>
          <th className="py-xs font-medium">Dicek</th>
          <th className="py-xs font-medium">Keputusan</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} className="border-t border-border">
            <td className="py-sm">
              <Link href={`/eksportir/review/${item.id}`} className="font-semibold text-primary underline">
                {item.label}
              </Link>
            </td>
            <td className="py-sm">{item.farmer}</td>
            <td className="py-sm text-small text-muted">{item.group}</td>
            <td className="py-sm">
              <StatusBadge status={item.status} />
            </td>
            <td className="py-sm text-small tabular-nums text-muted">{formatDate(item.checkedAt)}</td>
            <td className="py-sm text-small">{item.decision ? DECISION_LABEL[item.decision] : "Belum"}</td>
          </tr>
        ))}
      </tbody>
    </table>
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
      <section className="flex flex-col gap-md card p-md">
        <h2 className="text-h2">
          Perlu keputusan <span className="tabular-nums text-muted">({open.length})</span>
        </h2>
        <ListFilter path="/eksportir/review" query={query} counts={counts} total={all.filter(isOpen).length} placeholder="Cari kebun, petani, kelompok" />
        <QueueTable items={open} empty={filtered ? "Tidak ada kebun yang cocok dengan saringan ini." : "Semua kebun yang ditandai sudah diputuskan."} />
      </section>
      <details className="card p-md">
        <summary className="cursor-pointer text-h2">
          Sudah diputuskan <span className="tabular-nums text-muted">({decided.length})</span>
        </summary>
        <div className="mt-sm">
          <QueueTable items={decided} empty="Belum ada keputusan." />
        </div>
      </details>
    </>
  );
}

export default function ReviewPage({ searchParams }: PageProps<"/eksportir/review">) {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="text-h1">Review</h1>
        <p className="text-muted">
          Kebun berstatus KUNING, MERAH, atau BIRU perlu keputusan manusia sebelum setorannya boleh masuk lot Eropa.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Memuat antrean...</p>}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
