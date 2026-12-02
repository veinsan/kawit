"use client";

import { useActionState } from "react";
import { requestEvidence } from "../actions";
import { buttonClass, fieldClass } from "@/lib/ui";
import { cx } from "@/utils/cx";

export function RequestForm({ plotId, template }: { plotId: string; template: string }) {
  const [state, action, pending] = useActionState(requestEvidence, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <h2 className="text-title-3-semibold">Minta bukti ke petani</h2>
      <input type="hidden" name="plot_id" value={plotId} />
      <label className="flex flex-col gap-1 text-body-2-medium">
        Pesan untuk petani
        <textarea
          name="message"
          defaultValue={template}
          rows={6}
          maxLength={1000}
          className={cx(fieldClass, "p-2")}
        />
      </label>
      <button
        disabled={pending}
        className={buttonClass("primary")}
      >
        {pending ? "Mengirim..." : "Minta bukti ke petani"}
      </button>
      {state?.error && (
        <p role="alert" className="text-body-2-semibold text-text-primary">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <div role="status" className="flex flex-col gap-1 text-body-2-regular">
          <p className="font-semibold">{state.ok}</p>
          {state.whatsapp && (
            <a href={state.whatsapp} target="_blank" rel="noopener" className="font-semibold text-accent-700 underline">
              Kirim juga lewat WhatsApp
            </a>
          )}
        </div>
      )}
    </form>
  );
}
