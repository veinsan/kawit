import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { pageMetadata } from "@/lib/site";
import { DemoButtons, EmailForm } from "./sign-in-forms";

export const metadata: Metadata = pageMetadata(
  "Masuk · Kawit",
  "Masuk ke demo Kawit sebagai eksportir, petani, atau pembeli dengan satu klik, atau masuk dengan email.",
);

export default function MasukPage() {
  return (
    <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-lg p-md">
      <Logo />
      <section className="flex flex-col gap-sm rounded-md border border-border bg-surface p-md">
        <h1 className="text-h2">Coba akun demo</h1>
        <p className="text-small text-muted">Satu klik, tanpa daftar. Semua nama dan kebun adalah Data contoh.</p>
        <DemoButtons />
      </section>
      <section className="flex flex-col gap-sm rounded-md border border-border bg-surface p-md">
        <h2 className="text-h2">Masuk dengan email</h2>
        <EmailForm />
      </section>
    </main>
  );
}
