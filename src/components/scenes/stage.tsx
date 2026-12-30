"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { SceneElement } from "@/components/scenes/canvas";
import type { SceneModel } from "@/components/scenes/parts";

const SceneCanvas = dynamic(() => import("@/components/scenes/canvas"), { ssr: false });
const Film = dynamic(() => import("@/components/scenes/film"), { ssr: false });

/** /?scenes=on shows the 3D scenes even where the browser draws them without a graphics card. */
export const forced = () => new URLSearchParams(location.search).get("scenes") === "on";

/** Slow phones, data saving, reduced motion and missing WebGL get the still pictures instead. */
export function canRunScenes() {
  if (forced()) return true;
  const { deviceMemory = 8, connection } = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.hardwareConcurrency <= 2 || deviceMemory <= 2 || connection?.saveData) return false;
  return Boolean(document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }));
}

/** Lays one 3D canvas behind its children: a film when they hold a [data-film] section, otherwise their [data-scene] sections. */
export function Stage({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [scenes, setScenes] = useState<{ stage: HTMLElement; film: HTMLElement | null; list: SceneElement[] } | null>(null);
  const [still, setStill] = useState(false);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const stage = root.current!;
    // Waits for the page to settle, so the 3D code never competes with the first paint.
    const start = () => {
      if (!canRunScenes()) return setStill(true);
      const list = [...stage.querySelectorAll<HTMLElement>("[data-scene]")].map((element) => ({ model: element.dataset.scene as SceneModel, element, side: element.dataset.side === "left" ? -1 as const : 1 as const }));
      const film = stage.querySelector<HTMLElement>("[data-film]");
      if (film || list.length) setScenes({ stage, film, list });
    };
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(start, 200);
      return () => clearTimeout(timer);
    }
    const handle = requestIdleCallback(start, { timeout: 1500 });
    return () => cancelIdleCallback(handle);
  }, []);

  // A film loads its model shortly before it comes into view, and frees the graphics memory once it is far away.
  const film = scenes?.film;
  useEffect(() => {
    if (!film) return;
    const watcher = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "150% 0px" });
    watcher.observe(film);
    return () => watcher.disconnect();
  }, [film]);

  const stop = () => {
    if (forced()) return;
    // The section gets much shorter without its film, so a visitor in the middle of it goes back to its start.
    if (film && scrollY > film.offsetTop && scrollY < film.offsetTop + film.offsetHeight) film.scrollIntoView();
    setStill(true);
  };

  return (
    <div ref={root} className="stage relative isolate" data-still={still || undefined}>
      {scenes && !still && (
        <div className="pointer-events-none sticky top-0 -mb-[100svh] h-svh">
          {scenes.film ? near && <Film section={scenes.film} onTooSlow={stop} /> : <SceneCanvas scenes={scenes.list} stage={scenes.stage} onTooSlow={stop} />}
        </div>
      )}
      {children}
    </div>
  );
}
