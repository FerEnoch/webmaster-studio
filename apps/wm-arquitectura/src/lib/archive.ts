import { gsap } from "gsap";
import { reduced } from "./drawing";

export function archive(root: HTMLElement, signal: AbortSignal) {
  const filters = root.querySelectorAll<HTMLButtonElement>("[data-filter]");
  const modes = root.querySelectorAll<HTMLButtonElement>("[data-view]");
  const entries = [...root.querySelectorAll<HTMLElement>(".entry")];
  let transition: gsap.core.Tween | undefined;
  const reflow = (update: () => void) => {
    transition?.progress(1).kill();
    const before = entries.map(node => node.getBoundingClientRect());
    update();
    const visible = entries.filter(entry => !entry.hidden);
    root.querySelector("[data-count]")!.textContent = `${visible.length} ${visible.length === 1 ? "obra" : "obras"}`;
    if (reduced()) return;
    const offsets = visible.map(entry => {
      const prior = before[entries.indexOf(entry)];
      const current = entry.getBoundingClientRect();
      return prior.height ? Math.max(-80, Math.min(80, prior.top - current.top)) : 0;
    });
    transition = gsap.from(visible, {
      y: i => offsets[i], clipPath: "inset(0 8% 0 0)", opacity: .55,
      duration: .38, ease: "power2.out", stagger: .04, clearProps: "transform,clipPath,opacity",
    });
  };
  filters.forEach(button => button.addEventListener("click", () => reflow(() => {
    filters.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    entries.forEach(entry => {
      entry.hidden = button !== filters[0] && button.dataset.filter !== entry.dataset.category;
    });
  }), { signal }));
  modes.forEach(button => button.addEventListener("click", () => reflow(() => {
    modes.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    root.dataset.mode = button.dataset.view;
  }), { signal }));
  signal.addEventListener("abort", () => transition?.kill(), { once: true });
}

export function gallery(root: HTMLElement, signal: AbortSignal) {
  const viewer = root.querySelector("dialog")!;
  const images = [...viewer.querySelectorAll("img")];
  const close = viewer.querySelector<HTMLButtonElement>("[data-close]")!;
  let index = 0;
  let origin: HTMLElement | undefined;
  const show = (position: number) => {
    index = (position + images.length) % images.length;
    images.forEach((image,i) => { image.hidden = i !== index; });
    if (images.length > 1) {
      viewer.querySelector("[data-caption]")!.textContent = `${index ? "Antes" : "Después"} · ${index + 1} / ${images.length}`;
    }
  };
  root.querySelectorAll<HTMLElement>("[data-enlarge]").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    origin = link;
    show(Number(link.dataset.enlarge));
    viewer.showModal();
    close.focus();
  }, { signal }));
  viewer.addEventListener("close", () => origin?.focus({ preventScroll: true }), { signal });
  close.addEventListener("click", () => viewer.close(), { signal });
  viewer.querySelector("[data-prev]")?.addEventListener("click", () => show(index - 1), { signal });
  viewer.querySelector("[data-next]")?.addEventListener("click", () => show(index + 1), { signal });
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") show(index + 1);
    if (event.key === "ArrowLeft") show(index - 1);
  }, { signal });
  if (images.length === 1) return;
  const slides = viewer.querySelector<HTMLElement>(".slides")!;
  let start: Touch | undefined;
  slides.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : undefined;
  }, { signal, passive: true });
  slides.addEventListener("touchmove", event => {
    if (!start || event.touches.length !== 1) return;
    // A native fling after a swipe can consume the next tap on Close.
    const touch = event.touches[0];
    if (event.cancelable && Math.abs(touch.clientX - start.clientX) > Math.abs(touch.clientY - start.clientY)) {
      event.preventDefault();
    }
  }, { signal, passive: false });
  slides.addEventListener("touchend", event => {
    if (!start) return;
    const dx = start.clientX - event.changedTouches[0].clientX;
    const dy = start.clientY - event.changedTouches[0].clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy))) show(index + Math.sign(dx));
    start = undefined;
  }, { signal });
  slides.addEventListener("touchcancel", () => { start = undefined; }, { signal });
}
