import type { Palette } from "@lib/project";
import { ambientes } from "../../content/arquitectura-premium";

export const stages = [
  { id: "plano", name: "Plano", title: "La planta, antes del ladrillo", copy: "El estar y la cocina comparten el frente más largo. En el otro extremo, el dormitorio se abre al patio. La planta amueblada permite ver los pasos entre los cuatro espacios." },
  { id: "volumen", name: "Volumen", title: "Alturas y proporciones", copy: "El estar se eleva sobre el ala de la cocina y el dormitorio. El cambio de altura permite distinguir los dos cuerpos de la vivienda bajo cubiertas independientes." },
  { id: "materiales", name: "Materiales", title: "El corte que muestra cómo se termina", copy: "El corte horizontal deja a la vista el pavimento interior y su encuentro con el deck. La mesa de acabados permite comparar dos combinaciones bajo la misma luz." },
  { id: "entrega", name: "Entrega", title: "La casa, a la altura de tus ojos", copy: "Las lamas de la pérgola proyectan sombras sobre la terraza. Desde el patio se ven las dos aberturas del estar y el dormitorio. La vista frontal permite estudiar la altura de los aleros." },
] as const;
export const views = [
  ["general", "General"], ["open", "Sin cubierta"], ["exploded", "Despiece"],
  ["cut", "Sección"], ["top", "Planta"], ["front", "Frente"],
] as const;
export const layers = [
  ["roof", "Cubiertas", "Dos losas a distinta altura y los aleros sobre las aberturas."],
  ["shade", "Pérgola", "Las lamas filtran la luz sobre una parte del deck."],
  ["walls", "Cerramientos", "Muros y carpinterías delimitan los ambientes y sus pasos."],
  ["furniture", "Mobiliario", "La posición de los muebles muestra el espacio libre de circulación."],
  ["floor", "Solados", "El pavimento interior se encuentra con la terraza de madera."],
  ["site", "Base", "Placa de implantación con el acceso y las áreas plantadas."],
] as const;
export type Layer = typeof layers[number][0];
export type View = typeof views[number][0];
export interface State {
  stage: number;
  view: View;
  room: string;
  focus: boolean;
  layer: Layer | null;
  cut: number;
  palette: Palette;
  light: number;
}
export const rooms = ambientes.map(({ caja: { x, y, w, h }, ...room }) => ({
  ...room, x, z: y, w, d: h, cx: x + w / 2, cz: y + h / 2,
}));
export const total = rooms.reduce((sum, room) => sum + room.m2, 0);
export const construction = (room: typeof rooms[number]) =>
  `US$ ${(room.usdM2 * room.m2).toLocaleString("es-AR")}`;
export const width = Math.max(...rooms.map(r => r.x + r.w));
export const depth = Math.max(...rooms.map(r => r.z + r.d));
export const roomById = (id: string) => rooms.find(r => r.id === id) ?? rooms[0];
