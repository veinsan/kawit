"use client";

import gsap from "gsap";
import Image from "next/image";
import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";

type Part = { text: string; strong?: boolean };

// The AI flight over the Bandung arabica hills, cut into 1600x900 stills (public/assets/hero-frames, provenance in hero-frames.json).
const FRAME_COUNT = 91;
const frameSrc = (i: number) => `/assets/hero-frames/${String(i).padStart(3, "0")}.webp`;
// Pacing after the reference: the flight plays over the first 80% of the scroll room and stops on
// the thin band of hills; the promise lights up over its last stretch and then holds until the sheet arrives.
const FLIGHT_END = 0.8;
const WORDS_START = 0.46;
const WORDS_END = 0.78;
// Horizontal focus when a narrow screen crops the 16:9 frames: the lone tree sits right of centre.
const FOCUS_X = 0.62;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Progressive strided load order: endpoints first, then every 8th, 4th, 2nd, then remaining frames. */
function buildLoadOrder(count: number): number[] {
  const seen = new Set<number>([0]);
  const order: number[] = [];
  const add = (i: number) => {
    if (i >= 0 && i < count && !seen.has(i)) {
      seen.add(i);
      order.push(i);
    }
  };
  add(count - 1);
  for (const stride of [8, 4, 2, 1]) {
    for (let i = stride; i < count; i += stride) add(i);
  }
  return order;
}

type FrameAsset = ImageBitmap | HTMLImageElement;

function assetWidth(a: FrameAsset): number {
  return a instanceof HTMLImageElement ? a.naturalWidth : a.width;
}
function assetHeight(a: FrameAsset): number {
  return a instanceof HTMLImageElement ? a.naturalHeight : a.height;
}

/**
 * The pinned flight behind the hero, the promise, and the top of the paper sheet.
 * Uses the exact 91 WebP frames with:
 * - Lenis + GSAP ticker continuous sub-pixel float scrub (zero scroll-event stutter),
 * - Off-main-thread `createImageBitmap` GPU-ready frames + progressive strided preloading,
 * - Sub-frame cross-blending between floor(f) and ceil(f) for silky 60/120fps motion.
 */
