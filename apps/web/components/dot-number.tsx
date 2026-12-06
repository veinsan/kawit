"use client";

import { useEffect, useRef } from "react";

const DURATION_MS = 1800;

const format = (n: number, decimals: number) =>
  new Intl.NumberFormat("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);

/**
 * A figure drawn as a dot matrix that counts up from 0 every time it scrolls into view, and stays as dots.
 * The real text stays in the DOM, transparent once the dots are drawn, so readers, crawlers and copy-paste
 * get the figure as is; without JavaScript the text simply shows. Reduced motion draws the final dots at once.
 */
export function DotNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const textRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const final = `${prefix}${format(value, decimals)}${suffix}`;

  useEffect(() => {
    const text = textRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const sample = document.createElement("canvas");
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    if (!text || !canvas || !ctx || !sctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let current = 0; // the value shown now, redrawn as-is on resize

    const label = (n: number) => `${prefix}${format(n, decimals)}${suffix}`;

    // Rasterise the label in the element's own font, then redraw it as a grid of dots.
    const draw = (n: number) => {
      current = n;
      const style = getComputedStyle(text);
      const w = Math.ceil(text.offsetWidth);
      const h = Math.ceil(text.offsetHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sample.width = w;
      sample.height = h;
      sctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      sctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
      sctx.textBaseline = "middle";
      sctx.fillText(label(n), 0, h / 2);
      const pixels = sctx.getImageData(0, 0, w, h).data;
      // A fine grid and nearly touching dots keep the strokes legible while still reading as dots.
      const step = Math.max(2.5, Number.parseFloat(style.fontSize) / 22);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = style.color;
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          if (pixels[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] < 90) continue;
          ctx.beginPath();
          ctx.arc(x, y, step * 0.46, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const count = () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const frame = (now: number) => {
        const t = Math.min(1, (now - start) / DURATION_MS);
        draw(value * (1 - 2 ** (-10 * t))); // expo out, the page's signature ease
        if (t < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    let ready = false;
    let inView = false;
    void document.fonts.ready.then(() => {
      // Wait for the web font, or the dots would trace the fallback font's shapes.
      ready = true;
      text.style.opacity = "0";
      canvas.style.opacity = "1";
      draw(reduced ? value : 0);
      if (inView && !reduced) count();
    });

    // Count again each time the figure comes back into view; reset to 0 once it has fully left.
    const io = new IntersectionObserver(
      ([entry]) => {
        const wasInView = inView;
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.6;
        if (!ready || reduced) return;
        if (inView && !wasInView) count();
        else if (!entry.isIntersecting) {
          cancelAnimationFrame(raf);
          draw(0);
        }
      },
      { threshold: [0, 0.6] },
    );
    io.observe(text);
    const ro = new ResizeObserver(() => ready && draw(current));
    ro.observe(text);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, decimals, prefix, suffix]);

  return (
    <span className={`relative inline-block ${className ?? ""}`}>
      <span ref={textRef}>{final}</span>
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full opacity-0" />
    </span>
  );
}
