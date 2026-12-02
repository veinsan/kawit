"use client";

import { useActionState } from "react";
import { createDossier } from "../actions";
import { buttonClass } from "@/lib/ui";

export function DossierButton({ lotId, disabled }: { lotId: string; disabled: boolean }) {
  const [state, action, pending] = useActionState(createDossier.bind(null, lotId), null);
  return (
    <form action={action} className="flex flex-col gap-1">
      <button
        disabled={pending || disabled}
        className={buttonClass("primary", "medium", "self-start")}
      >
        {pending ? "Menyusun dossier..." : "Buat dossier"}
      </button>
      {state?.error && (
        <p role="alert" className="text-body-2-semibold text-text-primary">
          {state.error}
        </p>
      )}
    </form>
  );
}
