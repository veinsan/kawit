"use client";

import { useEffect, useRef } from "react";

type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => Promise<void> | void;
type Dot = { x: number; y: number; color: string; sx: number; sy: number };

const GATHER_MS = 1400;

/**
 * Draws a picture as a dot matrix: `paint` renders it on a hidden canvas, every cell of a `pitch`-px grid
 * that lands on the picture becomes one dot in the picture's colour. Each time the art scrolls into view
 * the dots gather from a loose scatter into the picture; reduced motion draws it in place at once.
 */
function useDotArt(paint: Paint, pitch: number, size = 0.42) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots: Dot[] = [];
    let raf = 0;
    let progress = reduced ? 1 : 0;
    let alive = true;

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const t = progress;
      const ease = 1 - (1 - t) ** 3;
      for (const d of dots) {
        ctx.globalAlpha = Math.min(1, 0.15 + t * 1.2);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x + d.sx * (1 - ease), d.y + d.sy * (1 - ease), pitch * size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const build = async () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      await paint(octx, w, h);
      if (!alive) return;
      const px = octx.getImageData(0, 0, w, h).data;
      const next: Dot[] = [];
      // A fixed seed keeps the scatter the same on every replay.
      let seed = 7;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
      for (let y = pitch / 2; y < h; y += pitch) {
        for (let x = pitch / 2; x < w; x += pitch) {
          const i = (Math.floor(y) * w + Math.floor(x)) * 4;
          const [r, g, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]];
          // Skip empty cells and the near-white backdrop some pictures carry.
          if (a < 100 || (r > 238 && g > 238 && b > 238)) continue;
          next.push({ x, y, color: `rgb(${r},${g},${b})`, sx: rand() * w * 0.35, sy: rand() * h * 0.35 });
        }
      }
      dots = next;
      draw();
    };

    const gather = () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const frame = (now: number) => {
        progress = Math.min(1, (now - start) / GATHER_MS);
        draw();
        if (progress < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    let inView = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        const was = inView;
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.4;
        if (reduced) return;
        if (inView && !was) gather();
        else if (!entry.isIntersecting) {
          cancelAnimationFrame(raf);
          progress = 0;
          draw();
        }
      },
      { threshold: [0, 0.4] },
    );
    io.observe(canvas);
    const ro = new ResizeObserver(() => void build());
    ro.observe(canvas);
    void build();
    return () => {
      alive = false;
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
    // paint is defined per component and stable for its props; pitch is a number.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pitch, size]);

  return ref;
}

/** A picture from `src` redrawn as dots, contained and centred in the box. */
export function DotImage({ src, pitch = 5, className }: { src: string; pitch?: number; className?: string }) {
  const ref = useDotArt(async (ctx, w, h) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }, pitch);
  return <canvas ref={ref} aria-hidden="true" className={className} />;
}

/**
 * A fingerprint beside a felled log's cross-section, both drawn in dots: every plot carries its own
 * trace, and a tree cut after 2020 is what EUDR keeps out.
 */
// `size` is the dot radius as a share of the pitch; small values leave air between the dots, like the globe.
export function DotFingerprintLog({ pitch = 5, size = 0.42, className }: { pitch?: number; size?: number; className?: string }) {
  const ref = useDotArt((ctx, w, h) => {
    const css = getComputedStyle(document.documentElement);
    const token = (v: string, fallback: string) => css.getPropertyValue(v).trim() || fallback;
    const ink = token("--color-accent-900", "#0B2D23");
    const gold = token("--color-accent-gold", "#B8892B");
    const bark = token("--color-accent-700", "#0F3B2E");
    const s = Math.min(w / 1.7, h);
    const logX = w / 2 + s * 0.28;
    const cy = h / 2;
    const r = s * 0.42;

    // Fingerprint: concentric ridges opening to the right, broken into strokes like a print.
    ctx.strokeStyle = ink;
    ctx.lineCap = "round";
    ctx.lineWidth = s * 0.035;
    const fx = logX - r * 0.95;
    for (let k = 0; k < 4; k++) {
      const rr = r * (0.3 + k * 0.24);
      for (let seg = 0; seg < 3; seg++) {
        const a0 = Math.PI * (0.55 + seg * 0.31 + (k % 2) * 0.06);
        ctx.beginPath();
        ctx.ellipse(fx, cy, rr * 0.82, rr, 0, a0, a0 + Math.PI * 0.24);
        ctx.stroke();
      }
    }

    // Log: bark rim, then growth rings that wobble a little, and a drying crack from the rim to the pith.
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.arc(logX, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(logX, cy, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = bark;
    ctx.lineWidth = s * 0.03;
    for (let k = 1; k <= 3; k++) {
      const rr = r * 0.9 * (k / 4);
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.1) {
        const wob = 1 + Math.sin(a * 3 + k) * 0.03;
        const x = logX + Math.cos(a) * rr * wob;
        const y = cy + Math.sin(a) * rr * wob;
        if (a === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.lineWidth = s * 0.018;
    ctx.beginPath();
    ctx.moveTo(logX - r * 0.62, cy - r * 0.62);
    ctx.lineTo(logX - r * 0.08, cy - r * 0.05);
    ctx.stroke();
  }, pitch, size);
  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
