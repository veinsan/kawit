"use client";

import { useState, useTransition } from "react";
import { type ConsentState, grantConsent, revokeConsent } from "./actions";

const button = "flex min-h-[56px] w-full items-center justify-center rounded-lg px-md font-semibold disabled:opacity-50";

export function ConsentCard({ exporter }: { exporter: { id: string; name: string; active: boolean; since: string | null } }) {
  const [confirming, setConfirming] = useState(false);
  const [state, setState] = useState<ConsentState>(null);
  const [pending, start] = useTransition();

  const run = (action: (id: string) => Promise<ConsentState>) =>
    start(async () => {
      setState(await action(exporter.id));
      setConfirming(false);
    });

  return (
    <article className="flex flex-col gap-md rounded-lg border border-border bg-surface p-lg">
      <div className="flex flex-col gap-xs">
        <h2 className="text-farmer-title">{exporter.name}</h2>
        <p className={exporter.active ? "font-semibold text-primary" : "text-muted"}>
          {exporter.active ? "Boleh melihat data kebun" : "Tidak boleh melihat data kebun"}
        </p>
      </div>
      {exporter.active && !confirming && (
        <button type="button" onClick={() => setConfirming(true)} className={`${button} border border-status-merah bg-surface text-status-merah`}>
          Cabut izin
        </button>
      )}
      {exporter.active && confirming && (
        <div className="flex flex-col gap-sm">
          <p>
            Eksportir ini tidak bisa lagi melihat kebun, nomor HP, dan foto Bapak atau Ibu. Kopi dari kebun ini tidak bisa masuk
            lot Eropa eksportir ini.
          </p>
          <button type="button" disabled={pending} onClick={() => run(revokeConsent)} className={`${button} bg-status-merah text-on-primary`}>
            Ya, cabut izin
          </button>
          <button type="button" onClick={() => setConfirming(false)} className={`${button} border border-border bg-surface text-ink`}>
            Batal
          </button>
        </div>
      )}
      {!exporter.active && (
        <button type="button" disabled={pending} onClick={() => run(grantConsent)} className={`${button} bg-primary text-on-primary`}>
          Izinkan
        </button>
      )}
      {state && (
        <p role={state.error ? "alert" : "status"} className="font-semibold">
          {state.error ?? state.ok}
        </p>
      )}
    </article>
  );
}
