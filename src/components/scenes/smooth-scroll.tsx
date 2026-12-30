"use client";

import { useEffect } from "react";
import { canRunScenes } from "@/components/scenes/stage";

/** Eases the mouse wheel on the homepage, so the scenes glide. Touch screens already do this themselves. */
export function SmoothScroll() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || !canRunScenes()) return;
    let stop = () => {};
    let cancelled = false;
    void Promise.all([import("lenis"), import("gsap"), import("gsap/ScrollTrigger")]).then(([{ default: Lenis }, { default: gsap }, { ScrollTrigger }]) => {
      if (cancelled) return;
      const lenis = new Lenis({ anchors: true, lerp: 0.09 });
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      stop = () => { gsap.ticker.remove(tick); lenis.destroy(); };
    });
    return () => { cancelled = true; stop(); };
  }, []);
  return null;
}
