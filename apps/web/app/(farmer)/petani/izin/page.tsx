import { Suspense } from "react";
import { signOut } from "@/app/(public)/masuk/actions";
import { exporterConsents } from "../data";
import { ConsentCard } from "./consent-card";

async function Exporters() {
  const exporters = await exporterConsents();
  if (exporters.length === 0) return <p>Belum ada eksportir.</p>;
  return exporters.map((e) => <ConsentCard key={e.id} exporter={e} />);
}

export default function IzinPage() {
  return (
    <section className="flex flex-col gap-lg">
      <div className="flex flex-col gap-sm">
        <h1 className="text-farmer-title">Izin Data</h1>
        <p className="text-muted">Bapak dan Ibu yang memutuskan eksportir mana yang boleh melihat data kebun.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Memuat izin...</p>}>
        <Exporters />
      </Suspense>
      <form action={signOut}>
        <button className="min-h-[56px] w-full rounded-lg border border-primary bg-surface font-semibold text-primary">Keluar</button>
      </form>
    </section>
  );
}
