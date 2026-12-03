import Link from "next/link";
import { Suspense } from "react";
import { LiveRefresh } from "@/components/live-refresh";
import { aiText } from "@/lib/ai";
import { REQUEST_STATUS } from "@/lib/farmer";
import { formatDate } from "@/lib/format";
import { farmerRequests } from "../data";
import { buttonClass } from "@/lib/ui";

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
      <header className="relative isolate flex flex-col gap-1 overflow-hidden rounded-3xl border border-accent-gold/30 bg-gradient-to-br from-accent-900 via-accent-800 to-accent-700 p-6 text-text-white shadow-[0_20px_50px_-24px_rgba(4,20,15,0.5)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 -bottom-4 -z-10 font-[family-name:var(--font-aksara)] text-[80px] leading-none text-accent-gold/[0.09] select-none"
        >
          ᮊᮝᮤᮒ᮪
        </span>
        <h1 className="text-title-1-bold text-text-white">Pesan</h1>
        <p className="text-text-white/80">Permintaan bukti dan kabar terbaru dari eksportir.</p>
      </header>
      {/* RLS limits Realtime to this farmer's own requests. */}
      <LiveRefresh channel="farmer-requests" sources={[{ table: "evidence_requests" }]} notice="Ada pesan baru dari eksportir." />
      <Suspense fallback={<p className="text-text-secondary">Memuat pesan...</p>}>
        <Requests />
      </Suspense>
    </section>
  );
}
