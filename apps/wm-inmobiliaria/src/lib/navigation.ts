import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { findProperty } from "./catalog";

gsap.registerPlugin(ScrollTrigger);
let cleanup: (() => void) | undefined;

function setup() {
  cleanup?.();
  const events = new AbortController();
  const { signal } = events;
  const toggle = document.querySelector<HTMLButtonElement>(".menu-toggle")!;
  const menu = document.getElementById("menu")!;
  function setMenu(open: boolean) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menu");
    menu.dataset.open = String(open);
    menu.hidden = !open;
  }
  toggle.addEventListener("click", () => {
    setMenu(Boolean(menu.hidden));
    if (!menu.hidden) menu.querySelector("a")?.focus({ preventScroll: true });
  }, { signal });
  document.addEventListener("keydown", event => {
    if (!menu.hidden && event.key === "Escape") {
      setMenu(false);
      toggle.focus();
    }
  }, { signal });
  document.addEventListener("click", e => {
    if (e.target instanceof Element && !toggle.contains(e.target)) setMenu(false);
  }, { signal });
  document.addEventListener("focusin", e => {
    if (e.target instanceof Node && !menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  }, { signal });
  matchMedia("(min-width: 960px)").addEventListener("change", () => setMenu(false), { signal });

  const mm = gsap.matchMedia();
  cleanup = () => { events.abort(); mm.revert(); };
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    for (const el of document.querySelectorAll("[data-reveal]")) {
      gsap.from(el, { clipPath: "inset(0 10% 0 0)", duration: .65, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true }, clearProps: "clipPath" });
    }
  });
}

// Name only the actual source/target pair, even when a home appears twice.
let transitionId: string | undefined;
document.addEventListener("click", e => {
  if (!(e.target instanceof Element) || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const link = e.target.closest("a");
  const id = link?.pathname.split("/").filter(Boolean).at(-1);
  const img = link?.closest(".windows, [data-property]")?.querySelector<HTMLElement>('[data-layer="0"] img, .card-image img');
  if (img && id && findProperty(id) && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    transitionId = id;
    img.style.viewTransitionName = `foto-${id}`;
  }
}, true);
document.addEventListener("astro:before-swap", () => cleanup?.());
document.addEventListener("astro:after-swap", () => {
  if (transitionId) document.querySelector<HTMLElement>(".detail-photos")?.style.setProperty("--photo-transition", `foto-${transitionId}`);
  transitionId = undefined;
});
document.addEventListener("astro:page-load", setup);
