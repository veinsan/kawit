import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { pageMetadata } from "@/lib/site";
import { buttonClass } from "@/lib/ui";
import { MasukAmbientDots } from "./masuk-ambient";
import { DemoButtons } from "./sign-in-forms";

export const metadata: Metadata = pageMetadata(
  "Masuk | Kawit",
  "Coba demo Kawit sebagai eksportir, petani, atau pembeli dengan satu klik. Anda tidak perlu mendaftar atau mengisi kata sandi.",
);

export default function MasukPage() {
  return (
    <main
      id="konten-utama"
      className="relative isolate flex min-h-screen flex-1 flex-col justify-between overflow-hidden bg-background-primary-default px-5 py-6 sm:px-10 sm:py-8"
    >
      {/* Interactive corner particle dot-wave canvas */}
      <MasukAmbientDots />

      {/* Top bar flush left & flush right */}
      <div className="relative z-10 flex w-full items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Kawit, ke beranda"
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <Logo />
        </Link>
        <Link href="/" className={buttonClass("secondary", "small", "rounded-full px-4")}>
          <ArrowLeftIcon size={15} /> Beranda
        </Link>
      </div>

      {/* Center stage */}
      <section className="relative z-10 mx-auto my-auto flex w-full max-w-[840px] flex-col items-center gap-8 py-10 sm:py-12">
        <header className="animate-rise flex flex-col items-center gap-2.5 text-center">
          <h1 className="text-display-4-semibold tracking-tight text-text-primary sm:whitespace-nowrap sm:text-display-2-semibold">
            Masuk sebagai siapa?
          </h1>
          <p className="text-body-regular text-text-secondary sm:text-headline-regular">
            Pilih satu peran untuk membuka demo Kawit tanpa kata sandi.
          </p>
        </header>

        <div className="animate-rise w-full [--i:1]">
          <DemoButtons layout="editorial" />
        </div>
      </section>

      {/* Quiet bottom spacer to keep the center stage optically balanced */}
      <div aria-hidden="true" className="h-10" />
    </main>
  );
}
