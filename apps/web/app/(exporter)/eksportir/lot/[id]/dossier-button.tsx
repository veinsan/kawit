"use client";

import { useActionState } from "react";
import { createDossier } from "../actions";

export function DossierButton({ lotId, disabled }: { lotId: string; disabled: boolean }) {
  const [state, action, pending] = useActionState(createDossier.bind(null, lotId), null);
  return (
    <form action={action} className="flex flex-col gap-xs">
      <button
        disabled={pending || disabled}
        className="min-h-[40px] self-start rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
      >
        {pending ? "Menyusun dossier..." : "Buat dossier"}
      </button>
      {state?.error && (
        <p role="alert" className="text-small font-semibold text-ink">
          {state.error}
        </p>
      )}
    </form>
  );
}
