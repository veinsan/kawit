import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeftIcon } from "@/components/icons";
import { KawungDivider } from "@/components/kawung-ornament";
import { Logo } from "@/components/logo";
import { pageMetadata } from "@/lib/site";
import { DemoButtons } from "./sign-in-forms";
import { buttonClass } from "@/lib/ui";

export const metadata: Metadata = pageMetadata(
  "Masuk | Kawit",
  "Coba demo Kawit sebagai eksportir, petani, atau pembeli dengan satu klik. Anda tidak perlu mendaftar atau mengisi kata sandi.",
);

export default function MasukPage() {
  return (
    <main id="konten-utama" className="grid min-h-screen flex-1 lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative isolate hidden min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-br from-accent-950 via-accent-900 to-accent-800 px-10 py-8 text-text-white lg:flex">
        {/* Crisp vector highland topographic contours & warm emerald/gold glow */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 -z-10 size-full opacity-50"
        >
          <defs>
            <radialGradient id="masuk-emerald" cx="50%" cy="72%" r="55%">
              <stop offset="0%" stopColor="#3F8F6C" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#1F5E49" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#04140F" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="masuk-gold" cx="88%" cy="16%" r="44%">
              <stop offset="0%" stopColor="#B8892B" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#B8892B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="900" fill="url(#masuk-emerald)" />
          <rect width="800" height="900" fill="url(#masuk-gold)" />
          <path d="M-40 520C140 430 320 475 540 390C670 340 750 355 860 300" stroke="#8FB5A0" strokeWidth="1" opacity="0.32" />
          <path d="M-40 580C160 495 340 535 560 450C690 400 770 415 860 365" stroke="#8FB5A0" strokeWidth="1" opacity="0.22" />
          <path d="M-40 640C180 560 360 595 580 515C710 465 785 480 860 435" stroke="#B8892B" strokeWidth="1" opacity="0.26" />
        </svg>

        {/* Subtle Sundanese aksara watermark */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-10 right-8 -z-10 font-[family-name:var(--font-aksara)] text-[128px] leading-none text-accent-gold/[0.07] select-none"
        >
          ᮊᮝᮤᮒ᮪
        </span>

        <div className="relative z-10 flex flex-col gap-8">
          <Link
            href="/"
            aria-label="Kawit, ke beranda"
            className="w-fit rounded-full border border-accent-gold/35 bg-background-primary-default/95 px-4 py-1.5 shadow-sm backdrop-blur-md transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent-gold/75"
          >
            <Logo />
          </Link>

          <div className="flex max-w-[520px] flex-col gap-3">
            <p className="animate-rise text-balance text-display-2-semibold text-text-white">Eksportir, petani, dan pembeli melihat kebun yang sama.</p>
            <p className="animate-rise max-w-[46ch] text-pretty text-headline-regular text-text-white/75 [--i:1]">
              Eksportir memeriksa kebun dan menyusun lot, petani mengirim bukti dari kebun, pembeli melihat asal kopi dari QR karung.
            </p>
          </div>
        </div>

        <div className="relative z-10 mx-auto mt-auto w-full max-w-[660px] pt-4">
          <Image
            src="/assets/jelajah-map-cutout.webp"
            alt=""
            width={1536}
            height={864}
            priority
            unoptimized
            draggable={false}
            className="animate-unveil pointer-events-none h-auto w-full select-none drop-shadow-[0_32px_48px_rgba(4,20,15,0.62)]"
          />
        </div>
      </section>

      <section className="flex min-h-screen flex-col border-accent-gold/25 bg-background-primary-default/80 px-4 py-6 backdrop-blur-xs sm:px-10 lg:border-l">
        <div className="flex items-center justify-between gap-2 lg:justify-end">
          <Link href="/" aria-label="Kawit, ke beranda" className="lg:hidden">
            <Logo />
          </Link>
          <Link href="/" className={buttonClass("secondary", "medium", "rounded-full px-4")}>
            <ArrowLeftIcon size={18} /> Beranda
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-[580px] flex-1 flex-col justify-center gap-6 py-10">
          <div className="animate-rise flex flex-col gap-1.5">
            <h1 className="text-display-4-semibold">Masuk ke demo</h1>
            <p className="text-text-secondary">Pilih satu peran. Anda tidak perlu mendaftar atau mengisi kata sandi.</p>
          </div>
          <div className="animate-rise [--i:1]">
            <DemoButtons layout="grid" />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <KawungDivider />
          <p className="text-center text-body-2-regular text-text-secondary">
            Ini lingkungan demo, dan semua nama serta kebunnya adalah data contoh. Kawit menyiapkan bukti, sedangkan keputusan kepatuhan EUDR tetap di tangan operator UE.
          </p>
        </div>
      </section>
    </main>
  );
}
