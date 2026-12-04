"use client";

import { useEffect, useState } from "react";
import { KawungMark } from "@/components/kawung-ornament";

export function KawitSplash() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    // Trigger background angklung & gamelan right as the splash appears
    window.dispatchEvent(new Event("kawit:start-audio"));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const holdMs = reduced ? 240 : 1200;
    const fadeMs = reduced ? 160 : 480;

    const t1 = window.setTimeout(() => setPhase("fade"), holdMs);
    const t2 = window.setTimeout(() => setPhase("gone"), holdMs + fadeMs);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <>
    {/* Once per browser session: hidden before the first paint when this tab has already seen it. */}
    <script
      dangerouslySetInnerHTML={{
        __html:
          "try{if(sessionStorage.getItem('kawit-splash-seen'))document.documentElement.dataset.splashSeen='1';else sessionStorage.setItem('kawit-splash-seen','1')}catch(e){}",
      }}
    />
    <div
      role="status"
      aria-label="Memuat Kawit"
      onClick={() => {
        window.dispatchEvent(new Event("kawit:start-audio"));
        setPhase("fade");
      }}
      className={`fixed inset-0 z-50 flex cursor-pointer [[data-splash-seen]_&]:hidden items-center justify-center overflow-hidden bg-gradient-to-b from-accent-950 via-accent-900 to-accent-950 transition-[opacity,transform] duration-500 ease-[var(--ease-out-expo)] print:hidden ${
        phase === "fade" ? "pointer-events-none scale-[1.02] opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle highland glow & topographic contours */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 700"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 size-full opacity-45"
      >
        <defs>
          <radialGradient id="splash-emerald" cx="50%" cy="50%" r="48%">
            <stop offset="0%" stopColor="#3F8F6C" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#1F5E49" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#04140F" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="splash-gold" cx="50%" cy="46%" r="28%">
            <stop offset="0%" stopColor="#B8892B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#B8892B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="700" fill="url(#splash-emerald)" />
        <rect width="1200" height="700" fill="url(#splash-gold)" />
        <path d="M-40 460C220 380 450 430 720 350C940 285 1080 315 1240 250" stroke="#8FB5A0" strokeWidth="1" opacity="0.28" />
        <path d="M-40 520C240 445 480 485 750 410C960 350 1100 375 1240 315" stroke="#B8892B" strokeWidth="1" opacity="0.24" />
      </svg>

      {/* Center animated Kawit emblem */}
      <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center">
        <div className="relative flex size-24 items-center justify-center">
          <span
            aria-hidden="true"
            className="splash-ring absolute inset-0 rounded-full border border-accent-gold/45"
          />
          <span
            aria-hidden="true"
            className="splash-ring-slow absolute -inset-3 rounded-full border border-dashed border-accent-gold/25"
          />
          <div className="splash-logo-pop flex size-18 items-center justify-center rounded-full border border-accent-gold/60 bg-accent-950/90 shadow-[0_0_40px_-8px_rgba(184,137,43,0.45)]">
            <KawungMark size={34} />
          </div>
        </div>

        <div className="splash-logo-pop flex flex-col items-center gap-1">
          <div className="flex items-baseline gap-2.5">
            <span
              aria-hidden="true"
              className="font-[family-name:var(--font-aksara)] text-[26px] leading-none text-accent-gold"
            >
              ᮊᮝᮤᮒ᮪
            </span>
            <span className="text-display-4-semibold tracking-tight text-text-white">Kawit</span>
          </div>
          <p className="text-body-2-regular italic text-text-white/65">Unggal siki aya kawitna</p>
        </div>

        <div aria-hidden="true" className="mt-1 h-[2px] w-36 overflow-hidden rounded-full bg-white/12">
          <span className="splash-bar block h-full w-full origin-left rounded-full bg-gradient-to-r from-accent-300 via-accent-gold to-accent-gold" />
        </div>
      </div>
    </div>
    </>
  );
}
