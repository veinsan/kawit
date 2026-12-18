"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { Magnetic } from "@/components/magnetic";
import { PrianganAudio } from "@/components/priangan-audio";

type NavItem = { href: string; label: string };
type NavMode = "top" | "hidden" | "glass";

export function LandingNav({ nav }: { nav: NavItem[] }) {
  const [mode, setMode] = useState<NavMode>("top");
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let lastY = window.scrollY;
    let upAccum = 0;
    let raf = 0;

    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      const header = headerRef.current;

      if (y <= 110) {
        upAccum = 0;
        if (header) header.style.transform = `translateY(-${y}px)`;
        setMode("top");
        return;
      }

      if (header) header.style.transform = "";

      if (dy > 4) {
        upAccum = 0;
        setMode("hidden");
      } else if (dy < 0) {
        if (y <= 180) {
          upAccum = 0;
          setMode("hidden");
          return;
        }
        upAccum += -dy;
        if (upAccum >= 28) {
          setMode("glass");
        }
      }
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const isGlass = mode === "glass";
  const linkClass = isGlass
    ? "rounded-full px-3.5 py-2 text-body-medium text-text-primary/80 outline-none transition-colors duration-150 hover:bg-accent-950/6 hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent-gold"
    : "rounded-full px-3.5 py-2 text-body-medium text-text-white/85 outline-none transition-colors duration-150 hover:bg-white/12 hover:text-text-white focus-visible:ring-2 focus-visible:ring-accent-gold";

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-8 sm:pt-5 ${
        mode === "top"
          ? "opacity-100"
          : mode === "hidden"
            ? "pointer-events-none -translate-y-[140%] opacity-0 transition-[transform,opacity] duration-300 ease-[var(--ease-out-expo)]"
            : "translate-y-0 opacity-100 transition-[transform,opacity] duration-300 ease-[var(--ease-out-expo)]"
      }`}
    >
      <nav
        aria-label="Navigasi utama"
        className={`mx-auto flex w-full items-center justify-between gap-3 transition-[max-width,padding,background-color,border-color,box-shadow,color] duration-300 ease-[var(--ease-out-expo)] ${
          isGlass
            ? "max-w-[1060px] rounded-full border border-white/60 bg-background-primary-default/72 px-4 py-2 text-text-primary shadow-[0_14px_40px_-14px_rgba(4,20,15,0.22),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-2xl backdrop-saturate-150"
            : "max-w-[1320px] text-text-white"
        }`}
      >
        <Link href="/" aria-label="Kawit, beranda" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent-gold">
          <Logo tone={isGlass ? "light" : "dark"} />
        </Link>

        <div className="flex items-center gap-1">
          {nav.map((n) =>
            n.href.startsWith("/") ? (
              <Link key={n.href} href={n.href} className={`hidden md:inline-flex ${linkClass}`}>
                {n.label}
              </Link>
            ) : (
              <a key={n.href} href={n.href} className={`hidden md:inline-flex ${linkClass}`}>
                {n.label}
              </a>
            ),
          )}
          <span
            className={`mx-1 hidden h-5 w-px md:block ${isGlass ? "bg-separator-border" : "bg-white/25"}`}
            aria-hidden="true"
          />
          <PrianganAudio tone={isGlass ? "light" : "dark"} />
          <Magnetic strength={0.25} className="ml-1">
            <Link
              href="/masuk"
              className={`inline-flex h-10 items-center rounded-full px-5 text-body-semibold outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent-gold ${
                isGlass
                  ? "bg-accent-950 text-text-white hover:bg-accent-900"
                  : "bg-background-primary-default text-text-primary hover:bg-accent-50"
              }`}
            >
              Masuk
            </Link>
          </Magnetic>
          <details className="relative md:hidden">
            <summary
              aria-label="Buka menu navigasi"
              className={`flex size-10 cursor-pointer list-none items-center justify-center rounded-full border outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent-gold [&::-webkit-details-marker]:hidden ${
                isGlass
                  ? "border-separator-border bg-background-primary-default/70 text-text-primary hover:bg-background-primary-default"
                  : "border-white/20 bg-white/10 text-text-white hover:bg-white/20"
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <div className="absolute right-0 mt-2.5 flex w-52 flex-col gap-1 rounded-2xl bg-accent-950/95 p-2 text-text-white shadow-[0_20px_48px_-14px_rgba(4,20,15,0.75)] backdrop-blur-xl">
              {nav.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  className="flex min-h-11 items-center rounded-xl px-3.5 text-body-medium text-text-white/90 transition-colors hover:bg-white/12 hover:text-text-white"
                >
                  {n.label}
                </a>
              ))}
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}
