"use client";

import { useActionState } from "react";
import { DECISIONS } from "@/lib/evidence";
import { recordDecision } from "../actions";
import { buttonClass, fieldClass } from "@/lib/ui";
import { cx } from "@/utils/cx";

export function DecisionForm({ plotId, checkId }: { plotId: string; checkId: string }) {
  const [state, action, pending] = useActionState(recordDecision, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="plot_id" value={plotId} />
      <input type="hidden" name="check_id" value={checkId} />
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-title-3-semibold">Keputusan</legend>
        {DECISIONS.map((d) => (
          <label
            key={d.value}
            className="flex cursor-pointer items-start gap-2 rounded-3xl border border-separator-border p-2 has-[:checked]:border-accent-600 has-[:checked]:bg-accent-50"
          >
            <input type="radio" name="decision" value={d.value} required className="mt-1 size-4 accent-accent-600" />
            <span className="flex flex-col">
              <span className="font-semibold">{d.label}</span>
              <span className="text-body-2-regular text-text-secondary">{d.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1 text-body-2-medium">
        Alasan
        <textarea
          name="reason"
          required
          minLength={10}
          rows={3}
          placeholder="Contoh: perjanjian LMDH nomor ... ada, foto menunjukkan kopi di bawah naungan."
          className={cx(fieldClass, "p-2")}
        />
      </label>
      <button
        disabled={pending}
        className={buttonClass("primary")}
      >
        {pending ? "Menyimpan..." : "Simpan keputusan"}
      </button>
      {state && (
        <p role={state.error ? "alert" : "status"} className="text-body-2-semibold text-text-primary">
          {state.error ?? state.ok}
        </p>
      )}
    </form>
  );
}
