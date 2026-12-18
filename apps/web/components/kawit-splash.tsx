"use client";

import { useEffect, useRef, useState } from "react";

type Particle = {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  r: number;
  color: string;
  phase: number;
  delay: number;
};

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildKawungConstellation(): Particle[] {
  const rand = makeRng(20261218);
  const particles: Particle[] = [];
  const total = 420;

  // Palette: Kawit mint, crisp white, Kawung gold
  const palette = [
    "116, 181, 149", // #74B595 sage/mint
    "211, 233, 221", // #D3E9DD ice mint
    "255, 255, 255", // #FFFFFF crisp white
    "217, 169, 78", // #D9A94E Kawung gold
  ];

  // 1. 4-petal Kawung / coffee-seed sacred emblem (~240 pts)
  const petalPts = 240;
  for (let i = 0; i < petalPts; i++) {
    const t = (i / petalPts) * Math.PI * 2;
    // Polar rose r = cos(2*theta) -> 4-petal Kawung geometry
    const k = Math.abs(Math.cos(2 * t));
    const radialFill = 0.72 + rand() * 0.28;
    const rad = 54 * k * radialFill;
    const tx = Math.cos(t) * rad;
    const ty = Math.sin(t) * rad;

    const sa = rand() * Math.PI * 2;
    const sr = 180 + rand() * 340;
    const isGold = i % 5 === 0 || k < 0.25;
    particles.push({
      sx: Math.cos(sa) * sr,
      sy: Math.sin(sa) * sr,
      tx,
      ty,
      r: isGold ? 1.85 : 1.45,
      color: isGold ? palette[3] : i % 3 === 0 ? palette[2] : palette[0],
      phase: rand() * Math.PI * 2,
      delay: rand() * 0.22,
    });
  }

  // 2. Crisp dotted orbital ring + cardinal ticks (~140 pts)
  const ringPts = 140;
  for (let i = 0; i < ringPts; i++) {
    const a = (i / ringPts) * Math.PI * 2;
    const rad = 76;
    const isTick = i % 35 === 0;
    const sa = a + (rand() - 0.5) * 1.4;
    const sr = 240 + rand() * 320;
    particles.push({
      sx: Math.cos(sa) * sr,
      sy: Math.sin(sa) * sr,
      tx: Math.cos(a) * rad,
      ty: Math.sin(a) * rad,
      r: isTick ? 2.4 : 1.2,
      color: isTick ? palette[3] : palette[1],
      phase: a,
      delay: 0.08 + rand() * 0.24,
    });
  }

  // 3. Ambient outer stardust (~40 pts)
  while (particles.length < total) {
    const a = rand() * Math.PI * 2;
    const rad = 98 + rand() * 68;
    const sr = 280 + rand() * 300;
    particles.push({
      sx: Math.cos(a) * sr,
      sy: Math.sin(a) * sr,
      tx: Math.cos(a) * rad,
      ty: Math.sin(a) * rad,
      r: 0.9 + rand() * 0.9,
      color: rand() > 0.75 ? palette[3] : palette[0],
      phase: rand() * Math.PI * 2,
      delay: rand() * 0.3,
    });
  }

  return particles;
}

export function KawitSplash() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");
  const [percent, setPercent] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef<"show" | "fade" | "gone">("show");

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    // Trigger background angklung & gamelan right as the splash appears
    window.dispatchEvent(new Event("kawit:start-audio"));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const holdMs = reduced ? 260 : 1500;
    const fadeMs = reduced ? 160 : 520;

    const t1 = window.setTimeout(() => setPhase("fade"), holdMs);
    const t2 = window.setTimeout(() => setPhase("gone"), holdMs + fadeMs);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || phase === "gone") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const particles = buildKawungConstellation();

    let width = 0;
    let height = 0;
    let raf = 0;

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const start = performance.now();
    let fadeStart: number | null = null;
    let lastPct = -1;

    const draw = (now: number) => {
      if (phaseRef.current === "gone") return;
      raf = requestAnimationFrame(draw);

      const elapsed = now - start;
      const convergeMs = reduced ? 1 : 950;
      const rawP = Math.min(1, elapsed / convergeMs);
      const nextPct = Math.round(rawP * 100);
      if (nextPct !== lastPct) {
        lastPct = nextPct;
        setPercent(nextPct);
      }

      if (phaseRef.current === "fade" && fadeStart === null) {
        fadeStart = now;
      }
      const disperseT = fadeStart === null ? 0 : Math.min(1, (now - fadeStart) / 500);

      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.5 - 56;
      const timeSec = elapsed / 1000;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const localT = Math.max(0, Math.min(1, (rawP - p.delay * 0.55) / (1 - p.delay * 0.55)));
        const ease = 1 - Math.pow(1 - localT, 4);

        // Gentle orbital swirl during convergence + subtle breath when locked
        const swirl = (1 - ease) * 0.85;
        const rot = timeSec * 0.12;
        const angle = swirl + rot;
        const ca = Math.cos(angle);
        const sa = Math.sin(angle);

        let lx = p.sx + (p.tx - p.sx) * ease;
        let ly = p.sy + (p.ty - p.sy) * ease;

        const rx = lx * ca - ly * sa;
        const ry = lx * sa + ly * ca;
        lx = rx;
        ly = ry;

        if (disperseT > 0 && !reduced) {
          const burst = 1 + disperseT * disperseT * 2.6;
          lx *= burst;
          ly *= burst;
        }

        const shimmer = 0.72 + 0.28 * Math.sin(timeSec * 3.2 + p.phase);
        const alpha = (0.25 + 0.75 * ease) * shimmer * (1 - disperseT);
        if (alpha <= 0.01) continue;

        ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(cx + lx, cy + ly, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (reduced) {
      raf = requestAnimationFrame(() => draw(start + 1000));
    } else {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [phase]);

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
        className={`fixed inset-0 z-50 flex cursor-pointer [[data-splash-seen]_&]:hidden items-center justify-center overflow-hidden bg-accent-950 transition-opacity duration-500 ease-[var(--ease-out-expo)] print:hidden ${
          phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        {/* 2D Particle-Dot Kawung Constellation Canvas */}
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />

        {/* Editorial brand signature & tabular percentage counter anchored below the particle emblem */}
        <div className="relative z-10 mt-44 flex flex-col items-center gap-2 px-6 text-center">
          <div className="flex items-baseline gap-2.5">
            <span
              aria-hidden="true"
              className="font-[family-name:var(--font-aksara)] text-[26px] leading-none text-accent-gold"
            >
              ᮊᮝᮤᮒ᮪
            </span>
            <span className="text-display-4-semibold tracking-tight text-text-white">Kawit</span>
          </div>
          <p className="text-body-2-regular text-white/60">Unggal siki aya kawitna</p>
          <span className="mt-2 font-mono text-caption-1-regular tabular-nums tracking-[0.22em] text-white/55">
            {String(percent).padStart(3, "0")}
          </span>
        </div>
      </div>
    </>
  );
}
