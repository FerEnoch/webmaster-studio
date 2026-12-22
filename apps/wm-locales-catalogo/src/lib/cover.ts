import { appUrl } from "./urls";
import { COLECCIONES } from "./products";

export function bindCover(signal: AbortSignal) {
  const cover = document.querySelector<HTMLElement>("[data-cover]")!;
  const folder = cover.querySelector<HTMLElement>("[data-folder]")!;
  const sheets = [...cover.querySelectorAll<HTMLElement>("[data-sheet]")];
  const index = [...cover.querySelectorAll<HTMLButtonElement>("[data-index]")];
  const folio = cover.querySelector<HTMLElement>("[data-folio]")!;
  const link = cover.querySelector<HTMLAnchorElement>("[data-collection-link]")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let current = sheets.findIndex((s) => !s.hidden && !s.inert);
  let finishing = 0;
  const settle = () => {
    clearTimeout(finishing);
    sheets.forEach((sheet, i) => {
      sheet.hidden = i !== current;
      sheet.inert = false;
      sheet.classList.remove("turn-in", "turn-out");
    });
  };

  function choose(next: number) {
    const target = (next + sheets.length) % sheets.length;
    if (target === current) return;
    settle();
    const old = sheets[current];
    const sheet = sheets[target];
    current = target;
    sheet.hidden = false;
    old.inert = true;
    if (!reduced.matches) {
      old.classList.add("turn-out");
      sheet.classList.add("turn-in");
      finishing = window.setTimeout(settle, 585);
    } else settle();
    index.forEach((button, i) => button.setAttribute("aria-pressed", String(i === current)));
    link.href = appUrl("/colecciones#" + COLECCIONES[current].id);
    folio.textContent = "0" + (current + 1) + " / 03";
    folio.setAttribute("aria-label", COLECCIONES[current].nombre + ", " + (current + 1) + " de 3");
  }

  for (const [i, button] of index.entries()) {
    button.addEventListener("click", () => choose(i), { signal });
  }
  cover.querySelectorAll<HTMLElement>("[data-step]").forEach((button) => {
    button.addEventListener("click", () => choose(current + Number(button.dataset.step)), { signal });
  });
  cover.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const moveFocus = index.includes(document.activeElement as HTMLButtonElement) || folder.contains(document.activeElement);
    choose(current + (event.key === "ArrowRight" ? 1 : -1));
    if (moveFocus) index[current].focus({ preventScroll: true });
  }, { signal });

  let start: { x: number; y: number } | undefined;
  let rect: DOMRect | undefined;
  let frame = 0;
  const reset = () => {
    cancelAnimationFrame(frame);
    rect = undefined;
    folder.style.removeProperty("--tilt");
    folder.style.removeProperty("--lift");
  };
  folder.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && event.isPrimary) start = { x: event.clientX, y: event.clientY };
  }, { signal });
  folder.addEventListener("pointercancel", () => { start = undefined; }, { signal });
  folder.addEventListener("pointerup", (event) => {
    if (!start || event.pointerType !== "touch") return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    start = undefined;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.6) choose(current + (x < 0 ? 1 : -1));
  }, { signal });
  folder.addEventListener("pointerenter", () => { rect = folder.getBoundingClientRect(); }, { signal });
  folder.addEventListener("pointermove", (event) => {
    if (reduced.matches || event.pointerType !== "mouse" || !rect) return;
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      folder.style.setProperty("--tilt", (x * 3).toFixed(2) + "deg");
      folder.style.setProperty("--lift", (y * -10).toFixed(1) + "px");
    });
  }, { signal });
  folder.addEventListener("pointerleave", reset, { signal });
  reduced.addEventListener("change", reset, { signal });
  signal.addEventListener("abort", () => { reset(); settle(); }, { once: true });
}
