import { appUrl } from "./urls";

// Local WebP renditions of the original Unsplash photographs (unsplash.com/license).
const photos = {
  retrato: ["1601412436009-d964bd02edbc", "Retrato de estudio sobre fondo oscuro", 1500],
  facial: ["1570172619644-dfd03ed5d881", "Aplicación de una mascarilla con pincel", 800],
  aceite: ["1515377905703-c4788e51af15", "Aceite de un frasco de vidrio ámbar sobre la palma de una mano", 800],
  movimiento: ["1518611012118-696072aa579a", "Práctica grupal sobre esterillas junto a los ventanales", 800],
  sala: ["1560750588-73207b1ef5b8", "Ambiente de descanso con madera, vegetación y luz natural", 961],
  materiales: ["1540555700478-4be289fbecef", "Toalla de algodón junto a un dispensador y tulipanes", 800],
} as const;

export type Photo = keyof typeof photos;
export function photo(name: Photo, sizes = "(max-width: 720px) 100vw, 50vw") {
  const path = appUrl(`/lumen/${name}-1200.webp`);
  return {
    src: path, srcSet: `${path.replace("1200.", "540.")} 540w, ${path} 1200w`,
    sizes, alt: photos[name][1], width: 1200, height: photos[name][2],
  };
}
