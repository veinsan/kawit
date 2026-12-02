import { Suspense } from "react";
import { exporterConsents } from "../data";
import { ConsentCard } from "./consent-card";

async function Exporters() {
  const exporters = await exporterConsents();
  if (exporters.length === 0) return <p>Belum ada eksportir.</p>;
  return exporters.map((e) => <ConsentCard key={e.id} exporter={e} />);
}

export default function IzinPage() {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-title-1-bold">Izin Data</h1>
        <p className="text-text-secondary">Bapak dan Ibu yang memutuskan eksportir mana yang boleh melihat data kebun.</p>
      </div>
      <Suspense fallback={<p className="text-text-secondary">Memuat izin...</p>}>
        <Exporters />
      </Suspense>
    </section>
  );
}
