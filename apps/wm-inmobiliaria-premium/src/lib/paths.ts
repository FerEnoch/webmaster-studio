import { appUrl } from "./urls";

/** Link a la ficha de una propiedad. */
export function propertyHref(slug: string): string {
  return appUrl(`/propiedades/${slug}/`);
}

const imageWidths = [480, 960, 1600] as const;
export const heroSizes = "(orientation:portrait) 120svh, 100vw";

export function imagePath(key: string, width: number = 960): string {
  return appUrl(`/images/${key}-${width}.webp`);
}

export function imageSrcSet(key: string): string {
  const pixels = key === "laguna-kitchen" ? [320, 640, 1067] : imageWidths;
  return imageWidths.map((width, i) => `${imagePath(key, width)} ${pixels[i]}w`).join(", ");
}
