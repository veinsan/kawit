"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { type ReactNode, useRef } from "react";

gsap.registerPlugin(useGSAP);

/**
 * Pulls its child toward the pointer while the pointer is near, then springs back.
 * Fine pointers only; touch screens and reduced motion get the plain button.
 * `strength` is the share of the pointer's offset the button follows (0.35 = 35%).
 */
export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const root = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        // Premium motion: a quick follow, a slower elastic settle (motion-design: enter > exit).
        const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" });
        const y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          x((e.clientX - (r.left + r.width / 2)) * strength);
          y((e.clientY - (r.top + r.height / 2)) * strength);
        };
        const leave = () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.45)" });
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        return () => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // Padding widens the pull zone around the button; the negative margin keeps the layout unchanged.
  return (
    <span ref={root} className={`-m-3 inline-flex p-3 will-change-transform ${className ?? ""}`}>
      {children}
    </span>
  );
}
