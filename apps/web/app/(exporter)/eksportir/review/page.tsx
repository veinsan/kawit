import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/status-badge";
import { DECISION_LABEL } from "@/lib/evidence";
import { formatDate } from "@/lib/format";
import { reviewQueue, type QueueItem } from "./data";

function QueueTable({ items, empty }: { items: QueueItem[]; empty: string }) {
  if (items.length === 0) return <p className="text-muted">{empty}</p>;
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

async function Queue() {
  const items = await reviewQueue();
  // Field verification keeps a plot open: it is still not allowed into EU lots.
  const open = items.filter((i) => i.decision === null || i.decision === "verifikasi_lapangan");
  const decided = items.filter((i) => i.decision !== null && i.decision !== "verifikasi_lapangan");
  return (
    <>
      <section className="flex flex-col gap-sm rounded-md border border-border bg-surface p-md">
        <h2 className="text-h2">
          Perlu keputusan <span className="tabular-nums text-muted">({open.length})</span>
        </h2>
        <QueueTable items={open} empty="Semua kebun yang ditandai sudah diputuskan." />
      </section>
      <details className="rounded-md border border-border bg-surface p-md">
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

export default function ReviewPage() {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="text-h1">Review</h1>
        <p className="text-muted">
          Kebun berstatus KUNING, MERAH, atau BIRU perlu keputusan manusia sebelum setorannya boleh masuk lot Eropa.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Memuat antrean...</p>}>
        <Queue />
      </Suspense>
    </section>
  );
}
