"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Errors caught by this boundary never reach Sentry on their own, so they are sent here.
// Sentry stays off without a DSN.
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main className="mx-auto flex w-full max-w-[480px] flex-col gap-md p-md py-xl">
      <h1 className="text-h1">Halaman ini gagal dimuat</h1>
      <p className="text-muted">
        Data yang sudah tersimpan tidak hilang. Coba muat ulang. Kalau masih gagal, server Kawit mungkin sedang sibuk, jadi
        coba lagi beberapa menit lagi.
      </p>
      {digest && <p className="text-small text-muted">Kode galat: {digest}</p>}
      <button
        type="button"
        onClick={() => retry()}
        className="inline-flex min-h-[44px] w-fit items-center rounded-md bg-primary px-md font-semibold text-on-primary hover:bg-primary-hover"
      >
        Muat ulang
      </button>
    </main>
  );
}
