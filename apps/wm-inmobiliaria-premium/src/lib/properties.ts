type Operation = "Venta" | "Alquiler";
type PropertyType = "Casa" | "Departamento" | "Terreno" | "Loft";

export type Property = {
  slug: string;
  title: string;
  op: Operation;
  type: PropertyType;
  price: number;
  currency: "USD" | "ARS";
  expensas?: number;
  barrio: string;
  ciudad: string;
  m2: number;
  m2Lote?: number;
  amb?: number;
  dorm?: number;
  banos?: number;
  cochera?: number;
  antiguedad?: string;
  cover: string;
  coverAlt: string;
  blurb: string;
  features: string[];
  map: [number, number];
};

export const properties: Property[] = [
  {
    slug: "casa-laguna-nordelta",
    title: "Casa Laguna",
    op: "Venta",
    type: "Casa",
    price: 680000,
    currency: "USD",
    expensas: 420000,
    barrio: "Nordelta",
    ciudad: "Tigre",
    m2: 320,
    m2Lote: 900,
    amb: 5,
    dorm: 4,
    banos: 3,
    cochera: 2,
    antiguedad: "A estrenar",
    cover: "laguna-pool",
    coverAlt: "Pileta rodeada de césped y árboles junto a un muro de piedra",
    blurb: "Casa frente a la laguna con ventanales de piso a techo en la planta baja. La galería con parrilla conecta los ambientes principales con el jardín y la pileta climatizada.",
    features: ["Pileta climatizada", "Muelle propio", "Domótica", "Losa radiante", "Galería con parrilla", "Seguridad 24 h"],
    map: [69, 17],
  },
  {
    slug: "departamento-palermo-soho",
    title: "Piso en Palermo Soho",
    op: "Alquiler",
    type: "Departamento",
    price: 1250000,
    currency: "ARS",
    expensas: 185000,
    barrio: "Palermo Soho",
    ciudad: "CABA",
    m2: 78,
    amb: 3,
    dorm: 2,
    banos: 1,
    cochera: 1,
    antiguedad: "5 años",
    cover: "palermo-building",
    coverAlt: "Edificio contemporáneo de departamentos con fachada vidriada",
    blurb: "Piso alto con balcón corrido y vista abierta. Edificio con amenities: SUM, gimnasio y terraza con solárium.",
    features: ["Balcón corrido", "Amenities", "Apto mascotas", "Laundry", "Seguridad 24 h", "Cerca del subte D"],
    map: [73, 53],
  },
  {
    slug: "lote-pilar-del-este",
    title: "Lote en Pilar del Este",
    op: "Venta",
    type: "Terreno",
    price: 145000,
    currency: "USD",
    expensas: 160000,
    barrio: "Pilar del Este",
    ciudad: "Pilar",
    m2: 1200,
    m2Lote: 1200,
    cover: "pilar-lawn",
    coverAlt: "Vista ilustrativa de un terreno abierto con vegetación",
    blurb: "Lote central de 30 × 40 m con orientación norte al contrafrente. Listo para escriturar, con todos los servicios.",
    features: ["Orientación norte", "Todos los servicios", "Apto crédito", "Escritura inmediata", "Barrio cerrado", "Club house"],
    map: [21, 32],
  },
  {
    slug: "casa-clasica-san-isidro",
    title: "Casa clásica en San Isidro",
    op: "Venta",
    type: "Casa",
    price: 520000,
    currency: "USD",
    barrio: "Las Lomas",
    ciudad: "San Isidro",
    m2: 280,
    m2Lote: 650,
    amb: 6,
    dorm: 4,
    banos: 3,
    cochera: 2,
    antiguedad: "Reciclada 2023",
    cover: "san-isidro-classic",
    coverAlt: "Casa clásica rodeada de jardín y árboles añejos",
    blurb: "Estilo colonial reciclado a nuevo. Jardín parquizado con añosos árboles, comedor diario y escritorio con biblioteca.",
    features: ["Jardín parquizado", "Escritorio", "Hogar a leña", "Dependencia", "Parrilla", "Cerca de colegios"],
    map: [65, 34],
  },
  {
    slug: "loft-colegiales",
    title: "Loft doble altura",
    op: "Alquiler",
    type: "Loft",
    price: 980000,
    currency: "ARS",
    expensas: 90000,
    barrio: "Colegiales",
    ciudad: "CABA",
    m2: 64,
    amb: 2,
    dorm: 1,
    banos: 1,
    antiguedad: "Reciclado",
    cover: "colegiales-stairs",
    coverAlt: "Detalle de la escalera con terminaciones de madera",
    blurb: "Antigua fábrica reciclada con doble altura, entrepiso de hierro y vidrio y terraza propia. El loft es apto para uso profesional.",
    features: ["Doble altura", "Terraza propia", "Entrepiso", "Apto profesional", "Amoblado opcional", "Sin expensas extraordinarias"],
    map: [30, 49],
  },
  {
    slug: "casa-minimal-canning",
    title: "Casa Minimal",
    op: "Venta",
    type: "Casa",
    price: 390000,
    currency: "USD",
    expensas: 210000,
    barrio: "Canning",
    ciudad: "Ezeiza",
    m2: 210,
    m2Lote: 600,
    amb: 4,
    dorm: 3,
    banos: 2,
    cochera: 2,
    antiguedad: "A estrenar",
    cover: "canning-minimal",
    coverAlt: "Fachada clara con galería y cubierta de tejas",
    blurb: "Volúmenes puros de hormigón visto y madera. Living a doble altura que se abre por completo al jardín.",
    features: ["Hormigón visto", "Paneles solares", "Pileta", "Jardín", "Aberturas DVH", "Carga para auto eléctrico"],
    map: [55, 70],
  },
  {
    slug: "lote-villa-la-angostura",
    title: "Terreno con vista al lago",
    op: "Venta",
    type: "Terreno",
    price: 210000,
    currency: "USD",
    barrio: "Puerto Manzano",
    ciudad: "Villa La Angostura",
    m2: 5000,
    m2Lote: 5000,
    cover: "angostura-lake",
    coverAlt: "Paisaje de montañas, bosque y lago en Patagonia",
    blurb: "Lote en pendiente suave con bosque nativo y vista abierta al Nahuel Huapi. Acceso por camino consolidado.",
    features: ["Vista al lago", "Bosque nativo", "Pendiente suave", "Luz y agua", "A 5 km del centro", "Apto cabañas"],
    map: [70, 90],
  },
  {
    slug: "casa-de-campo-exaltacion",
    title: "Casa de campo en el bosque",
    op: "Alquiler",
    type: "Casa",
    price: 2900000,
    currency: "ARS",
    barrio: "Los Cardales",
    ciudad: "Exaltación de la Cruz",
    m2: 190,
    m2Lote: 3000,
    amb: 4,
    dorm: 3,
    banos: 2,
    cochera: 3,
    antiguedad: "15 años",
    cover: "exaltacion-forest",
    coverAlt: "Construcción de madera junto al bosque nevado",
    blurb: "Casa de madera y piedra rodeada de bosque. Hogar a leña, deck con quincho y huerta. Alquiler anual.",
    features: ["Hogar a leña", "Quincho", "Huerta", "Deck", "Bosque propio", "Apto mascotas"],
    map: [25, 14],
  },
];

export const featured = [
  "casa-laguna-nordelta", "casa-clasica-san-isidro", "lote-villa-la-angostura",
  "departamento-palermo-soho", "casa-minimal-canning",
].map((slug) => properties.find((p) => p.slug === slug)!);

export function presentation(p: Property) {
  return p.slug === "casa-laguna-nordelta"
    ? { image: "hero-villa-pool", alt: "Casa iluminada junto a la pileta al atardecer" }
    : { image: p.cover, alt: p.coverAlt };
}

export const area = (n: number) => `${n.toLocaleString("es-AR")} m²`;
export const chapter = (n: number) => String(n).padStart(2, "0");

const numberFormat = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
export const formatPrice = (property: Property) =>
  `${property.currency} ${numberFormat.format(property.price)}${property.op === "Alquiler" ? " /mes" : ""}`;

export const propertySlugs = new Set(properties.map((property) => property.slug));
