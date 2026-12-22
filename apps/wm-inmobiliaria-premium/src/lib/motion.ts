import { gsap } from "gsap";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import { imagePath, imageSrcSet } from "./paths";

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function useSwipe(move: (delta: number) => void) {
  const start = useRef<React.Touch | null>(null);
  return {
    onTouchStart(e: TouchEvent) { start.current = e.touches.length === 1 ? e.touches[0] : null; },
    onTouchCancel() { start.current = null; },
    onTouchEnd(e: TouchEvent) {
      const from = start.current;
      start.current = null;
      if (!from || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - from.clientX;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - from.clientY) * 1.5) move(dx < 0 ? 1 : -1);
    },
  };
}

// Keep the previous photograph behind the opening until the new frame decodes.
export function usePhotograph(key: string, next: string, origin = "50% 50%", fullSize = true) {
  const image = useRef<HTMLImageElement>(null);
  const previous = useRef("");
  useEffect(() => {
    const photo = image.current;
    const frame = photo?.parentElement;
    if (!photo || !frame || !fullSize) return;
    let cancelled = false;
    const mm = gsap.matchMedia();
    const warm = next === key || typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const preload = new Image();
      preload.fetchPriority = "low";
      preload.sizes = photo.sizes || "100vw";
      preload.srcset = imageSrcSet(next);
      preload.src = imagePath(next);
    });
    warm?.observe(frame);
    if (previous.current) frame.style.backgroundImage = `url("${previous.current}")`;
    photo.decode().then(() => {
      if (cancelled) return;
      const change = !!previous.current;
      previous.current = photo.currentSrc;
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (!change && (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)?.type === "back_forward") return;
        const aperture = origin.startsWith("50%") ? "inset(0 33% 0 33%)" : origin.startsWith("7") ? "inset(0 0 0 65%)" : "inset(0 65% 0 0)";
        gsap.fromTo(photo, {
          clipPath: change ? aperture : "inset(0 1.5% 0 1.5%)", scale: change ? 1.055 : 1.022,
          opacity: change ? 0.3 : 1, transformOrigin: origin,
        }, {
          clipPath: "inset(0 0% 0 0%)", scale: 1, opacity: 1, duration: change ? .63 : 1.1,
          ease: "power3.out", clearProps: "transform,clipPath,opacity", overwrite: true,
        });
      });
    }).catch(() => { /* The image retains its native alternative text. */ });
    return () => {
      cancelled = true;
      warm?.disconnect();
      mm.revert();
      frame.style.backgroundImage = "";
    };
  }, [key, next, origin, fullSize]);
  return image;
}
