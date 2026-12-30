"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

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

/** Lays a 3D canvas behind the [data-film] section it holds. */
export function Stage({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [film, setFilm] = useState<HTMLElement | null>(null);
  const [still, setStill] = useState(false);
  const [near, setNear] = useState(false);

  useEffect(() => {
    // Waits for the page to settle, so the 3D code never competes with the first paint.
    const start = () => {
      if (!canRunScenes()) return setStill(true);
      setFilm(root.current!.querySelector<HTMLElement>("[data-film]"));
    };
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(start, 200);
      return () => clearTimeout(timer);
    }
    const handle = requestIdleCallback(start, { timeout: 1500 });
    return () => cancelIdleCallback(handle);
  }, []);

  // A film loads its model shortly before it comes into view, and frees the graphics memory once it is far away.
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
      {film && !still && (
        <div className="pointer-events-none sticky top-0 -mb-[100svh] h-svh">
          {near && <Film section={film} onTooSlow={stop} />}
        </div>
      )}
      {children}
    </div>
  );
}
