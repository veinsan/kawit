"use client";

import { useActionState } from "react";
import { requestEvidence } from "../actions";

export function RequestForm({ plotId, template }: { plotId: string; template: string }) {
  const [state, action, pending] = useActionState(requestEvidence, null);
  return (
    <form action={action} className="flex flex-col gap-sm">
      <h2 className="text-h2">Minta bukti ke petani</h2>
      <input type="hidden" name="plot_id" value={plotId} />
      <label className="flex flex-col gap-xs text-small font-medium">
        Pesan untuk petani
        <textarea
          name="message"
          defaultValue={template}
          rows={6}
          maxLength={1000}
          className="rounded-md border border-border bg-surface p-sm font-normal"
        />
      </label>
      <button
        disabled={pending}
        className="min-h-[40px] rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
      >
        {pending ? "Mengirim..." : "Minta bukti ke petani"}
      </button>
      {state?.error && (
        <p role="alert" className="text-small font-semibold text-ink">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <div role="status" className="flex flex-col gap-xs text-small">
          <p className="font-semibold">{state.ok}</p>
          {state.whatsapp && (
            <a href={state.whatsapp} target="_blank" rel="noopener" className="font-semibold text-primary underline">
              Kirim juga lewat WhatsApp
            </a>
          )}
        </div>
      )}
    </form>
  );
}
