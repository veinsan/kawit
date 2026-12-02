"use client";

import { useActionState } from "react";

export type DeleteState = { error?: string } | null;

type Props = {
  action: (state: DeleteState, formData: FormData) => Promise<DeleteState>;
  id: string;
  label: string;
  confirmText: string;
  className: string;
};

// Asks before deleting, so one stray click on the shared demo account cannot remove data.
export function DeleteButton({ action, id, label, confirmText, className }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(confirmText)) event.preventDefault();
      }}
      className="flex flex-col items-start gap-1"
    >
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className={`${className} disabled:opacity-60`}>
        {pending ? "Menghapus..." : label}
      </button>
      {state?.error && (
        <p role="alert" className="text-body-2-semibold text-text-primary">
          {state.error}
        </p>
      )}
    </form>
  );
}
