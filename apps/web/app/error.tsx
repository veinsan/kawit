"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { buttonClass } from "@/lib/ui";

// Errors caught by this boundary never reach Sentry on their own, so they are sent here.
// Sentry stays off without a DSN.
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-4 p-4 py-10">
      <h1 className="text-title-1-semibold">Halaman ini gagal dimuat</h1>
      <p className="text-text-secondary">
        Data yang sudah tersimpan tidak hilang. Coba muat ulang. Kalau masih gagal, server Kawit mungkin sedang sibuk, jadi
        coba lagi beberapa menit lagi.
      </p>
      {digest && <p className="text-body-2-regular text-text-secondary">Kode galat: {digest}</p>}
      <button
        type="button"
        onClick={() => retry()}
        className={buttonClass("primary", "medium", "w-fit")}
      >
        Muat ulang
      </button>
    </main>
  );
}
