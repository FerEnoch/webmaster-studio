export const finishes = {
  facade: {
    label: "Fachada",
    options: [
      { id: "mineral", name: "Revoque mineral", hex: "#e9e1cf", grain: "lime" },
      { id: "concreto", name: "Hormigón visto", hex: "#aaa99f", grain: "cement" },
      { id: "nogal", name: "Nogal", hex: "#946445", grain: "timber" },
    ],
  },
  frame: {
    label: "Carpinterías",
    options: [
      { id: "grafito", name: "Grafito", hex: "#343835", grain: "metal" },
      { id: "aluminio", name: "Aluminio", hex: "#d2d1c9", grain: "metal" },
      { id: "bronce", name: "Bronce", hex: "#a27644", grain: "metal" },
    ],
  },
  floor: {
    label: "Piso interior",
    options: [
      { id: "caliza", name: "Piedra caliza", hex: "#dcd0b9", grain: "stone" },
      { id: "alisado", name: "Cemento alisado", hex: "#9e9c92", grain: "cement" },
      { id: "roble", name: "Roble natural", hex: "#bf8953", grain: "timber" },
    ],
  },
  roof: {
    label: "Cubierta",
    options: [
      { id: "arena", name: "Arena", hex: "#d4c6ae", grain: "cement" },
      { id: "pizarra", name: "Pizarra", hex: "#505452", grain: "stone" },
      { id: "marfil", name: "Marfil", hex: "#f5f1e7", grain: "lime" },
    ],
  },
} as const;
export type Family = keyof typeof finishes;
export type Finish = typeof finishes[Family]["options"][number];
export type Palette = Record<Family, string>;
export const families = Object.keys(finishes) as Family[];
export const defaults: Palette = { facade: "mineral", frame: "grafito", floor: "caliza", roof: "arena" };
export const sample = (family: Family, palette: Palette): Finish =>
  finishes[family].options.find(o => o.id === palette[family]) ?? finishes[family].options[0];
export const daylight = ["Mañana", "Mediodía", "Tarde", "Atardecer"];
const key = "veta:patio:1";
export type Reference = { model: "patio-v1"; room: string; palette: Palette; light: number };

// Only keep whitelisted identifiers. Monetary values never cross this boundary.
function parseReference(raw: string | null, rooms: string[]): Reference | null {
  if (!raw || raw.length > 512) return null;
  try {
    const data = JSON.parse(raw);
    if (data?.model !== "patio-v1" || !rooms.includes(data.room) || !Number.isInteger(data.light) || !daylight[data.light]) return null;
    const palette = { ...defaults };
    for (const family of families) {
      const id = data.palette?.[family];
      if (!finishes[family].options.some(o => o.id === id)) return null;
      palette[family] = id;
    }
    return { model: "patio-v1", room: data.room, light: data.light, palette };
  } catch { return null; }
}
export function readReference(rooms: string[]) {
  try { return parseReference(sessionStorage.getItem(key), rooms); } catch { return null; }
}
export function remember(reference: Reference | null) {
  try {
    if (reference) sessionStorage.setItem(key, JSON.stringify(reference));
    else sessionStorage.removeItem(key);
    return true;
  } catch { return false; }
}
