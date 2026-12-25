// The page and the shared Stardust component listen to the same scene control;
// neither owns or restarts the other's clock.
export const SCENE_PAUSE_EVENT = "orbital:scene-pause";

export function initHeroScene(hero: HTMLElement, gsap: any) {
  const arc = hero.querySelector(".arc");
  const glint = arc?.querySelector(".arc-glint");
  const orbit = arc?.querySelector(".sat-orbit");
  const toggle = hero.querySelector<HTMLButtonElement>(".motion-toggle");
  const label = toggle?.querySelector("span");
  const icon = toggle?.querySelector("path");
  if (!arc || !glint || !orbit || !toggle || !label || !icon) return;

  const paused = () => hero.dataset.scenePaused === "true";
  toggle.addEventListener("click", () => {
    const next = !paused();
    hero.dataset.scenePaused = String(next);
    label.textContent = next ? "Reanudar escena" : "Pausar escena";
    icon.setAttribute("d", next ? "M5.5 3.5 12 8l-6.5 4.5z" : "M6 3.5v9m4-9v9");
    hero.dispatchEvent(new Event(SCENE_PAUSE_EVENT));
  });

  // MatchMedia reverts the scene to the composed CSS pose when the OS setting
  // changes, without touching the gallery, section reveals or scroll history.
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const canvas = gsap.timeline({
      scrollTrigger: { trigger: document.body, start: 0, end: "max", scrub: true },
    });
    canvas.fromTo(".canvas-grid", { yPercent: -3, xPercent: -1.5 }, { yPercent: 3, xPercent: 1.5, ease: "none" }, 0);
    canvas.fromTo(".canvas-wash", { yPercent: -2.5, xPercent: -1, scale: 1 }, { yPercent: 2.5, xPercent: 1, scale: 1.03, ease: "none" }, 0);
    const contact = document.querySelector(".sec--contacto");
    const fade = contact && gsap.fromTo(".canvas-grid", { opacity: 0.9 }, {
      opacity: 0.55, ease: "none",
      scrollTrigger: { trigger: contact, start: "top bottom", end: "center center", scrub: true },
    });

    const glow = gsap.fromTo(".canvas-glow", { xPercent: -3, yPercent: 2, opacity: 0.85 }, {
      xPercent: 3, yPercent: -2, opacity: 1, duration: 16, ease: "sine.inOut", yoyo: true, repeat: -1, paused: true,
    });

    const tilt = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true },
    });
    tilt.fromTo(arc, { rotation: -10, rotationX: 69, rotationY: -14 },
      { rotation: 10, rotationX: 69, rotationY: -14 }, 0);
    tilt.fromTo(glint, { strokeDashoffset: 9 }, { strokeDashoffset: 2 }, 0);

    const spin = gsap.fromTo(orbit, { rotation: -32 }, {
      rotation: 328, duration: 40, repeat: -1, ease: "none", paused: true,
    });
    const triggers = [canvas.scrollTrigger, tilt.scrollTrigger, fade?.scrollTrigger].filter(Boolean);
    let visible = typeof IntersectionObserver !== "function";
    const syncClocks = () => {
      glow.paused(document.hidden || paused());
      spin.paused(document.hidden || paused() || !visible);
    };
    const syncScene = () => {
      for (const trigger of triggers) {
        if (paused()) {
          // Keep the painted pose; the active page layout and its pins stay put.
          trigger.disable(false);
        } else {
          trigger.enable(false);
          trigger.update();
        }
      }
      syncClocks();
    };

    const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncClocks();
    }) : null;
    observer?.observe(hero);
    document.addEventListener("visibilitychange", syncClocks);
    hero.addEventListener(SCENE_PAUSE_EVENT, syncScene);
    toggle.hidden = false;
    syncScene();

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncClocks);
      hero.removeEventListener(SCENE_PAUSE_EVENT, syncScene);
      toggle.hidden = true;
    };
  });
}
