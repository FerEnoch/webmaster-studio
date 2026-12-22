import { COLORS, filterQuery, filteredStock, matchesFilters, productById, readFilters, stockLabel } from "./products";

export function bindCatalogue(signal: AbortSignal) {
  const form = document.querySelector<HTMLFormElement>("#filtros")!;
  const grid = document.querySelector<HTMLElement>("[data-productos]")!;
  const samples = [...grid.querySelectorAll<HTMLElement>("[data-producto]")];
  const controls = [...form.querySelectorAll<HTMLSelectElement>("select")];
  const views = [...document.querySelectorAll<HTMLButtonElement>("[data-view]")];
  const toggle = document.querySelector<HTMLButtonElement>("[data-toggle-filters]")!;
  const swatch = form.querySelector<HTMLElement>("[data-swatch]")!;
  const count = document.querySelector<HTMLElement>("[data-filtro-cuenta]")!;
  const criteria = toggle.querySelector<HTMLElement>("[data-criteria]")!;
  const chips = document.querySelector<HTMLElement>("[data-chips]")!;
  const empty = document.querySelector<HTMLElement>("[data-filtro-vacio]")!;
  const narrow = matchMedia("(max-width: 699px)");
  const params = new URLSearchParams(location.search);
  const expand = (open: boolean) => {
    toggle.setAttribute("aria-expanded", String(open));
    form.hidden = !open;
  };
  expand(!narrow.matches);
  form.dataset.ready = "true";
  narrow.addEventListener("change", () => expand(!narrow.matches), { signal });
  toggle.addEventListener("click", () => expand(Boolean(form.hidden)), { signal });
  const close = () => { expand(false); toggle.focus(); };
  form.querySelector("[data-apply]")!.addEventListener("click", close, { signal });
  form.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); }, { signal });
  form.addEventListener("submit", (e) => { e.preventDefault(); close(); }, { signal });

  function paint(restore = false) {
    const filters = readFilters(params);
    chips.replaceChildren();
    for (const select of controls) {
      select.value = filters[select.name as keyof typeof filters];
      if (!select.value) continue;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = select.selectedOptions[0].text + " ×";
      chip.dataset.removeFilter = select.name;
      chip.setAttribute("aria-label", "Quitar filtro: " + select.selectedOptions[0].text);
      chips.append(chip);
    }
    chips.hidden = !chips.childElementCount;
    criteria.textContent = `Filtros (${chips.childElementCount})`;
    swatch.style.setProperty("--swatch", COLORS.find(c => c.id === filters.color)?.hex ?? "transparent");
    swatch.classList.toggle("all-colors", !filters.color);
    grid.dataset.view = filters.vista;
    views.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === filters.vista)));

    let visible = 0;
    let offered = false;
    let inStock = false;
    for (const sample of samples) {
      const product = productById(sample.dataset.producto!)!;
      const qty = filteredStock(product, filters);
      if (qty !== undefined && (!filters.categoria || filters.categoria === product.categoria)) {
        offered = true;
        if (qty > 0) inStock = true;
      }
      sample.hidden = !matchesFilters(product, filters);
      if (sample.hidden || qty === undefined) continue;
      visible++;
      const badge = sample.querySelector<HTMLElement>("[data-insignia]")!;
      badge.textContent = stockLabel(qty);
      badge.dataset.empty = String(!qty);
      const match = sample.querySelector<HTMLElement>("[data-match]")!;
      match.hidden = !(filters.talle && filters.color);
      if (!match.hidden) {
        const color = COLORS.find(c => c.id === filters.color)!;
        match.textContent = `${color.nombre} · ${filters.talle} — ${qty} ${qty === 1 ? "unidad" : "unidades"}`;
      }
    }
    const summary = `${visible} de ${samples.length} prendas`;
    if (count.textContent !== summary) count.textContent = summary;
    grid.classList.toggle("single", visible === 1);
    empty.hidden = visible > 0;
    if (!visible) {
      empty.querySelector("[data-reason]")!.textContent = !offered
        ? "Esta combinación no forma parte del catálogo. Se puede quitar un talle o un color."
        : !inStock ? "La combinación está agotada. El filtro «Agotado» permite ver la ficha."
        : "Hay prendas con esas características en otro rango de disponibilidad.";
    }
    const query = filterQuery(params);
    const url = location.pathname + (query ? "?" + query : "") + (restore ? location.hash : "");
    history.replaceState(restore ? history.state : null, "", url);
  }
  paint(true);
  form.addEventListener("change", ({ target }) => {
    if (!(target instanceof HTMLSelectElement)) return;
    params.set(target.name, target.value);
    paint();
  }, { signal });
  chips.addEventListener("click", (e) => {
    if (!(e.target instanceof HTMLButtonElement)) return;
    params.delete(e.target.dataset.removeFilter!);
    paint();
    (chips.querySelector("button") ?? toggle).focus({ preventScroll: true });
  }, { signal });
  document.querySelectorAll("[data-reset]").forEach((button) => {
    button.addEventListener("click", () => {
      for (const control of controls) params.delete(control.name);
      paint();
      if (narrow.matches || empty.contains(button)) close();
    }, { signal });
  });
  for (const button of views) {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      params.set("vista", button.dataset.view!);
      paint();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        grid.animate([{ transform: "translateX(6px)" }, { transform: "none" }], { duration: 240, easing: "ease-out" });
      }
    }, { signal });
  }
  grid.addEventListener("click", (e) => {
    const link = e.target instanceof Element && e.target.closest("a");
    if (!link) return;
    const id = link.closest("article")!.id;
    history.replaceState({ product: id, top: scrollY }, "");
  }, { signal });
  const entry = history.state;
  const focus = samples.find((item) => !item.hidden && item.id === (entry?.product ?? location.hash.slice(1)));
  if (focus) {
    const frame = requestAnimationFrame(() => {
      focus.querySelector("a")!.focus({ preventScroll: true });
      if (Number.isFinite(entry?.top)) window.scrollTo(0, entry.top);
      else focus.scrollIntoView({ block: "center" });
    });
    signal.addEventListener("abort", () => cancelAnimationFrame(frame), { once: true });
  }
}
