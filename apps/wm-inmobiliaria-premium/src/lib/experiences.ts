/** Fotografías ilustrativas del manifiesto local. Cada parada describe solo lo visible. */
export type TourRoom = {
  id: string;
  nombre: string;
  imagen: string;
  alt: string;
  descripcion: string;
};

export const CASA_LAGUNA_TOUR: TourRoom[] = [
  {
    id: "llegada",
    nombre: "Llegada",
    imagen: "hero-arrival",
    alt: "Acceso arbolado con fachada de vidrio y estructura oscura",
    descripcion: "El camino atraviesa el jardín hasta la fachada de vidrio.",
  },
  {
    id: "living",
    nombre: "Living",
    imagen: "laguna-living",
    alt: "Living con paneles de madera y ventanales hacia el jardín",
    descripcion: "Los ventanales de piso a techo abren el estar hacia el jardín.",
  },
  {
    id: "cocina",
    nombre: "Cocina",
    imagen: "laguna-kitchen",
    alt: "Cocina con muebles de madera junto al ventanal",
    descripcion: "La entrada lateral de luz acompaña la línea de los muebles de madera.",
  },
  {
    id: "galeria",
    nombre: "Galería y pileta",
    imagen: "laguna-pool",
    alt: "Pileta al aire libre con césped y cerco de piedra",
    descripcion: "El borde claro de la pileta marca el encuentro con el césped.",
  },
  {
    id: "atardecer",
    nombre: "Atardecer",
    imagen: "hero-villa-pool",
    alt: "Villa iluminada junto a la pileta al atardecer",
    descripcion: "La luz interior permite ver la continuidad de los paños de vidrio en la esquina.",
  },
];

/** Recorrido ilustrativo de 3 pasos para el resto de las fichas con tour. Reusa fotos verificadas de la demo. */
function trio(exterior: Pick<TourRoom, "imagen" | "alt" | "nombre">): TourRoom[] {
  return [
    { id: "llegada", ...exterior, descripcion: exterior.alt + "." },
    { ...CASA_LAGUNA_TOUR[1], id: "estar", nombre: "Estar" },
    CASA_LAGUNA_TOUR[2],
  ];
}

const TOUR_BY_SLUG: Record<string, TourRoom[]> = {
  "casa-laguna-nordelta": CASA_LAGUNA_TOUR,
  "departamento-palermo-soho": trio(
    { imagen: "palermo-building", alt: "Edificio contemporáneo con fachada vidriada", nombre: "Frente" },
  ),
  "casa-clasica-san-isidro": trio(
    { imagen: "san-isidro-classic", alt: "Casa de piedra entre árboles", nombre: "Frente y jardín" },
  ),
  "loft-colegiales": trio(
    { imagen: "colegiales-stairs", alt: "Escalones de hormigón con detalles de madera", nombre: "Acceso" },
  ),
  "casa-minimal-canning": trio(
    { imagen: "canning-minimal", alt: "Fachada con cubierta de tejas y galería", nombre: "Frente" },
  ),
  "casa-de-campo-exaltacion": trio(
    { imagen: "exaltacion-forest", alt: "Cabaña de madera en un claro cubierto de nieve", nombre: "El bosque" },
  ),
};

export function roomsFor(slug: string): TourRoom[] | null {
  return TOUR_BY_SLUG[slug] ?? null;
}

export type SolarLot = {
  slug: string;
  ancho: number;
  fondo: number;
};

export const SOLAR_BY_SLUG: Record<string, SolarLot> = {
  "lote-pilar-del-este": {
    slug: "lote-pilar-del-este",
    ancho: 30,
    fondo: 40,
  },
  "lote-villa-la-angostura": {
    slug: "lote-villa-la-angostura",
    ancho: 62,
    fondo: 80,
  },
  "casa-laguna-nordelta": {
    slug: "casa-laguna-nordelta",
    ancho: 22,
    fondo: 41,
  },
};

export function solarFor(slug: string): SolarLot | null {
  return SOLAR_BY_SLUG[slug] ?? null;
}

/* ---------- Simuladores 100% locales ---------- */

export const ARS_PER_USD = 1200;
export const RENT_FACTOR = 0.0045;

export function valuationTerms(tipo: string, barrio: string) {
  const basePorM2 = tipo === "Terreno" ? 320 : tipo === "Departamento" ? 2100 : tipo === "Loft" ? 1900 : 2400;
  const factorBarrio = /nordelta|palermo|san isidro/i.test(barrio) ? 1.18 : /canning|pilar/i.test(barrio) ? 1.05 : 0.92;
  return { basePorM2, factorBarrio };
}

export function estimarValuacion(m2: number, tipo: string, barrio: string): number {
  const { basePorM2, factorBarrio } = valuationTerms(tipo, barrio);
  return Math.round(m2 * basePorM2 * factorBarrio);
}

export function cuotaMensual(precioUSD: number, entradaPct: number, tasaAnualPct: number, anos: number): number {
  const capital = Math.max(0, precioUSD * (1 - entradaPct / 100));
  const r = tasaAnualPct / 100 / 12;
  const n = Math.max(1, anos * 12);
  if (r <= 0) return Math.round(capital / n);
  const cuota = (capital * r) / (1 - Math.pow(1 + r, -n));
  return Math.round(cuota);
}

export function alquilerSugerido(precioUSD: number, moneda: "USD" | "ARS"): number {
  const baseUSD = Math.round(precioUSD * RENT_FACTOR);
  return moneda === "USD" ? baseUSD : baseUSD * ARS_PER_USD;
}
