"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

type TargetDot = {
  x: number;
  y: number;
  gold: boolean;
};

type Particle = {
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  delay: number;
  alpha: number;
  leaving: boolean;
  gold: boolean;
};

const CANVAS_HEIGHT = 24;
const SCALE = 2;
const SAMPLE_STEP_PX = 2.6;
const DOT_RADIUS = 0.65;
const MORPH_DURATION = 440;
const MAX_STAGGER = 100;
const FONT_SPEC = "600 16px 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";

const ORBIT_DOTS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2;
  return {
    id: i,
    cx: Math.round((10 + Math.cos(angle) * 7) * 10) / 10,
    cy: Math.round((10 + Math.sin(angle) * 7) * 10) / 10,
    r: i % 4 === 0 ? 1.7 : 1.2,
    gold: i % 4 === 0,
  };
});

function deterministicHash(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function sampleWordDots(word: string, fontFamily?: string): { width: number; dots: TargetDot[] } {
  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");
  if (!mCtx) return { width: 80, dots: [] };

  const font = fontFamily ? `600 16px ${fontFamily}` : FONT_SPEC;
  mCtx.font = font;
  const width = Math.max(40, Math.ceil(mCtx.measureText(word).width) + 2);
  const offWidth = width * SCALE;
  const offHeight = CANVAS_HEIGHT * SCALE;

  measureCanvas.width = offWidth;
  measureCanvas.height = offHeight;

  mCtx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  mCtx.clearRect(0, 0, width, CANVAS_HEIGHT);
  mCtx.font = font;
  mCtx.textBaseline = "middle";
  mCtx.fillStyle = "#ffffff";
  mCtx.fillText(word, 0, CANVAS_HEIGHT / 2 + 0.5);

  const imageData = mCtx.getImageData(0, 0, offWidth, offHeight).data;
  const dots: TargetDot[] = [];
  let idx = 0;

  for (let y = 1; y < offHeight - 1; y += SAMPLE_STEP_PX) {
    const py = Math.round(y);
    for (let x = 1; x < offWidth - 1; x += SAMPLE_STEP_PX) {
      const px = Math.round(x);
      const alpha = imageData[(py * offWidth + px) * 4 + 3];
      if (alpha > 140) {
        dots.push({
          x: x / SCALE,
          y: y / SCALE,
          gold: deterministicHash(idx * 31 + px * 7 + py * 13) < 0.14,
        });
        idx += 1;
      }
    }
  }

  return { width, dots };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Renders the role label as normal crisp text when static/idle, and morphs
 * between words with dot-matrix particles only when switching roles.
 */
export function DotParticleWord({ word }: { word: string }) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevWordRef = useRef<string | null>(null);
  const rafRef = useRef<number>(0);
  const [isMorphing, setIsMorphing] = useState(false);

  useEffect(() => {
    const prevWord = prevWordRef.current;
    prevWordRef.current = word;

    const span = spanRef.current;
    const canvas = canvasRef.current;
    if (!span || !canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || prevWord === null || prevWord === word) {
      span.style.opacity = "1";
      setIsMorphing(false);
      return;
    }

    let cancelled = false;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      span.style.opacity = "1";
      return;
    }

    const computedFont = getComputedStyle(span).fontFamily;
    const fromSample = sampleWordDots(prevWord, computedFont);
    const toSample = sampleWordDots(word, computedFont);
    const stageWidth = Math.max(fromSample.width, toSample.width);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stageWidth * dpr);
    canvas.height = Math.round(CANVAS_HEIGHT * dpr);
    canvas.style.width = `${stageWidth}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nextParticles: Particle[] = [];
    const count = Math.max(fromSample.dots.length, toSample.dots.length);

    for (let i = 0; i < count; i++) {
      if (i < toSample.dots.length) {
        const target = toSample.dots[i];
        const source = i < fromSample.dots.length ? fromSample.dots[i] : null;
        const h1 = deterministicHash(i * 17 + stageWidth);
        const h2 = deterministicHash(i * 43 + target.x);
        const sx = source ? source.x : target.x + (h1 - 0.5) * 24;
        const sy = source ? source.y : target.y + (h2 - 0.5) * 16;
        const mx = (sx + target.x) / 2;
        const my = (sy + target.y) / 2;

        nextParticles.push({
          sx,
          sy,
          cx: mx + (h2 - 0.5) * 10,
          cy: my + (h1 - 0.5) * 16,
          tx: target.x,
          ty: target.y,
          delay: (target.x / Math.max(1, stageWidth)) * MAX_STAGGER,
          alpha: source ? 1 : 0,
          leaving: false,
          gold: target.gold,
        });
      } else {
        const extra = fromSample.dots[i];
        const h1 = deterministicHash(i * 29);
        const h2 = deterministicHash(i * 53);
        const tx = extra.x + (h1 - 0.5) * 24;
        const ty = extra.y + (h2 - 0.5) * 16;
        nextParticles.push({
          sx: extra.x,
          sy: extra.y,
          cx: (extra.x + tx) / 2,
          cy: (extra.y + ty) / 2 - 5,
          tx,
          ty,
          delay: (extra.x / Math.max(1, stageWidth)) * 60,
          alpha: 1,
          leaving: true,
          gold: extra.gold,
        });
      }
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    span.style.opacity = "0";
    setIsMorphing(true);

    const startTime = performance.now();
    const totalDuration = MORPH_DURATION + MAX_STAGGER;

    const step = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const settleProgress = Math.min(1, elapsed / totalDuration);
      ctx.clearRect(0, 0, stageWidth, CANVAS_HEIGHT);

      let canvasFade = 1;
      if (settleProgress > 0.78) {
        const blend = (settleProgress - 0.78) / 0.22;
        span.style.opacity = String(blend);
        canvasFade = 1 - blend;
      }

      let allDone = true;
      for (const p of nextParticles) {
        const localElapsed = Math.max(0, elapsed - p.delay);
        const rawT = Math.min(1, localElapsed / MORPH_DURATION);
        if (rawT < 1) allDone = false;

        const t = easeOutCubic(rawT);
        const inv = 1 - t;
        const x = inv * inv * p.sx + 2 * inv * t * p.cx + t * t * p.tx;
        const y = inv * inv * p.sy + 2 * inv * t * p.cy + t * t * p.ty;

        const particleAlpha = (p.leaving ? Math.max(0, 1 - t) : p.alpha === 0 ? t : 1) * canvasFade;
        if (particleAlpha <= 0.02) continue;

        const showGold = p.gold && rawT > 0.08 && rawT < 0.75;
        ctx.fillStyle = showGold ? `rgba(212, 168, 75, ${particleAlpha})` : `rgba(255, 255, 255, ${particleAlpha})`;
        ctx.beginPath();
        ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!allDone) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, stageWidth, CANVAS_HEIGHT);
        span.style.opacity = "1";
        setIsMorphing(false);
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      span.style.opacity = "1";
    };
  }, [word]);

  return (
    <span className="relative inline-flex h-[24px] items-center overflow-visible">
      <span ref={spanRef} className="inline-block whitespace-nowrap">
        {word}
      </span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 h-[24px] ${isMorphing ? "block" : "hidden"}`}
      />
    </span>
  );
}

