import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { pageMetadata } from "@/lib/site";
import { DemoButtons } from "./sign-in-forms";

export const metadata: Metadata = pageMetadata(
  "Masuk · Kawit",
  "Masuk ke demo Kawit sebagai eksportir, petani, atau pembeli dengan satu klik, tanpa daftar dan tanpa kata sandi.",
);

export default function MasukPage() {
  return (
    <main className="grid min-h-screen flex-1 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden min-h-screen flex-col gap-xl overflow-hidden bg-[linear-gradient(180deg,var(--color-mist)_0%,#DCF0E8_60%,var(--color-background)_100%)] px-xl py-lg lg:flex">
        <Link href="/" aria-label="Kawit, ke beranda" className="relative z-10 w-fit">
          <Logo />
        </Link>
        <Image
          src="/assets/jelajah-map.webp"
          alt=""
          width={1536}
          height={864}
          priority
          className="animate-unveil pointer-events-none absolute -bottom-[4%] left-1/2 w-[112%] max-w-none -translate-x-1/2 [mask-image:radial-gradient(ellipse_at_center,black_58%,transparent_76%)] select-none"
        />
        <div className="relative z-10 flex max-w-[34ch] flex-col gap-md pt-lg">
          <p className="animate-rise font-display text-title font-semibold text-ink">Satu peta. Tiga cara melihat kebun.</p>
          <p className="animate-rise max-w-[46ch] text-lead text-ink/80 [--i:1]">
            Eksportir memeriksa kebun dan menyusun lot, petani mengirim bukti dari kebun, pembeli melihat asal kopi dari QR karung.
          </p>
        </div>
      </section>

      <section className="flex min-h-screen flex-col px-md py-lg sm:px-xl">
        <div className="flex items-center justify-between gap-sm lg:justify-end">
          <Link href="/" aria-label="Kawit, ke beranda" className="lg:hidden">
            <Logo />
          </Link>
          <Link href="/" className="btn btn-ghost [--btn-h:40px]">
            <ArrowLeftIcon size={18} /> Beranda
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center gap-lg py-xl">
          <div className="animate-rise flex flex-col gap-xs">
            <h1 className="font-display text-display font-semibold">Lanjut ke demo</h1>
            <p className="text-muted">Pilih peran. Tanpa daftar, tanpa email, tanpa kata sandi.</p>
          </div>
          <div className="animate-rise [--i:1]">
            <DemoButtons layout="grid" />
          </div>
        </div>

        <p className="text-center text-small text-muted">
          Lingkungan demo · Semua nama dan kebun adalah Data contoh. Kawit menyiapkan bukti; keputusan kepatuhan EUDR ada di operator UE.
        </p>
      </section>
    </main>
  );
}
