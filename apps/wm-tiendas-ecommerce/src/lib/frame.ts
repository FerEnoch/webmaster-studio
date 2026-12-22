import { photoSources, productPhoto } from "./photos";
import { formatPrice, type TramaProduct } from "./shop";
import { appUrl } from "./urls";

const motion = matchMedia("(prefers-reduced-motion: no-preference)");

// Replace the node instead of waiting for decode: a late request can only paint
// its own detached frame. Each stage holds at most one outgoing photograph.
export function changeFrame(stage: HTMLElement, product: TramaProduct) {
  stage.querySelector("[data-outgoing]")?.remove();
  const previous = stage.querySelector("img")!;
  previous.getAnimations().forEach((animation) => animation.cancel());
  const image = new Image();
  image.className = previous.className;
  image.sizes = previous.sizes;
  Object.assign(image, photoSources(productPhoto(product)));
  previous.replaceWith(image);
  if (!motion.matches) return;

  previous.alt = "";
  previous.dataset.outgoing = "";
  stage.prepend(previous);
  const options = { duration: 440, easing: "cubic-bezier(.22,1,.36,1)" };
  const exit = previous.animate([
    { transform: "translateX(0)" },
    { transform: "translateX(-8%)", opacity: 0 },
  ], options);
  exit.onfinish = () => previous.remove();
  image.animate([
    { clipPath: "polygon(0 0, 0 0, -20% 100%, 0 100%)", transform: "scale(1.06)" },
    { clipPath: "polygon(0 0, 120% 0, 100% 100%, 0 100%)", transform: "none" },
  ], options);
}

export function describeFrame(container: HTMLElement, product: TramaProduct) {
  container.querySelector<HTMLElement>("[data-name]")!.textContent = product.nombre;
  container.querySelector<HTMLElement>("[data-price]")!.textContent = formatPrice(product.precio);
  container.querySelector("a")!.href = appUrl(`/producto/${product.id}`);
}
