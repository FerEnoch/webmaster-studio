import { scrollToFragment } from "../../lib/legal-navigation";

const STEP = 300;
const clamp = (value: number, max = 1) => Math.max(0, Math.min(value, max));
const scrollInstant = (top: number) => window.scrollTo({ top, behavior: "instant" });

export function initDemoGallery(onReflow: () => void) {
  const section = document.querySelector<HTMLElement>("#demos")!;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => section.querySelector<T>(selector)!;
  const all = <T extends HTMLElement = HTMLElement>(selector: string) => [...section.querySelectorAll<T>(selector)];
  const gallery = get(".gallery");
  const track = get(".gallery-track");
  const controls = get(".gallery-controls");
  const cards = all<HTMLElement>(".card-demo");
  const images = all<HTMLImageElement>(".card-demo img");
  const chips = all<HTMLAnchorElement>("[data-demo-pill]");
  const features = all<HTMLButtonElement>(".features button");
  const deck = get(".gallery-deck");
  const toolbar = get(".gallery-toolbar");
  const nav = get(".shot-nav");
  const prev = get("[data-prev]");
  const next = get("[data-next]");
  const output = get("output");
  const bar = get(".progress-track");
  const label = get("[data-progress-rubro]");
  const pct = get("[data-progress-pct]");
  const modes = get(".gallery-modes");
  const [desktop, mobile] = all(".gallery-modes button");
  const preview = get(".phone-preview");
  const screen = get(".phone-screen");
  const phoneImage = get<HTMLImageElement>(".phone-screen img");
  const demo = get<HTMLAnchorElement>(".demo-link");
  const header = document.querySelector<HTMLElement>("[data-wm-header]")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const stacked = matchMedia("(max-width: 919px)");
  const canPreview = matchMedia("(min-width: 920px) and (hover: hover) and (pointer: fine)");

  const count = features.length;
  const last = cards.length - 1;
  const travel = (last + .5) * STEP;
  const groupOf = (index: number) => Math.floor(index / count);
  const remembered = chips.map(() => 0);
  let active = 0;
  let dock = 0;
  let pinned = false;
  let phone = false;
  let shown: number[] = [0];
  let frame = 0;
  let jump: { from: number; to: number; y: number; at: number } | undefined;
  const start = () => Math.ceil(track.getBoundingClientRect().top + scrollY - dock);

  function render(index: number, time = index) {
    const group = groupOf(index);
    const groupStart = group * count;
    const shot = index % count;
    active = index;
    remembered[group] = shot;
    chips.forEach((chip, i) => {
      if (i === group) chip.setAttribute("aria-current", "true");
      else chip.removeAttribute("aria-current");
    });
    features.forEach((button, i) => {
      const card = cards[groupStart + i];
      if (button.textContent !== card.dataset.feature) button.textContent = card.dataset.feature!;
      button.disabled = phone;
      if (i === shot && !phone) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
      if (phone) button.removeAttribute("aria-controls");
      else button.setAttribute("aria-controls", card.id);
    });
    const counter = `${String(shot + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;
    if (output.textContent !== counter) output.textContent = counter;
    prev.setAttribute("aria-disabled", String(!index));
    next.setAttribute("aria-disabled", String(index === last));
    const name = chips[group].textContent!.trim();
    const progress = clamp((time - groupStart) / (count - 1));
    const percent = `${Math.round(progress * 100)} %`;
    bar.firstElementChild!.setAttribute("style", `transform: scaleX(${progress})`);
    if (bar.getAttribute("aria-valuetext") !== `${name} — ${percent}`) {
      bar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
      bar.setAttribute("aria-valuetext", `${name} — ${percent}`);
      label.textContent = name;
      pct.textContent = percent;
    }
    demo.setAttribute("href", cards[index].dataset.demo!);
    if (phone && phoneImage.getAttribute("src") !== cards[index].dataset.phone) {
      phoneImage.src = cards[index].dataset.phone!;
      phoneImage.alt = cards[index].dataset.phoneAlt!;
      screen.scrollTop = 0;
    }
  }

  function reveal(indices: number[], index: number) {
    for (const old of shown) if (!indices.includes(old)) cards[old].hidden = true;
    for (const i of indices) {
      const image = images[i];
      if (!image.hasAttribute("src")) image.src = image.dataset.src!;
      cards[i].hidden = false;
      cards[i].inert = i !== index;
      if (i === index) cards[i].removeAttribute("aria-hidden");
      else cards[i].setAttribute("aria-hidden", "true");
    }
    shown = indices;
  }

  // The same whole-card crossing is sampled by native scroll in either direction
  // and played once between the two endpoints of a direct selection.
  function cross(left: number, right: number, phase: number, time: number) {
    const t = clamp((phase - .5) * 2);
    const ease = 1 - (1 - t) ** 3;
    const drift = (1 - Math.cos(t * Math.PI)) / 2;
    const index = ease >= .5 ? right : left;
    reveal(t === 0 ? [left] : t === 1 ? [right] : [left, right], index);
    for (const i of shown) {
      const incoming = i === right && right !== left;
      const x = 170 * (incoming ? 1 - ease : -ease);
      const rest = left === 0 ? 0 : 26;
      const y = incoming ? -26 + 52 * drift : rest - (rest + 26) * drift;
      cards[i].style.transform = `translate3d(${x}px, ${y}px, 0) rotate(1.5deg)`;
      cards[i].style.opacity = String(incoming ? ease : 1 - ease);
    }
    render(index, time);
  }

  function update() {
    frame = 0;
    if (!pinned || phone) return;
    if (jump && scrollY !== jump.y) jump = undefined;
    if (jump) {
      const { from, to, at } = jump;
      const t = clamp((performance.now() - at) / 420);
      cross(Math.min(from, to), Math.max(from, to), .5 + .5 * (from < to ? t : 1 - t), from + (to - from) * t);
      if (t < 1) queue();
      else jump = undefined;
    } else {
      const time = clamp((scrollY - start()) / STEP, last);
      const left = Math.floor(time);
      cross(left, Math.min(last, left + 1), time - left, time);
    }
  }
  function queue() { if (!frame && pinned && !phone) frame = requestAnimationFrame(update); }

  function goTo(index: number, animate = true) {
    if (index < 0 || index > last) return;
    jump = undefined;
    if (pinned && !phone) {
      scrollInstant(start() + STEP * index);
      if (animate && active !== index) jump = { from: active, to: index, y: scrollY, at: performance.now() };
      queue();
    } else {
      reveal([index], index);
      cards[index].style.removeProperty("transform");
      cards[index].style.removeProperty("opacity");
      render(index);
    }
  }

  function measure(keepPosition = true) {
    const oldStart = start();
    const offset = scrollY - oldStart;
    const inside = pinned && offset >= 0 && offset <= travel;
    modes.hidden = !canPreview.matches;
    if (phone && modes.hidden) {
      switchMode(false);
      return;
    }
    const headerHeight = header.offsetHeight;
    document.documentElement.style.setProperty("--wm-header-h", `${headerHeight}px`);
    dock = headerHeight + 4 - (stacked.matches ? controls.offsetTop - 4 : 0);
    section.style.setProperty("--gallery-top", `${dock}px`);
    section.style.removeProperty("--media-size");
    let fits = true;
    if (!phone && !reduce.matches) {
      const excess = gallery.offsetHeight + dock - innerHeight;
      if (excess > 0) {
        const height = cards[active].offsetHeight - excess;
        fits = height >= 135;
        if (fits) section.style.setProperty("--media-size", `${height}px`);
      }
    }
    const wasPinned = pinned;
    pinned = !phone && !reduce.matches && fits;
    section.toggleAttribute("data-pinned", pinned);
    if (!pinned) goTo(active, false);
    if (keepPosition && inside && pinned) scrollInstant(start() + offset);
    if (wasPinned !== pinned || oldStart !== start()) onReflow();
    queue();
  }

  function switchMode(usePhone: boolean) {
    if (phone === usePhone || (usePhone && modes.hidden)) return;
    phone = usePhone;
    jump = undefined;
    preview.hidden = !phone;
    deck.hidden = phone;
    // Preserve the toolbar geometry when hiding the arrows in phone mode.
    nav.style.visibility = phone ? "hidden" : "";
    desktop.setAttribute("aria-pressed", String(!phone));
    mobile.setAttribute("aria-pressed", String(phone));
    render(active);
    measure(false);
    if (phone) scrollInstant(start());
    else goTo(active, false);
    onReflow();
  }

  chips.forEach((chip, group) => chip.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo(group * count + remembered[group]);
  }));
  features.forEach((button, i) => button.addEventListener("click", () => goTo(groupOf(active) * count + i)));
  prev.addEventListener("click", () => goTo(active - 1));
  next.addEventListener("click", () => goTo(active + 1));
  section.addEventListener("keydown", (event) => {
    if (phone || event.altKey || event.ctrlKey || event.metaKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    goTo(active + (event.key === "ArrowRight" ? 1 : -1));
  });
  desktop.addEventListener("click", () => switchMode(false));
  mobile.addEventListener("click", () => switchMode(true));
  screen.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    switchMode(false);
    desktop.focus({ preventScroll: true });
  });
  const skip = get<HTMLAnchorElement>(".gallery-skip");
  skip.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== skip.hash) history.pushState(history.state, "", skip.hash);
    const target = document.getElementById("alcance");
    target?.focus({ preventScroll: true });
    scrollToFragment(target);
  });

  toolbar.hidden = nav.hidden = false;
  section.style.setProperty("--gallery-travel", `${travel}px`);
  render(0);
  measure(false);
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => measure(), { passive: true });
  reduce.addEventListener("change", () => measure());
  canPreview.addEventListener("change", () => measure());
  if ("ResizeObserver" in window) new ResizeObserver(() => measure()).observe(header);

  return (hash: string) => {
    const group = chips.findIndex((chip) => `#${chip.dataset.demoPill}` === hash);
    const shot = cards.findIndex((card) => `#${card.id}` === hash);
    if (hash !== "#demos" && group < 0 && shot < 0) return false;
    const index = shot >= 0 ? shot : Math.max(0, group) * count;
    goTo(index, false);
    if (hash === "#demos" || !pinned) scrollToFragment(section);
    return true;
  };
}
