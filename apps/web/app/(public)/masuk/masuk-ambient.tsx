"use client";

import { useEffect, useRef } from "react";

type Dot = {
  x: number;
  y: number;
  mask: number; // 0..1 corner weight
  phase: number;
};

export function MasukAmbientDots() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    let width = 0;
    let height = 0;
    let dots: Dot[] = [];
    let pointerX = -9999;
    let pointerY = -9999;
    let raf = 0;
    let visible = true;

    const rebuild = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const spacing = 20;
      const radiusBL = Math.min(width, height) * 0.56;
      const radiusBR = Math.min(width, height) * 0.56;
      const nextDots: Dot[] = [];

      for (let x = spacing * 0.5; x < width; x += spacing) {
        for (let y = spacing * 0.5; y < height; y += spacing) {
          // Localized organically to bottom-left and bottom-right corners
          const dBL = Math.hypot(x, height - y);
          const dBR = Math.hypot(width - x, height - y);
          const wBL = Math.max(0, 1 - dBL / radiusBL);
          const wBR = Math.max(0, 1 - dBR / radiusBR);
          const mask = Math.max(wBL * wBL, wBR * wBR);
          if (mask < 0.04) continue;
          nextDots.push({
            x,
            y,
            mask,
            phase: x * 0.014 + y * 0.012,
          });
        }
      }
      dots = nextDots;
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const wave = 0.5 + 0.5 * Math.sin(d.phase - t * 1.1);
        const distPtr = Math.hypot(d.x - pointerX, d.y - pointerY);
        const ptrBoost = distPtr < 140 ? (1 - distPtr / 140) * 0.45 : 0;

        const r = (0.9 + wave * 1.35 + ptrBoost * 1.2) * (0.65 + d.mask * 0.45);
        const alpha = Math.min(0.42, (0.08 + wave * 0.24 + ptrBoost * 0.35) * d.mask);

        const isGold = wave > 0.78 || ptrBoost > 0.18;
        ctx.fillStyle = isGold
          ? `rgba(184, 137, 43, ${alpha * 1.05})`
          : `rgba(15, 59, 46, ${alpha})`;

        ctx.beginPath();
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const ro = new ResizeObserver(() => {
      rebuild();
      if (reduced) draw(0.8);
    });
    ro.observe(canvas);
    rebuild();

    const visIo = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    visIo.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      if (reduced) return;
      const rect = canvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    if (reduced) {
      draw(0.8);
    } else {
      const start = performance.now();
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (!visible) return;
        draw((now - start) / 1000);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      visIo.disconnect();
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />;
}
