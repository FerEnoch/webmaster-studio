/** Mismo formato y algoritmo del pase original, sin teléfono en la semilla. */
export function makeCode(brand: string, seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 100000;
  return `${brand.slice(0, 2).toUpperCase()}-${String(hash).padStart(5, "0")}`;
}
export function timeRange(start: string) {
  const [hour, minute] = start.split(":").map(Number);
  const end = hour * 60 + minute + 45;
  return `${start} – ${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}