/**
 * Compact dot-particle orbital loader for the role CTA button.
 */
export function DotParticleLoader({ label = "Memuat" }: { label?: string }) {
  const reducedMotion = useReducedMotion();

  return (
    <span className="inline-flex items-center gap-2.5">
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-5 shrink-0"
        animate={reducedMotion ? undefined : { rotate: 360 }}
        transition={reducedMotion ? undefined : { duration: 1.8, repeat: Infinity, ease: "linear" }}
      >
        {ORBIT_DOTS.map((dot, idx) => (
          <motion.circle
            key={dot.id}
            cx={dot.cx}
            cy={dot.cy}
            r={dot.r}
            className={dot.gold ? "fill-accent-gold" : "fill-white"}
            animate={reducedMotion ? undefined : { opacity: [0.35, 1, 0.35] }}
            transition={
              reducedMotion
                ? undefined
                : { duration: 0.9, repeat: Infinity, delay: idx * 0.1, ease: "easeInOut" }
            }
          />
        ))}
      </motion.svg>
      <span className="inline-flex items-center gap-1">
        <span>{label}</span>
        <span aria-hidden="true" className="inline-flex items-center gap-0.5 pt-0.5">
          {[0, 1, 2].map((dotIdx) => (
            <motion.span
              key={dotIdx}
              className="size-1 rounded-full bg-white"
              animate={reducedMotion ? undefined : { opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
              transition={
                reducedMotion
                  ? undefined
                  : { duration: 0.8, repeat: Infinity, delay: dotIdx * 0.15, ease: "easeInOut" }
              }
            />
          ))}
        </span>
      </span>
    </span>
  );
}
