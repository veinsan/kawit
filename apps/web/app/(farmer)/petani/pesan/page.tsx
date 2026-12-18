import Link from "next/link";
import { Suspense } from "react";
import { LiveRefresh } from "@/components/live-refresh";
import { aiText } from "@/lib/ai";
import { REQUEST_STATUS } from "@/lib/farmer";
import { formatDate } from "@/lib/format";
import { farmerRequests } from "../data";
import { buttonClass } from "@/lib/ui";
import { Loading } from "@/components/skeleton";

// The plain-language explanation for the farmer (A-01), or the checklist template.
async function PlainMessage({ requestId }: { requestId: string }) {
  const plain = await aiText(`/ai/farmer-message/${requestId}`);
  if (!plain) return null;
  return <p className="rounded-2xl border border-accent-700/10 bg-accent-50/70 p-4">{plain.text}</p>;
}

async function Requests() {
  const requests = await farmerRequests();
  if (requests.length === 0) {
    return (
      <p className="rounded-3xl border border-separator-border bg-background-primary-default p-6 text-body-regular text-text-secondary">
        Belum ada pesan dari eksportir.
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {requests.map((r) => (
        <li key={r.id} className="flex flex-col justify-between gap-3 rounded-3xl border border-separator-border bg-background-primary-default p-6">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-title-3-semibold text-text-primary">{r.plot}</span>
            <span className="text-body-2-regular text-text-secondary">{formatDate(r.createdAt)}</span>
          </div>
          {r.status === "terkirim" && (
            <Suspense fallback={null}>
              <PlainMessage requestId={r.id} />
            </Suspense>
          )}
          <p className="whitespace-pre-line text-body-regular text-text-secondary">{r.message}</p>
          <p className={r.status === "terkirim" ? "text-body-2-semibold text-status-kuning" : "text-body-2-semibold text-accent-700"}>
            {REQUEST_STATUS[r.status] ?? r.status}
          </p>
          {r.status === "terkirim" && (
            <Link
              href={`/petani/kebunku/${r.plotId}?permintaan=${r.id}`}
              className={buttonClass("primary", "medium", "h-14 w-full rounded-2xl text-title-3-semibold")}
            >
              Kirim foto bukti
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function PesanPage() {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1 border-b border-separator-border pt-2 pb-4">
        <h1 className="text-display-4-semibold">Pesan</h1>
        <p className="text-body-regular text-text-secondary">Permintaan foto atau catatan dari eksportir.</p>
      </header>
      {/* RLS limits Realtime to this farmer's own requests. */}
      <LiveRefresh channel="farmer-requests" sources={[{ table: "evidence_requests" }]} notice="Ada pesan baru dari eksportir." />
      <Suspense fallback={<Loading label="Memuat pesan..." kind="list" />}>
        <Requests />
      </Suspense>
    </section>
  );
}
