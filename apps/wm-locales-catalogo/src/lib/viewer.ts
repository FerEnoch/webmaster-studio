export function bindViewer(signal: AbortSignal) {
  const photo = document.querySelector<HTMLImageElement>(".inspect img")!;
  const enlarge = document.querySelector<HTMLButtonElement>("[data-enlarge]")!;
  const lens = document.querySelector<HTMLElement>("[data-loupe]")!;
  const dialog = document.querySelector<HTMLDialogElement>("#visor")!;
  const viewport = dialog.querySelector<HTMLElement>("[data-viewport]")!;
  const source = viewport.querySelector("template")!.content.querySelector("img")!;
  const scale = dialog.querySelector<HTMLElement>("[data-scale]")!;
  const plus = dialog.querySelector<HTMLButtonElement>('[data-zoom="1"]')!;
  const minus = dialog.querySelector<HTMLButtonElement>('[data-zoom="-1"]')!;
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));
  const max = source.width || 960;
  let bounds: DOMRect | undefined;
  let frame = 0;
  const hide = () => {
    cancelAnimationFrame(frame);
    bounds = undefined;
    lens.hidden = true;
  };
  // The frame and the original share the same 4:5 ratio. No object-fit crop.
  photo.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    bounds = photo.getBoundingClientRect();
    if (bounds.width >= max) { hide(); return; }
    lens.style.backgroundImage = `url("${source.src}")`;
    lens.style.backgroundSize = max + "px auto";
  }, { signal });
  photo.addEventListener("pointermove", (e) => {
    if (!bounds) return;
    const { width, height, left, top } = bounds;
    const x = e.clientX - left;
    const y = e.clientY - top;
    const r = Math.min(88, width / 4);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      lens.hidden = false;
      const dx = clamp(x - r, 0, width - 2 * r);
      const dy = clamp(y - r, 0, height - 2 * r);
      lens.style.width = 2 * r + "px";
      lens.style.transform = `translate(${dx}px,${dy}px)`;
      lens.style.backgroundPosition = `${x - dx - x * max / width}px ${y - dy - y * max / width}px`;
    });
  }, { signal });
  photo.addEventListener("pointerleave", hide, { signal });
  window.addEventListener("scroll", hide, { passive: true, signal });

  let width = 0, height = 0, level = 0, x = 0, y = 0;
  let drag: { x: number; y: number } | undefined;
  let original = viewport.querySelector<HTMLImageElement>("img");
  function render() {
    if (!original) return;
    const fit = Math.min(max, width, height * .8);
    const size = fit + (max - fit) * level / 4;
    const xLimit = Math.max(0, (size - width) / 2);
    const yLimit = Math.max(0, (size * 1.25 - height) / 2);
    x = clamp(x, -xLimit, xLimit);
    y = clamp(y, -yLimit, yLimit);
    original.style.width = size + "px";
    original.style.transform = `translate(${x}px,${y}px)`;
    scale.textContent = Math.round(100 * size / fit) + " %";
    plus.disabled = level === 4 || fit === max;
    minus.disabled = !level;
    viewport.classList.toggle("draggable", level > 0);
  }
  function reset() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    level = x = y = 0;
    render();
  }
  const zoom = (delta: number) => { level = clamp(level + delta, 0, 4); render(); };
  const observer = new ResizeObserver(() => {
    if (dialog.open && (width !== viewport.clientWidth || height !== viewport.clientHeight)) reset();
  });
  const open = () => {
    hide();
    if (!original) {
      original = source.cloneNode(true) as HTMLImageElement;
      viewport.append(original);
    }
    dialog.showModal();
    reset();
    observer.observe(viewport);
    viewport.focus({ preventScroll: true });
  };
  enlarge.addEventListener("click", open, { signal });
  photo.addEventListener("click", () => { enlarge.focus({ preventScroll: true }); open(); }, { signal });
  dialog.querySelector("[data-close]")!.addEventListener("click", () => dialog.close(), { signal });
  dialog.addEventListener("close", () => {
    observer.disconnect();
    drag = undefined;
    enlarge.focus({ preventScroll: true });
  }, { signal });
  plus.addEventListener("click", () => zoom(1), { signal });
  minus.addEventListener("click", () => zoom(-1), { signal });
  dialog.querySelector("[data-recenter]")!.addEventListener("click", reset, { signal });
  dialog.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case "+": case "=": zoom(1); break;
      case "-": zoom(-1); break;
      case "0": reset(); break;
      case "ArrowLeft": x += 48; break;
      case "ArrowRight": x -= 48; break;
      case "ArrowUp": y += 48; break;
      case "ArrowDown": y -= 48; break;
      default: return;
    }
    e.preventDefault();
    render();
  }, { signal });
  viewport.addEventListener("pointerdown", (e) => {
    if (!level || !e.isPrimary) return;
    viewport.setPointerCapture(e.pointerId);
    drag = { x: e.clientX - x, y: e.clientY - y };
  }, { signal });
  viewport.addEventListener("pointermove", (e) => {
    if (!drag || !e.isPrimary) return;
    x = e.clientX - drag.x;
    y = e.clientY - drag.y;
    render();
  }, { signal });
  viewport.addEventListener("lostpointercapture", () => { drag = undefined; }, { signal });
  signal.addEventListener("abort", () => { observer.disconnect(); hide(); dialog.close(); }, { once: true });
}
