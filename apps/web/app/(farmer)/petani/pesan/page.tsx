import Link from "next/link";
import { Suspense } from "react";
import { LiveRefresh } from "@/components/live-refresh";
import { aiText } from "@/lib/ai";
import { REQUEST_STATUS } from "@/lib/farmer";
import { formatDate } from "@/lib/format";
import { farmerRequests } from "../data";

// The plain-language explanation for the farmer (A-01), or the checklist template.
async function PlainMessage({ requestId }: { requestId: string }) {
  const plain = await aiText(`/ai/farmer-message/${requestId}`);
  if (!plain) return null;
  return <p className="rounded-lg bg-background p-sm">{plain.text}</p>;
}

async function Requests() {
  const requests = await farmerRequests();
  if (requests.length === 0) return <p>Belum ada pesan dari eksportir.</p>;
  return (
    <ul className="flex flex-col gap-md">
      {requests.map((r) => (
        <li key={r.id} className="flex flex-col gap-sm rounded-lg border border-border bg-surface p-lg">
          <div className="flex items-baseline justify-between gap-sm">
            <span className="font-bold">{r.plot}</span>
            <span className="text-small text-muted">{formatDate(r.createdAt)}</span>
          </div>
          {r.status === "terkirim" && (
            <Suspense fallback={null}>
              <PlainMessage requestId={r.id} />
            </Suspense>
          )}
          <p className="whitespace-pre-line">{r.message}</p>
          <p className={r.status === "terkirim" ? "font-semibold text-status-kuning" : "font-semibold text-primary"}>
            {REQUEST_STATUS[r.status] ?? r.status}
          </p>
          {r.status === "terkirim" && (
            <Link
              href={`/petani/kebunku/${r.plotId}?permintaan=${r.id}`}
              className="flex min-h-[56px] items-center justify-center rounded-lg bg-primary px-md font-semibold text-on-primary"
            >
              Kirim bukti
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function PesanPage() {
  return (
    <section className="flex flex-col gap-lg">
      <h1 className="text-farmer-title">Pesan</h1>
      {/* RLS limits Realtime to this farmer's own requests. */}
      <LiveRefresh channel="farmer-requests" sources={[{ table: "evidence_requests" }]} notice="Ada pesan baru dari eksportir." />
      <Suspense fallback={<p className="text-muted">Memuat pesan...</p>}>
        <Requests />
      </Suspense>
    </section>
  );
}
