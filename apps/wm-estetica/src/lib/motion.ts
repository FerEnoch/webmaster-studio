import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { mountGlass } from "./glass/controller";

gsap.registerPlugin(ScrollTrigger);

export function init() {
  const events = new AbortController();
  const { signal } = events;
  const mast = document.querySelector<HTMLElement>(".mast")!;
  const toggle = mast.querySelector<HTMLButtonElement>(".menu-toggle")!;
  function menu(open: boolean) {
    toggle.setAttribute("aria-expanded", String(open));
    mast.classList.toggle("open", open);
  }
  toggle.addEventListener("click", () => menu(!mast.classList.contains("open")), { signal });
  document.addEventListener("click", e => {
    if (!(e.target instanceof Node && toggle.contains(e.target))) menu(false);
  }, { signal });
  mast.addEventListener("focusout", e => {
    if (e.relatedTarget instanceof Node && !mast.contains(e.relatedTarget)) menu(false);
  }, { signal });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && mast.classList.contains("open")) {
      menu(false);
      toggle.focus();
    }
  }, { signal });
  const compact = () => mast.classList.toggle("compact", scrollY > 36);
  compact();
  window.addEventListener("scroll", compact, { signal, passive: true });
  const hero = document.querySelector<HTMLElement>("[data-wm-hero]");
  const dispose = hero ? mountGlass(hero) : undefined;
  const motion = gsap.matchMedia();
  motion.add("(prefers-reduced-motion: no-preference)", () => {
    if (hero) {
      gsap.from(".mast .brand, .cover-title > span, .cover-note", {
        duration: 0.75, y: 12, opacity: 0.68, stagger: 0.07, ease: "power3.out",
      });
      gsap.from(".sculpture", { scale: 0.94, rotate: -4, ease: "power2.out", duration: 1.1 });
      gsap.to(hero, { "--travel": 1, ease: "none", scrollTrigger: {
        trigger: hero, start: "top top", end: "bottom top", scrub: true,
      } });
    }
    const steps = document.querySelector(".booking .steps");
    if (steps) gsap.from(steps, { y: 8, opacity: .65, duration: .4, ease: "power2.out" });
    gsap.utils.toArray<HTMLElement>("[data-photo]").forEach(frame => {
      gsap.from(frame.querySelector("img"), {
        scale: 1.065, duration: 1.05, ease: "power2.out",
        scrollTrigger: { trigger: frame, start: "top 92%", once: true },
      });
    });
  });
  return () => {
    events.abort();
    motion.revert();
    dispose?.();
  };
}
