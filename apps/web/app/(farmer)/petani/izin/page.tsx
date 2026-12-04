import { Suspense } from "react";
import { exporterConsents } from "../data";
import { ConsentCard } from "./consent-card";
import { Loading } from "@/components/skeleton";

async function Exporters() {
  const exporters = await exporterConsents();
  if (exporters.length === 0) return <p>Belum ada eksportir.</p>;
  return exporters.map((e) => <ConsentCard key={e.id} exporter={e} />);
}

export default function IzinPage() {
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1.5 pt-2">
        <h1 className="text-display-4-semibold">Izin Data</h1>
        <p className="text-text-secondary">Bapak dan Ibu yang memutuskan eksportir mana yang boleh melihat data kebun.</p>
      </header>
      <Suspense fallback={<Loading label="Memuat izin..." kind="list" />}>
        <Exporters />
      </Suspense>
    </section>
  );
}
