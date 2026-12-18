import { Suspense } from "react";
import { exporterConsents } from "../data";
import { ConsentCard } from "./consent-card";
import { Loading } from "@/components/skeleton";

async function Exporters() {
  const exporters = await exporterConsents();
  if (exporters.length === 0) return <p>Belum ada eksportir.</p>;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {exporters.map((e) => (
        <ConsentCard key={e.id} exporter={e} />
      ))}
    </div>
  );
}

export default function IzinPage() {
  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-col gap-1 border-b border-separator-border pt-2 pb-4">
        <h1 className="text-display-4-semibold">Izin Data</h1>
        <p className="text-body-regular text-text-secondary">Bapak dan Ibu yang memilih eksportir mana yang boleh melihat data kebun.</p>
      </header>
      <Suspense fallback={<Loading label="Memuat izin..." kind="list" />}>
        <Exporters />
      </Suspense>
    </section>
  );
}
