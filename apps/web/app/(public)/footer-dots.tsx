"use client";

import { useEffect, useRef } from "react";

type HorizonDot = {
  x: number;
  y: number;
  nx: number;
  ny: number;
  phase: number;
};

export function FooterDotField() {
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
    let dots: HorizonDot[] = [];
    let pointerX = -9999;
    let pointerY = -9999;
    let raf = 0;
    let visible = false;

    const rebuild = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const spacing = 22;
      const nextDots: HorizonDot[] = [];
      for (let x = spacing * 0.5; x < width; x += spacing) {
        const nx = x / width;
        for (let y = spacing * 0.5; y < height; y += spacing) {
          const ny = y / height;
          // Concentrate along the lower highland horizon band & subtle outer edges,
          // keeping the upper CTA zone clean for 7:1+ typography contrast.
          if (ny < 0.34) continue;
          nextDots.push({
            x,
            y,
            nx,
            ny,
            phase: x * 0.011 + y * 0.008,
          });
        }
      }
      dots = nextDots;
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        // Layered Bandung highland silhouette wave
        const ridgeY =
          0.74 +
          0.07 * Math.sin(d.nx * 5.2 + t * 0.35) +
          0.04 * Math.cos(d.nx * 11.4 - t * 0.5);
        const bandDist = Math.abs(d.ny - ridgeY);
        const ridgeWeight = Math.max(0, 1 - bandDist / 0.28);
        const bottomFade = Math.max(0, (d.ny - 0.34) / 0.66);
        const baseMask = Math.max(ridgeWeight * ridgeWeight, bottomFade * bottomFade * 0.42);
        if (baseMask < 0.03) continue;

        const wave = 0.5 + 0.5 * Math.sin(d.phase - t * 1.15);
        const distPtr = Math.hypot(d.x - pointerX, d.y - pointerY);
        const ptrBoost = distPtr < 150 ? (1 - distPtr / 150) * 0.55 : 0;

        const lift = ptrBoost * 4;
        const r = (0.9 + wave * 1.2 + ptrBoost * 1.5) * (0.65 + baseMask * 0.45);
        const alpha = Math.min(0.58, (0.08 + wave * 0.28 + ptrBoost * 0.45) * baseMask);

        const isGold = ptrBoost > 0.22 || (wave > 0.84 && ridgeWeight > 0.6);
        const isWhite = !isGold && wave > 0.72;
        if (isGold) {
          ctx.fillStyle = `rgba(217, 169, 78, ${alpha * 1.1})`;
        } else if (isWhite) {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.75})`;
        } else {
          ctx.fillStyle = `rgba(116, 181, 149, ${alpha})`;
        }

        ctx.beginPath();
        ctx.arc(d.x, d.y - lift, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const ro = new ResizeObserver(() => {
      rebuild();
      if (reduced) draw(1.2);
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
      draw(1.2);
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

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 size-full" />;
}
