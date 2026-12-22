import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// One small, tiled paper sample for all the drawings. No render loop.
export function paper() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 144;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const tile = ctx.createImageData(144, 144);
  for (let i = 3; i < tile.data.length; i += 4) tile.data[i] = Math.random() * 10;
  ctx.putImageData(tile, 0, 0);
  document.body.style.setProperty("--tooth", `url(${canvas.toDataURL()})`);
}

export function compare(root: HTMLElement, signal: AbortSignal) {
  const field = root.querySelector<HTMLElement>(".compare-field")!;
  const input = field.querySelector("input")!;
  const buttons = root.querySelectorAll<HTMLButtonElement>("[data-position]");
  const cover = root.classList.contains("drawing");
  const state = { split: input.valueAsNumber };
  let manual = false;
  let tween: gsap.core.Tween | undefined;
  let intro: gsap.core.Timeline | undefined;
  const paint = (position: number) => {
    const n = Math.max(0, Math.min(100, Math.round(position)));
    root.style.setProperty("--split", `${n}%`);
    root.toggleAttribute("data-end", n === 0 || n === 100);
    input.value = String(n);
    input.setAttribute("aria-valuetext", cover ? `${n}% dibujo, ${100 - n}% fotografía` : `${n}% antes, ${100 - n}% después`);
    buttons.forEach(button => {
      const value = Number(button.dataset.position);
      const active = value === 0 || value === 100 ? n === value : n > 0 && n < 100;
      button.setAttribute("aria-pressed", String(active));
    });
  };
  const takeOver = () => {
    manual = true;
    intro?.progress(1).kill();
    intro = undefined;
    tween?.kill();
  };
  const set = (n: number, animate = false) => {
    const start = input.valueAsNumber;
    takeOver();
    if (animate && !reduced()) {
      state.split = start;
      tween = gsap.to(state, { split: n, duration: .42, ease: "power2.out", onUpdate: () => paint(state.split) });
    } else paint(n);
  };
  buttons.forEach(button => button.addEventListener("click", () => set(Number(button.dataset.position), true), { signal }));
  input.addEventListener("input", () => set(input.valueAsNumber), { signal });

  const drag = ({ clientX }: PointerEvent) => {
    const rect = field.getBoundingClientRect();
    set((clientX - rect.left) / rect.width * 100);
  };
  let startX = 0;
  let dragging = false;
  field.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    field.setPointerCapture(event.pointerId);
    startX = event.clientX;
    dragging = event.pointerType === "mouse";
    if (dragging) {
      input.focus({ preventScroll: true });
      drag(event);
    }
  }, { signal });
  field.addEventListener("pointermove", event => {
    if (!field.hasPointerCapture(event.pointerId)) return;
    if (Math.abs(event.clientX - startX) > 5) dragging = true;
    if (dragging) drag(event);
  }, { signal });
  field.addEventListener("pointerup", event => {
    if (field.hasPointerCapture(event.pointerId)) drag(event);
    dragging = false;
  }, { signal });
  signal.addEventListener("abort", () => tween?.kill(), { once: true });
  paint(state.split);
  if (!cover) return;

  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    if (manual) return;
    const lines = root.querySelectorAll<SVGPathElement>("[data-axes] path, [data-contour] path, [data-joinery] path");
    if (scrollY < 5 && !location.hash) {
      intro = gsap.timeline({ defaults: { ease: "power2.out" } });
      intro.fromTo(lines, {
        strokeDasharray: (_, path) => path.getTotalLength(),
        strokeDashoffset: (_, path) => path.getTotalLength(),
      }, { strokeDashoffset: 0, duration: .8, stagger: .01 }, 0)
        .fromTo(state, { split: 76 }, { split: 34, duration: 1.08, onUpdate: () => paint(state.split) }, .15)
        .from(root.querySelector(".front-work"), { opacity: .4, x: -14, duration: .42 }, .73);
    }
    ScrollTrigger.create({
      trigger: field, start: "top 20%", end: "center 6%",
      onUpdate: ({ progress }) => {
        if (manual) return;
        intro?.progress(1).kill();
        intro = undefined;
        paint(34 * (1 - progress));
      },
    });
    return () => { if (!manual) paint(34); };
  });
  signal.addEventListener("abort", () => mm.revert(), { once: true });
}

export function processDrawing(root: HTMLElement, signal: AbortSignal) {
  const model = root.querySelector<HTMLElement>(".model")!;
  const stack = model.querySelector<HTMLElement>(".stack")!;
  const stages = [...root.querySelectorAll<HTMLElement>("[data-stage]")];
  const modes = model.querySelectorAll<HTMLButtonElement>("[data-spread]");
  const layers = model.querySelectorAll<HTMLElement>("[data-layer]");
  const pieces = model.querySelectorAll<HTMLButtonElement>("[data-piece]");
  const label = model.querySelector<HTMLElement>("[data-ax-label]")!;
  let motion: gsap.core.Tween | undefined;
  let manual = false;
  function spread(value: number) {
    model.toggleAttribute("data-separated", Boolean(value));
    modes.forEach(btn => btn.setAttribute("aria-pressed", String(Number(btn.dataset.spread) === value)));
    motion?.kill();
    motion = gsap.to(stack, { "--spread": value, duration: reduced() ? 0 : .65, ease: "power3.inOut" });
  }
  function select(index: number) {
    label.textContent = index < 0 ? "AX." : `AX. ${String(index + 1).padStart(2,"0")} / ${String(layers.length).padStart(2,"0")}`;
    stages.forEach((summary, i) => {
      summary.closest("details")!.open = index === i;
      layers[i].toggleAttribute("data-active", index === i);
      pieces[i].setAttribute("aria-pressed", String(index === i));
    });
  }
  select(0);
  model.toggleAttribute("data-separated", true);
  pieces.forEach((piece, i) => piece.addEventListener("click", () => {
    manual = true;
    select(i);
    spread(1);
  }, { signal }));
  stages.forEach((summary, i) => summary.addEventListener("click", event => {
    event.preventDefault();
    manual = true;
    const panel = summary.closest("details")!;
    const expanded = panel.open;
    select(expanded ? -1 : i);
    spread(expanded ? 0 : 1);
    if (!expanded) {
      const bounds = panel.getBoundingClientRect();
      if (bounds.bottom > innerHeight || bounds.top < 0) {
        panel.scrollIntoView({ block: "nearest", behavior: reduced() ? "instant" : "smooth" });
      }
    }
  }, { signal }));
  modes.forEach(button => button.addEventListener("click", () => {
    manual = true;
    spread(Number(button.dataset.spread));
  }, { signal }));
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const assembly = { spread: 0 };
    gsap.to(assembly, {
      spread: 1, ease: "none",
      scrollTrigger: { trigger: model, start: "top 92%", end: "center 65%", scrub: .32 },
      onUpdate: () => { if (!manual) stack.style.setProperty("--spread", String(assembly.spread)); },
    });
    return () => { if (!manual) stack.style.setProperty("--spread", "1"); };
  });
  signal.addEventListener("abort", () => { motion?.kill(); mm.revert(); }, { once: true });
}
