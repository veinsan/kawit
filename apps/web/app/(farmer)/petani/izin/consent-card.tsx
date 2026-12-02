"use client";

import { useState, useTransition } from "react";
import { type ConsentState, grantConsent, revokeConsent } from "./actions";

const button = "btn w-full text-farmer-body [--btn-h:56px]";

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
    <article className="flex flex-col gap-md card p-lg">
      <div className="flex flex-col gap-xs">
        <h2 className="text-farmer-title">{exporter.name}</h2>
        <p className={exporter.active ? "font-semibold text-primary" : "text-muted"}>
          {exporter.active ? "Boleh melihat data kebun" : "Tidak boleh melihat data kebun"}
        </p>
      </div>
      {exporter.active && !confirming && (
        <button type="button" onClick={() => setConfirming(true)} className={`${button} bg-surface/80 text-status-merah shadow-[inset_0_0_0_1.5px_var(--color-status-merah)]`}>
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
          <button type="button" onClick={() => setConfirming(false)} className={`${button} btn-secondary`}>
            Batal
          </button>
        </div>
      )}
      {!exporter.active && (
        <button type="button" disabled={pending} onClick={() => run(grantConsent)} className={`${button} btn-primary`}>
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
