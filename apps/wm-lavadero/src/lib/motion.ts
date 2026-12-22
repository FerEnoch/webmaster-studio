import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function animateHome(signal: AbortSignal) {
  const hero = document.querySelector<HTMLElement>(".cover")!;
  const media = gsap.matchMedia();
  signal.addEventListener("abort", () => media.revert());

  media.add("(prefers-reduced-motion: no-preference)", () => {
    if (scrollY > 0 || document.hidden) return;
    // Start from a legible print. The diagonal highlight passes over it once.
    const intro = gsap.timeline({ defaults: { ease: "power3.out", duration: .72 } });
    intro.from(hero.querySelector("picture"), { scale: 1.07 }, 0)
      .from(hero.querySelectorAll("h1 span"), {
        xPercent: -3, stagger: .08, opacity: .65,
        clipPath: "polygon(-10% -20%, 75% -20%, 61% 120%, -10% 120%)",
      }, 0)
      .from(hero.querySelector(".intro"), { y: 14, opacity: .6 }, .18)
      .from(hero.querySelector(".badge"), { rotate: -10, scale: .65, opacity: .6 }, .22);
    const pause = () => intro.paused(document.hidden || hero.getBoundingClientRect().bottom < 0);
    const observer = new IntersectionObserver(pause);
    observer.observe(hero);
    document.addEventListener("visibilitychange", pause);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
  });

  media.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
    const shift = (e: PointerEvent) => {
      hero.style.setProperty("--dx", `${(e.clientX / innerWidth - .5) * 18}px`);
      hero.style.setProperty("--dy", `${(e.clientY / innerHeight - .5) * 12}px`);
    };
    const reset = () => {
      hero.style.removeProperty("--dx");
      hero.style.removeProperty("--dy");
    };
    hero.addEventListener("pointermove", shift);
    hero.addEventListener("pointerleave", reset);
    return () => {
      hero.removeEventListener("pointermove", shift);
      hero.removeEventListener("pointerleave", reset);
      reset();
    };
  });

  media.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
    const story = document.querySelector<HTMLElement>(".story")!;
    const shots = story.querySelectorAll("figure img");
    const steps = story.querySelectorAll("li");
    const run = gsap.timeline({
      scrollTrigger: { trigger: steps[0], endTrigger: steps[steps.length - 1], start: "center center", end: "center center", scrub: true },
      defaults: { ease: "none" },
    });
    shots.forEach((shot, index) => {
      if (!index) return;
      run.fromTo(shot, { clipPath: "polygon(0 0,0 0,-20% 100%,0 100%)", scale: 1.06 },
        { clipPath: "polygon(0 0,120% 0,100% 100%,0 100%)", scale: 1, duration: .6 }, index - .8);
    });
    run.fromTo(story.querySelector(".track"), { scaleY: 0 }, { scaleY: 1, duration: steps.length - 1 }, 0);
  });
}
