import { scrollToFragment } from "../../lib/legal-navigation";

const STEP = 300;
const SKIP_STATE = "wm:gallery-skip";
type SkipOrigin = { href: string; y: number; index: number };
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
  const stage = get(".demo-stage");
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
  const compact = matchMedia("(min-width: 540px) and (max-width: 919px) and (max-height: 500px) and (orientation: landscape)");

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
    const rubroChanged = group !== groupOf(active);
    active = index;
    if (rubroChanged && compact.matches) {
      const chip = chips[group];
      const row = chip.parentElement!;
      const from = chip.getBoundingClientRect().left - row.getBoundingClientRect().left;
      if (from < 0) row.scrollLeft += from - 4;
      else if (from + chip.offsetWidth > row.clientWidth) row.scrollLeft += from + chip.offsetWidth - row.clientWidth + 4;
    }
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
      const lift = compact.matches ? 10 : 26;
      const rest = left === 0 ? 0 : lift;
      const y = incoming ? -lift + 2 * lift * drift : rest - (rest + lift) * drift;
      cards[i].style.transform = `translate3d(${x}px, ${y}px, 0) rotate(1.5deg)`;
      cards[i].style.opacity = String(incoming ? ease : 1 - ease);
    }
    render(index, time);
  }

  function update() {
    frame = 0;
    if (!pinned || phone || reduce.matches) return;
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
    if (pinned && !phone && !reduce.matches) {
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
    section.style.removeProperty("--gallery-stage-max");
    let fits = true;
    if (!phone && !reduce.matches) {
      const excess = gallery.offsetHeight + dock - innerHeight;
      if (excess > 0) {
        const height = cards[active].offsetHeight - excess;
        fits = height >= (compact.matches ? 118 : 135);
        if (fits) section.style.setProperty("--media-size", `${height}px`);
      }
    }
    const wasPinned = pinned;
    pinned = !phone && !reduce.matches && fits;
    section.toggleAttribute("data-pinned", pinned);
    if (pinned && !stacked.matches) {
      // The intro can stretch the desktop grid row after the media shrinks.
      // Keep the stage and its link within the visible part of the sticky row.
      const stageTop = stage.getBoundingClientRect().top - gallery.getBoundingClientRect().top;
      section.style.setProperty("--gallery-stage-max", `${Math.floor(innerHeight - dock - stageTop)}px`);
    }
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

  chips.forEach((chip, group) => {
    chip.setAttribute("href", chip.dataset.familyHref!);
    chip.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goTo(group * count + remembered[group]);
    });
  });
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
  const reachAlcance = () => {
    const target = document.getElementById("alcance");
    target?.focus({ preventScroll: true });
    scrollToFragment(target);
  };
  // Store the return point on the new entry only. The source entry and its
  // existing state stay untouched, and a reload at Alcance retains the return point.
  let skipOrigin: SkipOrigin | undefined = history.state?.[SKIP_STATE];
  let returning: SkipOrigin | undefined;
  skip.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== skip.hash) {
      skipOrigin = { href: location.href, y: scrollY, index: active };
      history.pushState({ ...history.state, [SKIP_STATE]: skipOrigin }, "", skip.hash);
    }
    reachAlcance();
  });
  window.addEventListener("popstate", (event) => {
    returning = skipOrigin?.href === location.href ? skipOrigin : undefined;
    skipOrigin = event.state?.[SKIP_STATE];
  });

  get(".gallery-fallback").hidden = true;
  stage.hidden = get(".features").hidden = toolbar.hidden = nav.hidden = false;
  section.style.setProperty("--gallery-travel", `${travel}px`);
  reveal([0], 0);
  render(0);
  measure(false);
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => measure(), { passive: true });
  reduce.addEventListener("change", () => measure());
  canPreview.addEventListener("change", () => measure());
  if ("ResizeObserver" in window) new ResizeObserver(() => measure()).observe(header);

  return (hash: string) => {
    if (returning) {
      const { y, index } = returning;
      returning = undefined;
      jump = undefined;
      if (!pinned) goTo(index, false);
      scrollInstant(y);
      skip.focus({ preventScroll: true });
      queue();
      return true;
    }
    if (hash === skip.hash) {
      reachAlcance();
      return true;
    }
    const group = chips.findIndex((chip) => `#${chip.dataset.demoPill}` === hash);
    const shot = cards.findIndex((card) => `#${card.id}` === hash);
    if (hash !== "#demos" && group < 0 && shot < 0) return false;
    const index = shot >= 0 ? shot : Math.max(0, group) * count;
    goTo(index, false);
    if (hash === "#demos" || !pinned) scrollToFragment(section);
    return true;
  };
}
