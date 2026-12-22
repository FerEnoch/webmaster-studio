import { appUrl } from "./urls";

// Eight illustrative sources. Both sizes are derivatives of the same frame.
export const photos = {
  estar: ["Unsplash 1600607687939-ce8a6c25118c", "Sala con cocina integrada, ventanales y revestimiento de madera"],
  patio: ["Pexels 29810846", "Patio de baldosas con muros color arcilla y ventanas de ladrillo"],
  tejas: ["Pexels 31689258", "Detalle en blanco y negro de una cubierta de tejas"],
  jardin: ["Pexels 13944645", "Jardín con césped y vegetación trepadora junto a la casa"],
  fachadas: ["Pexels 37136105", "Contraste entre un edificio vidriado y una construcción de piedra"],
  pileta: ["Unsplash 1600596542815-ffad4c1539a9", "Casa de dos plantas con pileta y terraza"],
  vidrio: ["Mixkit 3090", "Vista a través de una puerta de vidrio hacia una sala de trabajo"],
  sala: ["Mixkit 3092", "Mesa y sillas de madera en el interior de la sala"],
} as const;

export type PhotoId = keyof typeof photos;
export const photo = (id: PhotoId, width: 480 | 1200 = 1200) => appUrl(`/espacios/${id}-${width}.webp`);
export const description = (id: PhotoId) => `${photos[id][1]}. Imagen ilustrativa.`;
