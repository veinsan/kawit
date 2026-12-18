"use client";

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

/**
 * The pinned flight behind the hero, the promise, and the top of the paper sheet.
 * `--fly` on <html> runs 0 to 1 from the top until the sheet starts to enter; a canvas draws the
 * matching frame of the flight. The promise lives inside the stage, so once lit it stays put until
 * the sheet slides over it. Reduced motion skips the flight: start frame and hero, then end frame
 * and the fully lit promise, swapped at one scroll point.
 */
export function HeroStage({ promise }: { promise: Part[] }) {
  const words = promise.flatMap((p) => p.text.split(" ").filter(Boolean).map((w) => ({ w, strong: p.strong })));
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const images: (HTMLImageElement | null)[] = new Array(FRAME_COUNT).fill(null);
    let target = 0;
    let shown = -1;
    let raf = 0;
    let alive = true;
    let allLoaded = false;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      shown = -1;
    };

    // Cover-fit the frame, cropping around FOCUS_X on screens narrower than 16:9.
    // Stay locked on frame 0 until all frames finish loading so scrubbing never stutters.
    const draw = () => {
      let i = allLoaded ? target : 0;
      while (i > 0 && !images[i]) i--; // nearest frame already loaded
      const img = images[i];
      if (!img || i === shown) return;
      const cw = canvas.width;
      const ch = canvas.height;
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      const x = Math.min(0, Math.max(cw - w, cw / 2 - w * FOCUS_X));
      ctx.drawImage(img, x, (ch - h) / 2, w, h);
      shown = i;
    };

    const update = () => {
      raf = 0;
      const room = document.getElementById("janji");
      const end = room ? room.offsetTop + room.offsetHeight - window.innerHeight : window.innerHeight * 1.6;
      const raw = clamp01(window.scrollY / Math.max(1, end));
      const fly = reduced ? (raw > 0.35 ? 1 : 0) : raw;
      root.style.setProperty("--fly", reduced ? String(fly) : fly.toFixed(4));
      target = Math.round(clamp01(fly / FLIGHT_END) * (FRAME_COUNT - 1));
      draw();
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    const onResize = () => {
      size();
      onScroll();
    };

    const decodeFrame = async (i: number) => {
      if (!alive) return;
      const img = new window.Image();
      img.src = frameSrc(i);
      try {
        await img.decode();
      } catch {
        return; // a missing frame falls back to the nearest earlier one
      }
      if (!alive) return;
      images[i] = img;
    };

    // Load frame 0 immediately, then preload the remaining frames in bounded parallel batches.
    // Reduced motion needs only the two end frames.
    const rest = reduced ? [FRAME_COUNT - 1] : Array.from({ length: FRAME_COUNT - 1 }, (_, k) => k + 1);
    const load = async () => {
      await decodeFrame(0);
      if (!alive) return;
      if (images[0]) {
        shown = -1;
        draw();
      }

      let cursor = 0;
      const concurrency = reduced ? 1 : 6;
      const workers = Array.from({ length: Math.min(concurrency, rest.length) }, async () => {
        while (alive && cursor < rest.length) {
          const idx = rest[cursor++];
          await decodeFrame(idx);
        }
      });

      await Promise.all(workers);
      if (!alive) return;
      allLoaded = true;
      shown = -1;
      draw();
    };

    size();
    update();
    void load();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      root.style.removeProperty("--fly");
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
          className="absolute inset-0"
          style={{
            transform: "translateY(calc((1 - min(1, var(--fly, 0) * 4)) * 26vh))",
            maskImage: "linear-gradient(to bottom, transparent 0%, black 16%, black 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 16%, black 100%)",
          }}
        >
          {/* The first frame paints before any script runs; the canvas takes over once it has drawn. */}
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
