import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function initMotion() {
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    for (const target of document.querySelectorAll<HTMLElement>("[data-reveal]")) {
      gsap.from(target, {
        x: -20,
        opacity: 0.35,
        ease: "power3.out",
        duration: 0.58,
        clearProps: "opacity,transform",
        scrollTrigger: { trigger: target, start: "top 92%", once: true },
      });
    }
    for (const target of document.querySelectorAll<SVGPathElement>("[data-gauge]")) {
      gsap.from(target, {
        strokeDashoffset: 100,
        ease: "power2.out",
        duration: 0.85,
        scrollTrigger: { trigger: target.closest("svg"), start: "top 90%", once: true },
      });
    }
  });
  return () => media.revert();
}
