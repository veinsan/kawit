"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";

/**
 * Site-wide inertial scroll & parallax engine:
 * 1. Smoothly lerps raw window.scrollY into smoothY at 60/120fps so mouse-wheel notches
 *    never make parallax jump — every layer glides with silky deceleration.
 * 2. Updates --scroll-y, --scroll-progress, --scroll-hero, and data-scrolled on <html>.
 * 3. Drives every [data-parallax="<px>"] element with smooth vertical offset + soft enter/exit fade.
 * 4. Renders a zero-gutter floating overlay scrollbar synced to smoothY with click & drag scrubbing.
 */
export function ScrollExperience() {
  const [scrollable, setScrollable] = useState(false);
  const [active, setActive] = useState(false);
  const [dragging, setDragging] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const dragState = useRef({ active: false, grabOffsetY: 0, thumbH: 64 });

  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let targetY = window.scrollY;
    let smoothY = window.scrollY;
    let hasScrolled = false;

    const applyFrame = (y: number) => {
      const vh = window.innerHeight || 1;
      const sh = root.scrollHeight || vh;
      const max = Math.max(0, sh - vh);
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      const hero = Math.min(1, Math.max(0, y / Math.max(1, vh * 0.78)));

      root.dataset.scrolled = targetY > 24 ? "true" : "false";

      const isScrollable = max > 40;
      setScrollable((prev) => (prev === isScrollable ? prev : isScrollable));

      const track = trackRef.current;
      const thumb = thumbRef.current;
      if (track && thumb && isScrollable) {
        const trackH = track.clientHeight;
        const thumbH = Math.max(48, Math.min(trackH * 0.55, (vh / sh) * trackH));
        const travel = Math.max(0, trackH - thumbH);
        const top = ratio * travel;
        dragState.current.thumbH = thumbH;
        thumb.style.height = `${thumbH.toFixed(1)}px`;
        thumb.style.transform = `translate3d(0, ${top.toFixed(2)}px, 0)`;
      }

      if (reduced) {
        root.style.setProperty("--scroll-y", "0px");
        root.style.setProperty("--scroll-progress", "0");
        root.style.setProperty("--scroll-hero", "0");
        return;
      }

      root.style.setProperty("--scroll-y", `${y.toFixed(2)}px`);
      root.style.setProperty("--scroll-progress", ratio.toFixed(5));
      root.style.setProperty("--scroll-hero", hero.toFixed(5));

      // Only mutate [data-parallax] inline styles once the user actually scrolls
      // so React SSR/hydration on Server Component nodes can never see an unexpected style attribute.
      if (!hasScrolled) return;

      // Smooth inertial parallax + gentle enter/exit fade on every [data-parallax] element.
      const deltaY = targetY - y;
      const nodes = document.querySelectorAll<HTMLElement>("[data-parallax]");
      for (const el of nodes) {
        const speed = Number(el.dataset.parallax) || 24;
        const rect = el.getBoundingClientRect();
        // Compensate bounding rect by (targetY - smoothY) so position is computed against smoothY.
        const smoothTop = rect.top + deltaY;
        const smoothBottom = rect.bottom + deltaY;
        if (smoothBottom < -180 || smoothTop > vh + 180) continue;

        const center = smoothTop + rect.height * 0.5;
        const normalized = Math.max(-1.15, Math.min(1.15, (center - vh * 0.5) / (vh * 0.65)));
        const distFromCenter = Math.abs(normalized);
        // Full opacity across the comfortable reading band, gently fading near viewport edges.
        const opacity = Math.max(0.18, Math.min(1, 1.38 - distFromCenter * 0.85));
        const scale = Math.max(0.965, Math.min(1, 1.015 - distFromCenter * 0.035));

        el.style.setProperty("--py-scroll", `${(normalized * speed).toFixed(2)}px`);
        el.style.setProperty("--p-opacity", opacity.toFixed(3));
        el.style.setProperty("--p-scale", scale.toFixed(4));
      }
    };

    const tick = () => {
      frame = 0;
      if (reduced || dragState.current.active) {
        smoothY = targetY;
        applyFrame(smoothY);
        return;
      }

      const diff = targetY - smoothY;
      if (Math.abs(diff) > 0.35) {
        smoothY += diff * 0.11;
        applyFrame(smoothY);
        frame = window.requestAnimationFrame(tick);
      } else {
        smoothY = targetY;
        applyFrame(smoothY);
      }
    };

    const kick = (fromScroll: boolean) => {
      targetY = window.scrollY;
      if (fromScroll) {
        hasScrolled = true;
        setActive(true);
        if (hideTimer.current) window.clearTimeout(hideTimer.current);
        hideTimer.current = window.setTimeout(() => setActive(false), 950);
      }
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const onScroll = () => kick(true);
    const onResize = () => kick(false);

    // Defer initial DOM style writes past React hydration to avoid SSR/client style attribute mismatches.
    const initTimer = window.setTimeout(() => kick(false), 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.clearTimeout(initTimer);
      if (frame) window.cancelAnimationFrame(frame);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  function scrollFromPointer(clientY: number, grabOffsetY: number) {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const { thumbH } = dragState.current;
    const travel = Math.max(1, rect.height - thumbH);
    const ratio = Math.min(1, Math.max(0, (clientY - rect.top - grabOffsetY) / travel));
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: ratio * max, behavior: "auto" });
  }

  function onTrackPointerDown(e: PointerEvent<HTMLDivElement>) {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;

    const thumbRect = thumb.getBoundingClientRect();
    const hitThumb = e.clientY >= thumbRect.top && e.clientY <= thumbRect.bottom;
    const grabOffsetY = hitThumb ? e.clientY - thumbRect.top : dragState.current.thumbH * 0.5;

    dragState.current.active = true;
    dragState.current.grabOffsetY = grabOffsetY;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    scrollFromPointer(e.clientY, grabOffsetY);
  }

  function onTrackPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragState.current.active) return;
    scrollFromPointer(e.clientY, dragState.current.grabOffsetY);
  }

  function onTrackPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDragging(false);
  }

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      onPointerDown={onTrackPointerDown}
      onPointerMove={onTrackPointerMove}
      onPointerUp={onTrackPointerUp}
      onPointerCancel={onTrackPointerUp}
      className={`group/sb fixed inset-y-2 right-1 z-50 w-4 cursor-pointer touch-none select-none transition-opacity duration-300 print:hidden ${
        scrollable
          ? dragging || active
            ? "opacity-100"
            : "opacity-45 hover:opacity-100"
          : "pointer-events-none opacity-0"
      }`}
    >
      {/* Subtle floating track pill that appears only on hover or drag */}
      <div
        className={`pointer-events-none absolute inset-y-0 right-0.5 w-2.5 rounded-full bg-ink/8 backdrop-blur-xs transition-opacity duration-200 ${
          dragging ? "opacity-100" : "opacity-0 group-hover/sb:opacity-100"
        }`}
      />

      {/* Smooth GPU-translated floating thumb */}
      <div
        ref={thumbRef}
        className={`pointer-events-none absolute top-0 right-0.5 rounded-full shadow-[0_2px_10px_rgba(15,59,46,0.28)] ring-1 ring-white/35 transition-[width,background-image,box-shadow] duration-200 ${
          dragging
            ? "w-2.5 bg-gradient-to-b from-accent-gold via-accent-500 to-accent-700 shadow-[0_4px_14px_rgba(184,137,43,0.45)]"
            : "w-1.5 bg-gradient-to-b from-accent-700 via-accent-500 to-accent-gold group-hover/sb:w-2.5"
        }`}
      />
    </div>
  );
}
