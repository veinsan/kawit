"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

// Brand motion identity (motion-design skill, Premium archetype; timings measured on the reference in docs/design-dna/primero.json):
// one signature ease, reveals at 0.6 s, a 0.08 s stagger, distance kept short.
const EASE = "expo.out";
const REVEAL = 0.6;
const STAGGER = 0.08;

/**
 * Scroll reveals for the landing's paper sheet, driven by data attributes so the sections stay server components:
 * - `data-split`: a heading rises line by line from behind a mask;
 * - `data-reveal`: the element's direct children rise and fade in, staggered.
 * Everything is visible without JavaScript and under reduced motion; ScrollTrigger runs only for no-preference.
 */
export function LandingMotion() {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>("[data-split]").forEach((heading) => {
        SplitText.create(heading, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 105,
              duration: REVEAL + 0.2,
              ease: EASE,
              stagger: STAGGER,
              scrollTrigger: { trigger: heading, start: "top 85%", once: true },
            }),
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((group) => {
        gsap.from(group.children, {
          y: 28,
          autoAlpha: 0,
          duration: REVEAL,
          ease: EASE,
          stagger: STAGGER,
          scrollTrigger: { trigger: group, start: "top 85%", once: true },
        });
      });
    });
    return () => mm.revert();
  });

  return null;
}
