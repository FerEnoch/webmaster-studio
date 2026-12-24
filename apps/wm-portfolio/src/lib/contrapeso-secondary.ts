import { openLegalFragment, scrollToFragment } from "./legal-navigation";

/** 04: el link es la fuente de verdad del grupo y del destino del scroll. */
export function setupSecondaryPage() {
  const catalogue = document.getElementById("catalogue");
  const groups = [...(catalogue?.querySelectorAll<HTMLDetailsElement>(":scope > details[data-rubro]") ?? [])];
  const byKey = new Map(groups.map((group) => [group.dataset.rubro, group]));
  const byOldKey = new Map(groups.map((group) => [group.dataset.wmRubroGrupo, group]));
  const cards = new Map([...document.querySelectorAll<HTMLElement>("[data-wm-rubro-card]")]
    .map((card) => [card.dataset.wmRubroCard, card]));
  const select = (selected?: HTMLDetailsElement | null) => {
    for (const group of groups) group.open = group === selected;
  };

  const applyURL = () => {
    const url = new URL(location.href);
    const id = url.hash.slice(1);
    const requested = url.searchParams.get("rubro") ?? "";
    const useQuery = !id || id === "soluciones" || id === "catalogue";
    const oldCard = useQuery ? cards.get(requested) : undefined;
    const key = id.startsWith("grupo-") ? id.slice(6) : useQuery ? requested : "";
    const target = byKey.get(key) ?? byOldKey.get(key) ?? oldCard?.closest<HTMLDetailsElement>("details");
    if (useQuery && url.searchParams.has("rubro") && !target) {
      url.searchParams.delete("rubro");
      history.replaceState(history.state, "", url);
    }
    // Los enlaces y el historial necesitan el destino en su posición final antes de desplazar.
    if (catalogue) catalogue.dataset.restoring = "";
    select(target);
    const legalTarget = openLegalFragment(id);
    const legacyVariant = oldCard && !byOldKey.has(requested) && !byKey.has(requested);
    scrollToFragment(legacyVariant ? oldCard : target ?? legalTarget ?? document.getElementById(id));
    if (catalogue) {
      void catalogue.offsetHeight;
      delete catalogue.dataset.restoring;
    }
  };

  const updateSelection = (next?: HTMLDetailsElement) => {
    select(next);
    const url = new URL(location.href);
    if (next?.dataset.rubro) url.searchParams.set("rubro", next.dataset.rubro);
    else url.searchParams.delete("rubro");
    url.hash = "soluciones";
    if (url.href !== location.href) history.pushState(null, "", url);
    (window as any).ScrollTrigger?.refresh();
  };

  for (const group of groups) {
    const summary = group.querySelector("summary");
    // Sin script el summary conserva su comportamiento nativo.
    summary?.addEventListener("click", (event) => {
      event.preventDefault();
      updateSelection(group.open ? undefined : group);
    });
    group.addEventListener("transitionend", (event) => {
      // Al terminar el pliegue, recalcular también las secciones que quedaron más abajo.
      if (event.pseudoElement === "::details-content" && event.propertyName === "grid-template-rows") {
        (window as any).ScrollTrigger?.refresh();
      }
    });
    group.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !group.open) return;
      event.preventDefault();
      summary?.focus();
      updateSelection();
    });
  }
  history.scrollRestoration = "manual";
  window.addEventListener("popstate", applyURL);
  window.addEventListener("hashchange", applyURL);
  window.addEventListener("pageshow", (event) => { if (event.persisted) applyURL(); });

  applyURL();
  if (document.readyState !== "complete") {
    const firstURL = location.href;
    const initial = new AbortController();
    for (const event of ["pointerdown", "wheel", "keydown", "touchstart"]) {
      window.addEventListener(event, () => initial.abort(), { passive: true, signal: initial.signal });
    }
    window.addEventListener("load", () => {
      if (location.href === firstURL) applyURL();
      initial.abort();
    }, { once: true, signal: initial.signal });
  }
  setupReveals();
}

function setupReveals() {
  const root = document.documentElement;
  const { gsap, ScrollTrigger } = window as any;
  try {
    if (!root.classList.contains("anim") || !gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    for (const block of document.querySelectorAll("[data-reveal-group]")) {
      const items = block.querySelectorAll("[data-reveal]");
      if (!items.length) continue;
      gsap.fromTo(items, { y: 24, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.7, ease: "power2.out", stagger: 0.08,
        scrollTrigger: { trigger: block, start: "top 80%", once: true },
      });
    }
  } catch {
    gsap?.set("[data-reveal]", { clearProps: "opacity,transform" });
  } finally {
    root.classList.remove("anim");
  }
}
