import { appUrl } from "./urls";

// Local WebP editions of the eight illustrative photographs from the original pool.
// Pexels license: https://www.pexels.com/license/ — images.pexels.com/photos/{id}/pexels-photo-{id}.jpeg
// Unsplash license: https://unsplash.com/license — images.unsplash.com/photo-{id}
export const fotos = {
  alamedaInterior: appUrl("/archivo/alamedaInterior.webp"), // Pexels 10301540
  localConcreto: appUrl("/archivo/localConcreto.webp"), // Pexels 38344729
  velezReforma: appUrl("/archivo/velezReforma.webp"), // Pexels 28993989
  galeriaBA: appUrl("/archivo/galeriaBA.webp"), // Pexels 18204484
  casaTerminada: appUrl("/archivo/casaTerminada.webp"), // Unsplash 1600585154340-be6161a56a0c
  estudio: appUrl("/archivo/estudio.webp"), // Unsplash 1497366754035-f200968a6e72
  vacia: appUrl("/archivo/vacia.webp"), // Unsplash 1560448204-e02f11c3d0e2
  piso: appUrl("/archivo/piso.webp"), // Unsplash 1616486338812-3dadae4b4ace
};
