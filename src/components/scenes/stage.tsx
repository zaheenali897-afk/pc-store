"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { SceneElement } from "@/components/scenes/canvas";
import type { ModelName } from "@/lib/settings";

const SceneCanvas = dynamic(() => import("@/components/scenes/canvas"), { ssr: false });

/** /?scenes=on shows the 3D scenes even where the browser draws them without a graphics card. */
const forced = () => new URLSearchParams(location.search).get("scenes") === "on";

/** Slow phones, data saving, reduced motion and missing WebGL get the still pictures instead. */
function canRunScenes() {
  if (forced()) return true;
  const { deviceMemory = 8, connection } = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.hardwareConcurrency <= 2 || deviceMemory <= 2 || connection?.saveData) return false;
  return Boolean(document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }));
}

export function Stage({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [scenes, setScenes] = useState<{ stage: HTMLElement; list: SceneElement[] } | null>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const stage = root.current!;
    // Waits for the page to settle, so the 3D code never competes with the first paint.
    const start = () => {
      if (!canRunScenes()) return setStill(true);
      const list = [...stage.querySelectorAll<HTMLElement>("[data-scene]")].map((element) => ({ model: element.dataset.scene as ModelName, element, side: element.dataset.side === "left" ? -1 as const : 1 as const }));
      if (list.length) setScenes({ stage, list });
    };
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(start, 200);
      return () => clearTimeout(timer);
    }
    const handle = requestIdleCallback(start, { timeout: 1500 });
    return () => cancelIdleCallback(handle);
  }, []);

  useEffect(() => {
    if (!scenes || still || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let stop = () => {};
    let cancelled = false;
    void Promise.all([import("lenis"), import("gsap"), import("gsap/ScrollTrigger")]).then(([{ default: Lenis }, { default: gsap }, { ScrollTrigger }]) => {
      if (cancelled) return;
      const lenis = new Lenis({ anchors: true, lerp: 0.11 });
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      stop = () => { gsap.ticker.remove(tick); lenis.destroy(); };
    });
    return () => { cancelled = true; stop(); };
  }, [scenes, still]);

  return (
    <div ref={root} className="stage relative isolate" data-still={still || undefined}>
      {scenes && !still && (
        <div className="pointer-events-none sticky top-0 -mb-[100svh] h-svh">
          <SceneCanvas scenes={scenes.list} stage={scenes.stage} onTooSlow={() => setStill(!forced())} />
        </div>
      )}
      {children}
    </div>
  );
}
