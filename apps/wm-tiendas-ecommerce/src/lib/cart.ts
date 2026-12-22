import { CART_KEY, parseCart, type CartLine } from "./shop";

// An inaccessible cart is not an empty cart. Never replace it on a failed read.
export function readCart(): CartLine[] | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(CART_KEY);
  } catch {
    return null;
  }
  try {
    return parseCart(JSON.parse(raw ?? "[]"));
  } catch {
    return [];
  }
}

export function saveCart(lines: CartLine[]): boolean {
  const value = lines.length ? JSON.stringify(lines) : null;
  try {
    if (value === null) localStorage.removeItem(CART_KEY);
    else localStorage.setItem(CART_KEY, value);
    return localStorage.getItem(CART_KEY) === value;
  } catch {
    return false;
  }
}
