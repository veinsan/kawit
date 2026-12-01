"use client";

import { useActionState } from "react";
import { DECISIONS } from "@/lib/evidence";
import { recordDecision } from "../actions";

export function DecisionForm({ plotId, checkId }: { plotId: string; checkId: string }) {
  const [state, action, pending] = useActionState(recordDecision, null);
  return (
    <form action={action} className="flex flex-col gap-sm">
      <input type="hidden" name="plot_id" value={plotId} />
      <input type="hidden" name="check_id" value={checkId} />
      <fieldset className="flex flex-col gap-xs">
        <legend className="mb-xs text-h2">Keputusan</legend>
        {DECISIONS.map((d) => (
          <label
            key={d.value}
            className="flex cursor-pointer items-start gap-sm rounded-md border border-border p-sm has-[:checked]:border-primary has-[:checked]:bg-primary-soft"
          >
            <input type="radio" name="decision" value={d.value} required className="mt-xs size-4 accent-primary" />
            <span className="flex flex-col">
              <span className="font-semibold">{d.label}</span>
              <span className="text-small text-muted">{d.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-xs text-small font-medium">
        Alasan
        <textarea
          name="reason"
          required
          minLength={10}
          rows={3}
          placeholder="Contoh: perjanjian LMDH nomor ... ada, foto menunjukkan kopi di bawah naungan."
          className="rounded-md border border-border bg-surface p-sm"
        />
      </label>
      <button
        disabled={pending}
        className="min-h-[44px] rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
      >
        {pending ? "Menyimpan..." : "Simpan keputusan"}
      </button>
      {state && (
        <p role={state.error ? "alert" : "status"} className="text-small font-semibold text-ink">
          {state.error ?? state.ok}
        </p>
      )}
    </form>
  );
}
