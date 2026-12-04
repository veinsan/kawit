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
  if (requests.length === 0) return <p>Belum ada pesan dari eksportir.</p>;
  return (
    <ul className="flex flex-col gap-4">
      {requests.map((r) => (
        <li key={r.id} className="flex flex-col gap-2 card p-6">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-bold">{r.plot}</span>
            <span className="text-body-2-regular text-text-secondary">{formatDate(r.createdAt)}</span>
          </div>
          {r.status === "terkirim" && (
            <Suspense fallback={null}>
              <PlainMessage requestId={r.id} />
            </Suspense>
          )}
          <p className="whitespace-pre-line">{r.message}</p>
          <p className={r.status === "terkirim" ? "font-semibold text-status-kuning" : "font-semibold text-accent-700"}>
            {REQUEST_STATUS[r.status] ?? r.status}
          </p>
          {r.status === "terkirim" && (
            <Link
              href={`/petani/kebunku/${r.plotId}?permintaan=${r.id}`}
              className={buttonClass("primary", "medium", "text-title-3-semibold h-14 rounded-2xl")}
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
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1 pt-2">
        <h1 className="text-display-4-semibold">Pesan</h1>
        <p className="text-text-secondary">Permintaan bukti dan kabar terbaru dari eksportir.</p>
      </header>
      {/* RLS limits Realtime to this farmer's own requests. */}
      <LiveRefresh channel="farmer-requests" sources={[{ table: "evidence_requests" }]} notice="Ada pesan baru dari eksportir." />
      <Suspense fallback={<Loading label="Memuat pesan..." kind="list" />}>
        <Requests />
      </Suspense>
    </section>
  );
}