export function HeroStage({ promise }: { promise: Part[] }) {
  const words = promise.flatMap((p) => p.text.split(" ").filter(Boolean).map((w) => ({ w, strong: p.strong })));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shiftRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false, desynchronized: true });
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frames: (FrameAsset | null)[] = new Array(FRAME_COUNT).fill(null);

    let smoothFly = -1;
    let lastDrawnPos = -1;
    let alive = true;

    const size = () => {
      // Source frames are 1600x900; capping DPR at 1.5 keeps them crisp while cutting GPU fill cost in half.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      lastDrawnPos = -1;
    };

    const drawAsset = (asset: FrameAsset, alpha: number) => {
      const cw = canvas.width;
      const ch = canvas.height;
      const aw = assetWidth(asset);
      const ah = assetHeight(asset);
      if (!aw || !ah) return;
      const scale = Math.max(cw / aw, ch / ah);
      const w = aw * scale;
      const h = ah * scale;
      const x = Math.min(0, Math.max(cw - w, cw / 2 - w * FOCUS_X));
      ctx.globalAlpha = alpha;
      ctx.drawImage(asset, x, (ch - h) / 2, w, h);
    };

    // Find nearest loaded frames at or below `idx` and at or above `idx` so scrubbing works smoothly while loading.
    const drawFrame = (pos: number, force = false) => {
      if (!force && Math.abs(pos - lastDrawnPos) < 0.002) return;
      const loIdx = Math.floor(pos);
      const hiIdx = Math.min(FRAME_COUNT - 1, Math.ceil(pos));

      let a = loIdx;
      while (a > 0 && !frames[a]) a--;
      let b = hiIdx;
      while (b < FRAME_COUNT - 1 && !frames[b]) b++;

      const assetA = frames[a];
      const assetB = frames[b];
      if (!assetA && !assetB) return;

      if (assetA && assetB && a !== b) {
        const blend = clamp01((pos - a) / (b - a));
        drawAsset(assetA, 1);
        if (blend > 0.01) drawAsset(assetB, blend);
      } else {
        drawAsset((assetA ?? assetB) as FrameAsset, 1);
      }
      ctx.globalAlpha = 1;
      lastDrawnPos = pos;
    };

    const applyFly = (fly: number, forceDraw = false) => {
      root.style.setProperty("--fly", reduced ? String(fly) : fly.toFixed(4));
      if (shiftRef.current) {
        const dropVh = (1 - Math.min(1, fly * 4)) * 26;
        shiftRef.current.style.transform = `translate3d(0, ${dropVh.toFixed(3)}vh, 0)`;
      }
      const pos = clamp01(fly / FLIGHT_END) * (FRAME_COUNT - 1);
      drawFrame(pos, forceDraw);
    };

    const tick = () => {
      const room = document.getElementById("janji");
      const end = room ? room.offsetTop + room.offsetHeight - window.innerHeight : window.innerHeight * 1.6;
      const raw = clamp01(window.scrollY / Math.max(1, end));
      const targetFly = reduced ? (raw > 0.35 ? 1 : 0) : raw;

      if (smoothFly < 0 || reduced) {
        smoothFly = targetFly;
        applyFly(smoothFly, true);
        return;
      }

      const diff = targetFly - smoothFly;
      if (Math.abs(diff) > 0.00012) {
        // Silky inertial follow synced to Lenis + GSAP ticker at 60/120fps
        smoothFly += diff * 0.24;
        applyFly(smoothFly);
      } else if (smoothFly !== targetFly) {
        smoothFly = targetFly;
        applyFly(smoothFly);
      }
    };

    const onResize = () => {
      size();
      if (smoothFly >= 0) applyFly(smoothFly, true);
    };

    const decodeFrame = async (i: number) => {
      if (!alive) return;
      try {
        if (typeof window.createImageBitmap === "function") {
          const res = await fetch(frameSrc(i));
          if (!res.ok || !alive) return;
          const blob = await res.blob();
          if (!alive) return;
          const bmp = await window.createImageBitmap(blob);
          if (!alive) {
            bmp.close();
            return;
          }
          frames[i] = bmp;
        } else {
          const img = new window.Image();
          img.src = frameSrc(i);
          await img.decode();
          if (!alive) return;
          frames[i] = img;
        }
      } catch {
        return;
      }
      if (alive && smoothFly >= 0) {
        // Immediately sharpen the currently displayed frame when a closer frame arrives
        const pos = clamp01(smoothFly / FLIGHT_END) * (FRAME_COUNT - 1);
        if (Math.abs(pos - i) <= 8) drawFrame(pos, true);
      }
    };

    const rest = reduced ? [FRAME_COUNT - 1] : buildLoadOrder(FRAME_COUNT);
    const load = async () => {
      await decodeFrame(0);
      if (!alive) return;
      if (frames[0] && smoothFly >= 0) {
        applyFly(smoothFly, true);
      }

      let cursor = 0;
      const concurrency = reduced ? 1 : 8;
      const workers = Array.from({ length: Math.min(concurrency, rest.length) }, async () => {
        while (alive && cursor < rest.length) {
          const idx = rest[cursor++];
          await decodeFrame(idx);
        }
      });
      await Promise.all(workers);
    };

    size();
    tick();
    void load();
    gsap.ticker.add(tick);
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      alive = false;
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
      root.style.removeProperty("--fly");
      for (const f of frames) {
        if (f && !(f instanceof HTMLImageElement)) f.close();
      }
    };
  }, []);

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10">
      <div
        className="sticky top-0 h-dvh overflow-hidden"
        style={{ background: "linear-gradient(to bottom, #183169 0%, #1f3b7b 26%, #224283 56%)" }}
      >
        {/* Shift initial frame down so the hero headline sits cleanly in the extended sky above the hilltop tree. */}
        <div
          ref={shiftRef}
          className="absolute inset-0 will-change-transform"
          style={{
            transform: "translate3d(0, 26vh, 0)",
            maskImage: "linear-gradient(to bottom, transparent 0%, black 16%, black 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 16%, black 100%)",
          }}
        >
          {/* The first frame paints before any script runs; the GPU canvas takes over immediately. */}
          <Image src={frameSrc(0)} alt="" fill priority unoptimized className="object-cover object-[62%_50%]" />
          <canvas ref={canvasRef} className="absolute inset-0 size-full" />
        </div>

        {/* The promise: hidden over the hero, then lit word by word, then held. */}
        <div
          className="absolute inset-0 flex items-center justify-center px-4 sm:px-6"
          style={{ opacity: `clamp(0, calc((var(--fly, 0) - ${WORDS_START - 0.04}) * 14), 1)` }}
        >
          <p className="mx-auto max-w-[30ch] text-center text-balance text-title-1-regular text-text-white/90 [text-shadow:0_1px_18px_rgb(4_20_60/0.35)] md:text-display-3-regular">
            {words.map(({ w, strong }, i) => {
              const start = WORDS_START + (i / words.length) * (WORDS_END - WORDS_START - 0.03);
              const on = `clamp(0, calc((var(--fly, 0) - ${start.toFixed(4)}) * 30), 1)`;
              const style: CSSProperties = {
                opacity: `calc(0.12 + ${on} * 0.88)`,
                filter: `blur(calc((1 - ${on}) * 4px))`,
              };
              return (
                <span key={i} style={style} className={strong ? "font-semibold text-text-white" : undefined}>
                  {w}{" "}
                </span>
              );
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
