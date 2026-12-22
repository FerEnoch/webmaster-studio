import { propiedades, type Propiedad } from "../content/inmobiliaria.ts";

export const findProperty = (id: unknown) => propiedades.find(p => p.id === id);
export const zones = [...new Set(propiedades.map(p => p.zona))];
const types = [...new Set(propiedades.map(p => p.tipo))];
const options = (values: string[]) => values.map(value => ({ value, label: value }));
export const fields = {
  zona: { label: "Barrio", empty: "Todos los barrios", items: options(zones) },
  tipo: { label: "Tipo de propiedad", empty: "Todos los tipos", items: options(types) },
  precio: { label: "Precio en USD", empty: "Cualquier precio", items: [
    { value: "hasta-250", label: "Hasta USD 250k" },
    { value: "250-400", label: "USD 250k - 400k" },
    { value: "mas-400", label: "Más de USD 400k" },
  ] },
  ambientes: { label: "Ambientes", empty: "Cualquiera", items: [
    { value: "2", label: "2 ambientes" }, { value: "3", label: "3 ambientes" }, { value: "4", label: "4 o más" },
  ] },
};
export type Field = keyof typeof fields;
export const fieldKeys = Object.keys(fields) as Field[];
export const sorts = {
  seleccion: "Selección editorial", menor: "Menor precio", mayor: "Mayor precio",
  superficie: "Mayor superficie", metro: "Menor precio por m²",
};
export const views = { galeria: "Galería", lista: "Lista", mapa: "Mapa" };
export type Search = Record<Field, string> & {
  orden: keyof typeof sorts;
  vista: keyof typeof views;
  favoritos: boolean;
};
export const initial: Search = {
  zona: "", tipo: "", precio: "", ambientes: "", orden: "seleccion", vista: "galeria", favoritos: false,
};

export function parseSearch(query: string): Search {
  const params = new URLSearchParams(query);
  const value = (key: string) => params.getAll(key).length === 1 ? params.get(key)! : "";
  const result = { ...initial };
  for (const key of fieldKeys) {
    const v = value(key);
    if (fields[key].items.some(item => item.value === v)) result[key] = v;
  }
  const order = value("orden"), view = value("vista");
  if (Object.hasOwn(sorts, order)) result.orden = order as Search["orden"];
  if (Object.hasOwn(views, view)) result.vista = view as Search["vista"];
  result.favoritos = value("favoritos") === "1";
  return result;
}

export function queryFor(search: Search) {
  const params = new URLSearchParams();
  for (const key of [...fieldKeys, "orden", "vista"] as const) {
    if (search[key] !== initial[key]) params.set(key, search[key]);
  }
  if (search.favoritos) params.set("favoritos", "1");
  return params.size ? `?${params}` : "";
}

const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0, useGrouping: true });
export const usd = (amount: number) => `USD ${number.format(amount)}`;
export const monthly = (amount?: number) => amount == null ? "No informado" : `${usd(amount)} / mes`;
export const perMeter = (p: Propiedad) => p.precioUsd / p.m2;
export const areaSide = (area: number, max: number) => Math.sqrt(area / max) * 100;
export const countText = (n: number) => `${n} ${n === 1 ? "propiedad" : "propiedades"}`;
export function prices(list: Propiedad[]) {
  if (!list.length) return "Sin coincidencias";
  const values = list.map(p => p.precioUsd);
  const lo = Math.min(...values), hi = Math.max(...values);
  return lo === hi ? usd(lo) : `${usd(lo)} – ${usd(hi)}`;
}

export function priceMatches(n: number, range: string) {
  if (range === "hasta-250") return n <= 250000;
  if (range === "250-400") return n > 250000 && n <= 400000;
  if (range === "mas-400") return n > 400000;
  return range === "";
}

export function results(s: Search, saved: readonly string[] = []) {
  const list = propiedades.filter(p =>
    (!s.favoritos || saved.includes(p.id)) &&
    (!s.zona || s.zona === p.zona) && (!s.tipo || s.tipo === p.tipo) &&
    priceMatches(p.precioUsd, s.precio) &&
    (!s.ambientes || (s.ambientes === "4" ? p.ambientes >= 4 : p.ambientes === Number(s.ambientes))));
  switch (s.orden) {
    case "menor": return list.sort((a, b) => a.precioUsd - b.precioUsd);
    case "mayor": return list.sort((a, b) => b.precioUsd - a.precioUsd);
    case "superficie": return list.sort((a, b) => b.m2 - a.m2);
    case "metro": return list.sort((a, b) => perMeter(a) - perMeter(b));
    default: return list;
  }
}

export function related(p: Propiedad) {
  const rank = (q: Propiedad) => q.zona === p.zona ? 0 : q.tipo === p.tipo ? 1 : 2;
  return propiedades.filter(q => q !== p && q.id !== p.id &&
    (rank(q) < 2 || (Math.abs(q.precioUsd - p.precioUsd) <= p.precioUsd * .3 && Math.abs(q.m2 - p.m2) <= 30)))
    .sort((a, b) => rank(a) - rank(b) || Math.abs(a.precioUsd - p.precioUsd) - Math.abs(b.precioUsd - p.precioUsd))
    .slice(0, 2);
}

export function readIds(raw: string | null, limit = propiedades.length): string[] {
  try {
    const ids: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(ids) ? [...new Set(ids.filter(id => findProperty(id)))].slice(0, limit) : [];
  } catch {
    return [];
  }
}

export function selectedProperty(query: string) {
  const ids = new URLSearchParams(query).getAll("prop");
  return ids.length === 1 ? findProperty(ids[0]) : undefined;
}

export function budget(price: number, capital: number) {
  if (!Number.isFinite(capital) || capital < 0 || !Number.isSafeInteger(capital) || price <= 0) return;
  return { missing: Math.max(0, price - capital), percent: Math.min(100, (capital / price) * 100) };
}
