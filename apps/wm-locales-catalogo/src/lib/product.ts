import { filterQuery, productById, selectedVariant, variantAt, variantNotice } from "./products";
import { appPath, appUrl } from "./urls";

export function bindProduct(signal: AbortSignal) {
  const id = document.querySelector<HTMLElement>("[data-garment]")!.dataset.garment!;
  const product = productById(id)!;
  const form = document.querySelector<HTMLFormElement>("#variante")!;
  const guide = form.querySelector<HTMLAnchorElement>("[data-guide]")!;
  const result = form.querySelector<HTMLElement>("[data-disponibilidad]")!;
  const caption = form.querySelector<HTMLElement>("[data-variant-detail]")!;
  const params = new URLSearchParams(location.search);
  const initial = selectedVariant(product, params);
  const controls = [...form.querySelectorAll<HTMLInputElement>("input")];
  controls.forEach((input) => {
    input.checked = input.value === (input.name === "color" ? initial.color : initial.size);
  });
  function render(changed: boolean) {
    const selection = new FormData(form);
    const color = String(selection.get("color"));
    const size = String(selection.get("talle"));
    const variant = variantAt(product, color, size);
    const name = product.colores.find(c => c.id === color)!.nombre;
    for (const option of controls) {
      if (option.name !== "talle") continue;
      const stock = variantAt(product, color, option.value);
      option.parentElement!.dataset.off = String(!stock?.qty);
      document.getElementById("status-" + option.value)!.textContent =
        stock ? (stock.qty ? "Disponible" : "Agotado") : "Combinación no ofrecida";
    }
    result.textContent = variant ? variantNotice(variant.qty) : "Esta combinación no forma parte del catálogo.";
    result.dataset.off = String(!variant?.qty);
    caption.textContent = `${name} · Talle ${size} · Stock de demostración`;
    if (!variant?.qty) {
      const alternatives = product.stock.filter(v => v.color === color && v.qty > 0);
      caption.textContent += alternatives.length ?
        ". Otros talles disponibles: " + alternatives.map(v => v.size).join(", ") + "." :
        ". No hay talles disponibles en este color.";
    }
    const active = new URLSearchParams({ color, talle: size });
    guide.href = appUrl("/guia-de-talles") + (variant ? "?" + new URLSearchParams({ prenda: id, color, talle: size }) : "");
    if (changed || params.size) {
      const valid = variant && (changed || (params.size === 2 && params.get("color") === color && params.get("talle") === size));
      history.replaceState(history.state, "", location.pathname + (valid ? "?" + active : ""));
    }
  }
  render(false);
  form.addEventListener("change", () => render(true), { signal });
  form.addEventListener("submit", (event) => event.preventDefault(), { signal });

  const back = document.querySelector<HTMLAnchorElement>("[data-back]")!;
  if (!document.referrer) return;
  const previous = new URL(document.referrer);
  if (previous.origin !== location.origin) return;
  const path = appPath(previous.pathname);
  if (path === "/catalogo") {
    const query = filterQuery(previous.searchParams);
    back.href = appUrl("/catalogo") + (query ? "?" + query : "") + "#" + id;
  } else if (path === "/colecciones") {
    back.href = appUrl("/colecciones#" + product.coleccion);
    back.querySelector("span")!.textContent = "Volver a la colección";
  } else return;
  // Use the actual history entry when available; the link remains usable in a new tab.
  back.addEventListener("click", (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || history.length < 2) return;
    event.preventDefault();
    history.back();
  }, { signal });
}
