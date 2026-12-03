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
      <header className="relative isolate flex flex-col gap-1.5 overflow-hidden rounded-3xl border border-accent-gold/30 bg-gradient-to-br from-accent-900 via-accent-800 to-accent-700 p-6 text-text-white shadow-[0_20px_50px_-24px_rgba(4,20,15,0.5)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 -bottom-4 -z-10 font-[family-name:var(--font-aksara)] text-[80px] leading-none text-accent-gold/[0.09] select-none"
        >
          ᮊᮝᮤᮒ᮪
        </span>
        <h1 className="text-title-1-bold text-text-white">Izin Data</h1>
        <p className="text-text-white/80">Bapak dan Ibu yang memutuskan eksportir mana yang boleh melihat data kebun.</p>
      </header>
      <Suspense fallback={<p className="text-text-secondary">Memuat izin...</p>}>
        <Exporters />
      </Suspense>
    </section>
  );
}
