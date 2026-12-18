"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { type PointerEvent, useEffect, useRef, useState } from "react";

gsap.registerPlugin(ScrollTrigger);

/**
 * Site-wide inertial scroll & parallax engine:
 * 1. Runs subtle Lenis smooth wheel scrolling synced with GSAP ScrollTrigger.
 * 2. Smoothly lerps raw window.scrollY into smoothY at 60/120fps so parallax
 *    and --scroll-y / --scroll-progress / --scroll-hero glide cleanly.
 * 3. Runs subtle GSAP ScrollTrigger batch reveals on non-landing pages.
 * 4. Renders a zero-gutter floating overlay scrollbar synced to smoothY with click & drag scrubbing.
 */
export function ScrollExperience() {
  const pathname = usePathname();
  const [scrollable, setScrollable] = useState(false);
  const [active, setActive] = useState(false);
  const [dragging, setDragging] = useState(false);

  const lenisRef = useRef<Lenis | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const dragState = useRef({ active: false, grabOffsetY: 0, thumbH: 64 });

  const isWorkspace = pathname.startsWith("/eksportir") || pathname.startsWith("/petani");

  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let targetY = window.scrollY;
    let smoothY = window.scrollY;
    let hasScrolled = false;
    let lenis: Lenis | null = null;
    let onGsapTick: ((time: number) => void) | null = null;

    // Keep Lenis silky smooth scroll on editorial/public pages; use native GPU compositor
    // scroll on data-dense workspace routes (/eksportir, /petani) so WebGL maps and tables never stutter.
    if (!reduced && !isWorkspace) {
      lenis = new Lenis({
        lerp: 0.14,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1,
        autoRaf: false,
        prevent: (node) => node.classList.contains("maplibregl-canvas") || Boolean(node.closest(".maplibregl-map")),
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      onGsapTick = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(onGsapTick);
      gsap.ticker.lagSmoothing(0);
    }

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

      // Only mutate [data-parallax] inline styles once the user actually scrolls on non-workspace pages.
      if (!hasScrolled || isWorkspace) return;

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
      if (reduced || isWorkspace || dragState.current.active) {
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
    const onResize = () => {
      lenis?.resize();
      kick(false);
    };

    // Re-measure Lenis & floating scrollbar whenever streaming <Suspense> content,
    // accordions (<details>), or async data changes the document height.
    let roRaf = 0;
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (roRaf) return;
            roRaf = window.requestAnimationFrame(() => {
              roRaf = 0;
              if (lenis) {
                lenis.resize();
                ScrollTrigger.refresh();
              }
              kick(false);
            });
          })
        : null;
    ro?.observe(document.body);

    // Defer initial DOM style writes past React hydration to avoid SSR/client style attribute mismatches.
    const initTimer = window.setTimeout(() => onResize(), 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.clearTimeout(initTimer);
      if (roRaf) window.cancelAnimationFrame(roRaf);
      ro?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (onGsapTick) gsap.ticker.remove(onGsapTick);
      if (lenis) {
        lenis.destroy();
        lenisRef.current = null;
      }
    };
  }, [isWorkspace]);

  useEffect(() => {
    lenisRef.current?.resize();
    if (pathname === "/" || isWorkspace) {
      if (pathname === "/") ScrollTrigger.refresh();
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const main = document.getElementById("konten-utama");
    if (!main) return;

    let refreshRaf = 0;
    let ctx: gsap.Context | null = null;
    // Wait past streaming <Suspense> hydration before GSAP mutates inline styles on Server Component nodes.
    const hydrateTimer = window.setTimeout(() => {
      ctx = gsap.context(() => {
        const rawCandidates = Array.from(
          main.querySelectorAll<HTMLElement>(":scope > header, :scope article, :scope section, :scope li"),
        );
        const targets = rawCandidates.filter((el) => {
          if (el.closest(".maplibregl-map") || el.closest("[data-reveal]") || el.closest("[data-split]")) return false;
          if (el.className.includes("sticky") || el.querySelector(".sticky")) return false;
          if (el.tagName === "SECTION" && el.querySelector("article, li")) return false;
          return !rawCandidates.some((other) => other !== el && other.contains(el) && !(other.tagName === "SECTION" && other.querySelector("article, li")));
        });

        if (targets.length === 0) return;

        const belowFold = targets.filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
        if (belowFold.length > 0) {
          gsap.set(belowFold, { y: 14, autoAlpha: 0 });
        }

        ScrollTrigger.batch(targets, {
          start: "top 92%",
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { y: 14, autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: 0.48,
                ease: "expo.out",
                stagger: 0.055,
                overwrite: "auto",
                clearProps: "transform,opacity,visibility",
              },
            ),
        });

        refreshRaf = window.requestAnimationFrame(() => {
          lenisRef.current?.resize();
          ScrollTrigger.refresh();
        });
      }, main);
    }, 120);

    return () => {
      window.clearTimeout(hydrateTimer);
      if (refreshRaf) window.cancelAnimationFrame(refreshRaf);
      ctx?.revert();
    };
  }, [pathname, isWorkspace]);

  function scrollFromPointer(clientY: number, grabOffsetY: number) {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const { thumbH } = dragState.current;
    const travel = Math.max(1, rect.height - thumbH);
    const ratio = Math.min(1, Math.max(0, (clientY - rect.top - grabOffsetY) / travel));
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(ratio * max, { immediate: true });
    } else {
      window.scrollTo({ top: ratio * max, behavior: "auto" });
    }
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
