import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { pageMetadata } from "@/lib/site";
import { DemoButtons, EmailForm } from "./sign-in-forms";

export const metadata: Metadata = pageMetadata(
  "Masuk · Kawit",
  "Masuk ke demo Kawit sebagai eksportir, petani, atau pembeli dengan satu klik, atau masuk dengan email.",
);

export default function MasukPage() {
  return (
    <main className="relative flex flex-1 items-stretch p-sm sm:p-md">
      <div className="mx-auto grid w-full max-w-[1200px] flex-1 gap-md lg:grid-cols-[1.1fr_1fr]">
        <section aria-hidden="true" className="relative hidden overflow-hidden rounded-xl lg:block">
          <Image src="/assets/hero-landscape.webp" alt="" fill priority sizes="55vw" className="animate-unveil object-cover object-bottom" />
          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-surface/70 to-transparent" />
          <div className="relative flex h-full flex-col justify-between p-xl">
            <p className="animate-rise max-w-[16ch] font-display text-display font-semibold text-ink">Setiap biji punya asal-usulnya.</p>
            <p className="liquid glass animate-condense max-w-[34ch] rounded-lg p-md text-small text-ink [--i:1]">
              <span className="font-aksara text-[1.125rem] text-accent-gold">ᮊᮝᮤᮒ᮪ </span>
              Unggal siki aya kawitna. Kopi naungan di lahan Perhutani tidak otomatis ditolak; Kawit memberinya jalur bukti.
            </p>
          </div>
        </section>

        <section className="flex flex-col justify-center gap-lg py-lg sm:px-lg">
          <div className="flex items-center justify-between gap-sm">
            <Link href="/" aria-label="Kawit, ke beranda">
              <Logo />
            </Link>
            <Link href="/" className="btn btn-ghost [--btn-h:40px]">
              <ArrowLeftIcon size={18} /> Beranda
            </Link>
          </div>

          <div className="animate-rise flex flex-col gap-xs">
            <h1 className="font-display text-display font-semibold">Masuk ke Kawit</h1>
            <p className="text-muted">Pilih akun demo untuk mencoba tanpa daftar. Semua nama dan kebun adalah Data contoh.</p>
          </div>

          <section id="demo" aria-labelledby="demo-title" className="animate-rise flex flex-col gap-sm [--i:1]">
            <h2 id="demo-title" className="sr-only">
              Akun demo
            </h2>
            <DemoButtons />
          </section>

          <div className="flex items-center gap-md text-small text-muted" role="separator">
            <span className="h-px flex-1 bg-border" />
            atau masuk dengan email
            <span className="h-px flex-1 bg-border" />
          </div>

          <section aria-labelledby="email-title" className="card animate-rise flex flex-col gap-md p-lg [--i:2]">
            <h2 id="email-title" className="sr-only">
              Masuk dengan email
            </h2>
            <EmailForm />
          </section>
        </section>
      </div>
    </main>
  );
}
