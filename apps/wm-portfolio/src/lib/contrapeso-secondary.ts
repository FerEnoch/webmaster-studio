/** 04: el link es la fuente de verdad del grupo y del destino del scroll. */
export function setupSecondaryPage() {
  const groups = [...document.querySelectorAll<HTMLDetailsElement>("#catalogue > details[data-rubro]")];
  const legal = document.querySelector<HTMLDetailsElement>("#legal");
  const byKey = new Map(groups.map((group) => [group.dataset.rubro, group]));
  const byOldKey = new Map(groups.map((group) => [group.dataset.wmRubroGrupo, group]));
  const cards = new Map([...document.querySelectorAll<HTMLElement>("[data-wm-rubro-card]")]
    .map((card) => [card.dataset.wmRubroCard, card]));
  const legalIds = new Set(["legal", "terminos", "privacidad", "precios", "defensa"]);
  const select = (selected?: HTMLDetailsElement | null) => {
    for (const group of groups) group.open = group === selected;
  };
  const scrollTo = (target?: Element | null) => target?.scrollIntoView({ block: "start", behavior: "instant" });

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
    select(target);
    if (legalIds.has(id) && legal) legal.open = true;
    const legacyVariant = oldCard && !byOldKey.has(requested) && !byKey.has(requested);
    scrollTo(legacyVariant ? oldCard : target ?? document.getElementById(id));
  };

  for (const group of groups) {
    group.querySelector("summary")?.addEventListener("click", (event) => {
      // Sin script el summary conserva su comportamiento nativo. Con script,
      // una misma acción actualiza el grupo y crea una sola entrada de historial.
      event.preventDefault();
      const next = group.open ? undefined : group;
      select(next);
      const url = new URL(location.href);
      if (next?.dataset.rubro) url.searchParams.set("rubro", next.dataset.rubro);
      else url.searchParams.delete("rubro");
      url.hash = "soluciones";
      if (url.href !== location.href) history.pushState(null, "", url);
      (window as any).ScrollTrigger?.refresh();
    });
  }
  history.scrollRestoration = "manual";
  window.addEventListener("popstate", applyURL);
  window.addEventListener("hashchange", applyURL);
  window.addEventListener("pageshow", (event) => { if (event.persisted) applyURL(); });
  // Un segundo clic en el mismo enlace también debe abrir Legal si el usuario lo cerró.
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (link instanceof HTMLAnchorElement && link.href === location.href && legalIds.has(location.hash.slice(1))) applyURL();
  });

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
