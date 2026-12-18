"use client";

import { useState, useTransition } from "react";
import { buttonClass } from "@/lib/ui";
import { type ConsentState, grantConsent, revokeConsent } from "./actions";

// Farmer actions keep 56 px targets (docs/DESIGN.md) on BoardUI's button recipe.
const button = (variant: "primary" | "secondary" | "danger", extra?: string) => buttonClass(variant, "medium", `h-14 w-full rounded-2xl text-title-3-semibold ${extra ?? ""}`);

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
    <article className="flex flex-col justify-between gap-4 rounded-3xl border border-separator-border bg-background-primary-default p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-title-2-semibold text-text-primary">{exporter.name}</h2>
        <p className={exporter.active ? "text-body-semibold text-accent-700" : "text-body-regular text-text-secondary"}>
          {exporter.active ? "Boleh melihat data kebun" : "Tidak boleh melihat data kebun"}
        </p>
      </div>
      {exporter.active && !confirming && (
        <button type="button" onClick={() => setConfirming(true)} className={button("secondary", "text-status-merah")}>
          Cabut izin
        </button>
      )}
      {exporter.active && confirming && (
        <div className="flex flex-col gap-2">
          <p>
            Kalau izin dicabut, eksportir ini tidak bisa lagi melihat kebun, nomor HP, dan foto Bapak atau Ibu. Kopi dari kebun ini juga tidak bisa masuk
            lot Eropa eksportir ini.
          </p>
          <button type="button" disabled={pending} onClick={() => run(revokeConsent)} className={button("danger")}>
            Ya, cabut izin
          </button>
          <button type="button" onClick={() => setConfirming(false)} className={button("secondary")}>
            Batal
          </button>
        </div>
      )}
      {!exporter.active && (
        <button type="button" disabled={pending} onClick={() => run(grantConsent)} className={button("primary")}>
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
