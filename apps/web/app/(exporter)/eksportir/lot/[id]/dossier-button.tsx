"use client";

import { useActionState } from "react";
import { createDossier } from "../actions";

export function DossierButton({ lotId, disabled }: { lotId: string; disabled: boolean }) {
  const [state, action, pending] = useActionState(createDossier.bind(null, lotId), null);
  return (
    <form action={action} className="flex flex-col gap-xs">
      <button
        disabled={pending || disabled}
        className="btn btn-primary self-start"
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
