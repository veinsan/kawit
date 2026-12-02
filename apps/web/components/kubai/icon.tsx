"use client";

import { useEffect, useRef } from "react";
import { cx } from "@/utils/cx";
import { KUBAI, type KubaiName } from "./icons-data";
import { attach } from "./motion.js";

/** A Kubai line icon. Its hover motion plays when the link, button, or label around it is
 * hovered or focused, so the whole control animates its icon, not just the glyph. */
export function KIcon({ name, size = 20, className }: { name: KubaiName; size?: number; className?: string }) {
  const host = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = host.current;
    const svg = el?.querySelector("svg");
    const fx = KUBAI[name].fx;
    if (!el || !svg || !fx) return;
    const motion = attach(svg, fx);
    const trigger = el.closest("a, button, label, summary") ?? el;
    const on = () => motion.hover(true);
    const off = () => motion.hover(false);
    trigger.addEventListener("pointerenter", on);
    trigger.addEventListener("pointerleave", off);
    trigger.addEventListener("focusin", on);
    trigger.addEventListener("focusout", off);
    return () => {
      trigger.removeEventListener("pointerenter", on);
      trigger.removeEventListener("pointerleave", off);
      trigger.removeEventListener("focusin", on);
      trigger.removeEventListener("focusout", off);
    };
  }, [name]);

  return (
    <span
      ref={host}
      aria-hidden="true"
      className={cx("inline-flex shrink-0 [&>svg]:size-full [&>svg]:overflow-visible", className)}
      style={{ width: size, height: size }}
      // Generated, trusted markup (icons-data.ts), never user input.
      dangerouslySetInnerHTML={{ __html: KUBAI[name].svg }}
    />
  );
}
