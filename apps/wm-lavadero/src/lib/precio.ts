/** Formato de precio AR, independiente del locale del navegador. */
export function precio(n: number): string {
  return `$ ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}
