import { productById } from "./shop";

export function selection(search: string) {
  const params = new URLSearchParams(search);
  const product = productById(params.get("producto") ?? "");
  const variant = product?.stock.find((v) => v.color === params.get("color") && v.size === params.get("talle"));
  return product && variant ? { product, variant } : null;
}

export function selectionQuery(producto: string, color: string, talle: string) {
  return new URLSearchParams({ producto, color, talle }).toString();
}
