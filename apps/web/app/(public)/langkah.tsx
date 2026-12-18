"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/utils/cx";

type Step = { title: string; text: string; image: string; alt: string; path: string };

// Real screens of the app with demo data, in the order an exporter works through them.
const STEPS: Step[] = [
  {
    title: "Petakan dan cek kebun",
    text: "Impor kebun dari spreadsheet yang sudah Anda punya, atau gambar langsung di peta. Setiap kebun dicocokkan dengan peta hutan 2020, tutupan pohon yang hilang pada 2021 sampai 2025, dan batas kawasan hutan.",
    image: "/assets/screens/peta.webp",
    alt: "Peta Risiko Kawit: kebun bernomor di atas citra satelit dengan lapisan hutan 2020, kehilangan tutupan pohon, dan kawasan hutan",
    path: "eksportir/peta",
  },
  {
    title: "Review dengan bukti",
    text: "Untuk kebun yang ditandai, minta bukti ke petani lewat aplikasi atau WhatsApp. Reviewer membandingkan citra 2020 dan 2024, lalu keputusannya masuk audit log.",
    image: "/assets/screens/review.webp",
    alt: "Halaman review Kawit untuk Kebun Leuweung Malabar: citra satelit 2020 dan 2024, ringkasan untuk reviewer, dan daftar bukti yang diminta",
    path: "eksportir/review",
  },
  {
    title: "Lot Eropa dan dossier",
    text: "Lot Eropa otomatis menolak setoran dari kebun yang belum lolos. Dossier untuk importir, termasuk file GeoJSON format TRACES, dibuat sekali klik.",
    image: "/assets/screens/lot.webp",
    alt: "Halaman Lot Kawit: daftar lot musim ini dan diagram alur setoran dari kelompok tani ke lot Eropa dan lot reguler",
    path: "eksportir/lot",
  },
  {
    title: "Satu layar untuk minggu ini",
    text: "Dasbor menunjukkan berapa kilogram yang siap dikirim ke Eropa dan kebun mana yang perlu diurus lebih dulu.",
    image: "/assets/screens/dasbor.webp",
    alt: "Dasbor Kawit: tur demo, kilogram siap Eropa, kebun terverifikasi, dan antrean kebun yang perlu review",
    path: "eksportir",
  },
];

/** The four working screens: on wide screens the list drives one framed panel, on phones each step carries its own screen. */
export function Langkah() {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    // The step crossing the middle band of the viewport is the active one.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const el of items.current) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="cara-kerja" aria-labelledby="cara-kerja-title" className="scroll-mt-8 pt-20 pb-10 sm:pt-28">
      <div className="mx-auto w-full max-w-[1200px]">
        <h2 id="cara-kerja-title" data-split className="text-display-4-regular text-text-primary md:text-display-2-regular">
          <span className="block">Kebun terpetakan.</span>
          <span className="block">Bukti terkumpul.</span>
          <span className="block">Lot Eropa siap dikirim.</span>
        </h2>
        <p className="mt-10 max-w-[34ch] text-body-regular text-text-secondary">
          Empat layar kerja eksportir, dari titik kebun sampai dossier untuk importir.
        </p>

        <div className="mt-10 grid gap-10 lg:-mt-[12vh] lg:grid-cols-[5fr_7fr] lg:gap-16">
          <ol className="flex flex-col gap-14 lg:gap-0">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                ref={(el) => {
                  items.current[i] = el;
                }}
                data-step={i}
                aria-current={active === i ? "step" : undefined}
                className="flex flex-col gap-3 lg:min-h-[64vh] lg:justify-center"
              >
                <h3
                  className={cx(
                    "text-title-1-regular transition-colors duration-500 lg:text-display-3-regular",
                    active === i ? "text-text-primary" : "lg:text-text-tertiary",
                  )}
                >
                  {step.title}
                </h3>
                <p
                  className={cx(
                    "max-w-[46ch] text-body-regular text-text-secondary transition-opacity duration-500 motion-reduce:transition-none",
                    active === i ? "lg:opacity-100" : "lg:opacity-45",
                  )}
                >
                  {step.text}
                </p>
                {/* Phones and tablets: each step shows its own screen under the text. */}
                <ScreenFrame step={step} className="mt-3 lg:hidden" />
              </li>
            ))}
          </ol>

          <div className="relative hidden lg:block">
            <div className="sticky top-[14vh] h-[72vh] max-h-[680px] overflow-hidden rounded-[28px] shadow-card">
              <div className="relative size-full">
                <Image
                  src="/assets/hero-landscape.webp"
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 700px, 0px"
                  className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-out-expo)] motion-reduce:transition-none"
                  style={{ transform: `scale(1.12) translateX(${(active - 1.5) * -2.2}%)` }}
                />
              </div>
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-accent-950/25" />
              <div className="absolute inset-x-[6%] top-1/2 -translate-y-1/2">
                {STEPS.map((step, i) => (
                  <ScreenFrame
                    key={step.title}
                    step={step}
                    hidden={active !== i}
                    className={cx(
                      "transition-[opacity,transform] duration-500 ease-[var(--ease-out-expo)] motion-reduce:transition-none",
                      i === 0 ? "relative" : "absolute inset-x-0 top-0",
                      active === i ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ScreenFrame({ step, className, hidden }: { step: Step; className?: string; hidden?: boolean }) {
  return (
    <figure aria-hidden={hidden || undefined} className={cx("overflow-hidden rounded-2xl border border-white/70 bg-background-primary-default shadow-[0_28px_60px_-24px_rgba(4,20,15,0.55)]", className)}>
      <figcaption className="flex items-center gap-3 border-b border-separator-border bg-paper px-4 py-2.5">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-neutral-300" />
          <span className="size-2.5 rounded-full bg-neutral-300" />
          <span className="size-2.5 rounded-full bg-neutral-300" />
        </span>
        <span className="truncate text-caption-1-regular text-text-secondary">kawit / {step.path}</span>
        <span className="ml-auto shrink-0 text-caption-1-regular text-text-secondary">Data contoh</span>
      </figcaption>
      <Image src={step.image} alt={step.alt} width={1440} height={900} sizes="(min-width: 1024px) 620px, 92vw" className="h-auto w-full" />
    </figure>
  );
}
