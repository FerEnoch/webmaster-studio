/**
 * Contenido de GLOSS & GLASS — lavadero de autos con bar, edición PREMIUM.
 *
 * Marca, precios y horarios ilustrativos. La demo no tiene sede ni destinatario.
 *
 * Segundo ejemplo del rubro: la misma idea (el auto entra al lavado y la
 * espera se convierte en consumo en la barra) con tratamiento cinematográfico
 * —la luz como lenguaje—, configurador 3D único y reserva en 3 toques.
 * La seña es el 20% y el ticket final muestra ese monto, no el total.
 */

import { img, pex, poster, video } from "@lib/media";
import { RUBROS } from "@lib/rubros";
import type { CatalogItem, Contact, Legal, RubroContent, Section } from "@lib/types";

const rubro = RUBROS.find((r) => r.id === "lavadero-premium")!;

export type LavaderoContent = Omit<RubroContent, "legal" | "contact" | "jsonLd"> & {
  legal: Omit<Legal, "cuit" | "address" | "email" | "phone">;
  contact: Pick<Contact, "hours">;
};

export const brand = "GLOSS & GLASS";

/** ── Formato de precio AR (determinista, sin depender del locale) ──── */
export function precio(n: number): string {
  return `$ ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** ── Tamaños de auto (paso 1 de la reserva) ───────────────────────── */
export const tamanos: CatalogItem[] = [
  {
    id: "compacto",
    title: "Compacto",
    kicker: "Hatch o sedán",
    body: "Hatchbacks y sedanes de hasta 4,20 m. El lavado exterior incluye espuma activa y secado sin contacto.",
    points: [
      "Espuma activa y lavado a mano",
      "Secado sin contacto con aire filtrado",
      "Limpieza de vidrios y llantas",
    ],
    meta: [
      { label: "Lavado", value: "45 min" },
      { label: "Desde", value: precio(34900) },
    ],
    price: { amount: precio(34900), note: "lavado exterior, final con impuestos" },
    badge: "Más pedido",
  },
  {
    id: "camioneta",
    title: "Camioneta o SUV",
    kicker: "Desde 4,20 m",
    body: "Pickups y SUV medianos o grandes. Incluye doble pasada de espuma y aspirado de la caja en pickups.",
    points: [
      "Doble pasada de espuma activa",
      "Secado sin contacto con aire filtrado",
      "Aire comprimido en burletes y ruedas",
    ],
    meta: [
      { label: "Lavado", value: "60 min" },
      { label: "Desde", value: precio(44900) },
    ],
    price: { amount: precio(44900), note: "lavado exterior, final con impuestos" },
  },
  {
    id: "furgon",
    title: "Furgón o 7 plazas",
    kicker: "Utilitario",
    body: "Furgón, combi o SUV de 7 plazas. Equipo de dos técnicos y secado con doble pasada.",
    points: [
      "Equipo de dos técnicos",
      "Doble pasada de secado",
      "Aspirado y aromatización del área de carga",
    ],
    meta: [
      { label: "Lavado", value: "75 min" },
      { label: "Desde", value: precio(55900) },
    ],
    price: { amount: precio(55900), note: "lavado exterior, final con impuestos" },
  },
];

/** ── Niveles de lavado (paso 2 de la reserva) ──────────────────────── */
export const servicios: CatalogItem[] = [
  {
    id: "express",
    title: "Gloss Signature",
    kicker: "Nivel 1",
    body: "Lavado exterior con espuma activa, guante de microfibra y sellado rápido de la pintura.",
    points: [
      "Espuma activa y lavado a mano",
      "Secado sin contacto con aire filtrado",
      "Sellado rápido de brillo (4 semanas)",
    ],
    meta: [
      { label: "Duración", value: "45 a 75 min" },
      { label: "Desde", value: precio(34900) },
    ],
    price: { amount: precio(34900), note: "desde, final con impuestos" },
    badge: "Más pedido",
  },
  {
    id: "completo",
    title: "Gloss Integral",
    kicker: "Nivel 2",
    body: "Lavado exterior e interior con aspirado profundo, vapor para tapizados, hidratación de cueros y cera de carnauba.",
    points: [
      "Todo lo del Signature",
      "Interior con vapor e hidratación de cueros",
      "Cera de carnauba en toda la carrocería",
    ],
    meta: [
      { label: "Duración", value: "90 a 120 min" },
      { label: "Desde", value: precio(52900) },
    ],
    price: { amount: precio(52900), note: "desde, final con impuestos" },
  },
  {
    id: "premium",
    title: "Gloss Cerámica",
    kicker: "Nivel 3",
    body: "Lavado integral con corrección de marcas finas en la pintura y sellado cerámico de 12 meses.",
    points: [
      "Todo lo del Integral",
      "Corrección de rayas superficiales",
      "Sellado cerámico de 12 meses",
    ],
    meta: [
      { label: "Duración", value: "180 a 240 min" },
      { label: "Desde", value: precio(89900) },
    ],
    price: { amount: precio(89900), note: "desde, final con impuestos" },
  },
];

/** ── Add-ons (paso 2 de la reserva) ────────────────────────────────── */
export const addons: CatalogItem[] = [
  {
    id: "encerado",
    title: "Sellado rápido de brillo",
    body: "Sellador en aerosol para realzar el brillo y proteger la pintura durante unas cuatro semanas.",
    price: { amount: precio(14900), note: "adicional, final" },
  },
  {
    id: "interior",
    title: "Interior profundo",
    body: "Limpieza de butacas, alfombras, cielorraso y baúl con vapor seco y producto neutro.",
    price: { amount: precio(18900), note: "adicional, final" },
  },
  {
    id: "vapor",
    title: "Higienización con vapor",
    body: "Tratamiento con vapor a 140 °C en asientos, alfombras y climatizador para reducir olores.",
    price: { amount: precio(21900), note: "adicional, final" },
  },
  {
    id: "detalle",
    title: "Corrección + cerámico",
    body: "Pulido de corrección en un paso y sellado cerámico de 12 meses. Disponible con Gloss Cerámica.",
    price: { amount: precio(54900), note: "adicional, final" },
  },
];

/**
 * Precios finales por (servicio, tamaño). El precio publicado es el que se
 * paga: la app no recalcula nada al vuelo, salvo la seña (20%).
 */
export const PRECIOS: Record<string, Record<string, number>> = {
  express: { compacto: 34900, camioneta: 44900, furgon: 55900 },
  completo: { compacto: 52900, camioneta: 68900, furgon: 84900 },
  premium: { compacto: 89900, camioneta: 117900, furgon: 144900 },
};

/** Porcentaje de seña que se toma al reservar. */
export const SENIA_PORCENTAJE = 0.2;

/** Precios finales de cada add-on (monto fijo, igual para todos los autos). */
export const PRECIOS_ADDONS: Record<string, number> = {
  encerado: 14900,
  interior: 18900,
  vapor: 21900,
  detalle: 54900,
};

/** ── Club Gloss (membresía con turno fijo) ─────────────────────────── */
export const paquetes: CatalogItem[] = [
  {
    id: "semanal",
    title: "Club Gloss Mensual",
    kicker: "Lavado semanal",
    body: "Un Signature por semana con turno fijo y café de especialidad incluido en cada visita.",
    points: [
      "4 lavados Signature al mes",
      "Un horario fijo por semana",
      "Café de especialidad de cortesía",
    ],
    meta: [
      { label: "Precio mensual", value: precio(104700) },
      { label: "Seña por turno", value: precio(6980) },
    ],
    price: { amount: precio(104700), note: "4 lavados al mes, final con impuestos" },
    badge: "25% de descuento",
  },
  {
    id: "quincenal",
    title: "Club Gloss Integral",
    kicker: "Lavado quincenal",
    body: "Un Gloss Integral cada 15 días, con limpieza interior y sellado.",
    points: [
      "2 lavados Integrales al mes",
      "Turno fijo con prioridad en el box",
      "Sellado rápido en cada visita",
    ],
    meta: [
      { label: "Precio mensual", value: precio(95200) },
      { label: "Seña por turno", value: precio(10580) },
    ],
    price: { amount: precio(95200), note: "2 lavados al mes, final con impuestos" },
    badge: "Más pedido",
  },
  {
    id: "detalle",
    title: "Cerámica Anual",
    kicker: "Tratamiento anual",
    body: "Un Gloss Cerámica al año con registro fotográfico antes y después de la corrección.",
    points: [
      "1 lavado Cerámica por año",
      "Foto antes y después",
      "Prioridad de agenda todo el año",
    ],
    meta: [
      { label: "Precio", value: precio(89900) },
      { label: "Seña", value: precio(17980) },
    ],
    price: { amount: precio(89900), note: "un lavado, final con impuestos" },
  },
];

/** ── Carta del bar (cero alcohol con igual peso) ───────────────────── */
export const carta: CatalogItem[] = [
  {
    id: "espresso",
    title: "Espresso doble",
    kicker: "Café de especialidad",
    body: "Mezcla de la casa de tueste medio, servida con agua con gas.",
    price: { amount: precio(4200) },
  },
  {
    id: "cortado",
    title: "Cortado",
    kicker: "Café de especialidad",
    body: "Espresso con un toque de leche vaporizada.",
    price: { amount: precio(4900) },
  },
  {
    id: "capuccino",
    title: "Cappuccino italiano",
    kicker: "Café de especialidad",
    body: "Espresso con espuma de leche, cacao amargo y canela de Ceilán.",
    price: { amount: precio(6800) },
  },
  {
    id: "medialunas",
    title: "Medialunas de manteca (x2)",
    kicker: "Panadería y cocina",
    body: "Dos medialunas, solas o con dulce de leche. Salen del horno a las 9 y a las 16 h.",
    price: { amount: precio(5900) },
  },
  {
    id: "tostado",
    title: "Tostado de la casa",
    kicker: "Panadería y cocina",
    body: "Queso brie y pesto en pan tostado de masa madre.",
    price: { amount: precio(9900) },
  },
  {
    id: "limonada",
    title: "Tónica de la casa 0.0",
    kicker: "Sin alcohol",
    body: "Tónica artesanal con romero y pomelo rosado.",
    price: { amount: precio(7500) },
  },
  {
    id: "cerveza",
    title: "Spritz sin alcohol",
    kicker: "Sin alcohol",
    body: "Aperitivo italiano 0.0, espumante sin alcohol y naranja deshidratada.",
    price: { amount: precio(8900) },
  },
  {
    id: "vermut",
    title: "Vermut de la casa",
    kicker: "Con alcohol · +18",
    body: "Vermut rosso con hielo, oliva y naranja. Disponible de 17 a 21 h para mayores de 18 años que no conduzcan.",
    price: { amount: precio(9500) },
  },
];

/** ── Secciones estáticas ────────────────────────────────────────────── */
const lavados: Section = {
  id: "lavados",
  title: "Lavado por tamaño de vehículo",
  body: "La categoría del vehículo determina el precio base y la duración del lavado.",
  layout: "grid",
  items: tamanos,
};

const serviciosSection: Section = {
  id: "servicios",
  kicker: "Tres niveles",
  title: "Niveles de tratamiento",
  body: "Todos los niveles incluyen lavado a mano y secado sin contacto. Las opciones más completas suman limpieza interior o corrección de pintura.",
  layout: "grid",
  items: servicios,
};

const paquetesSection: Section = {
  id: "paquetes",
  kicker: "Club Gloss",
  title: "Planes con turno fijo",
  body: "Los planes incluyen un turno fijo. La seña del 20% se descuenta del total al retirar el vehículo.",
  layout: "grid",
  items: paquetes,
};

const barSection: Section = {
  id: "bar",
  kicker: "La barra",
  title: "Café y carta de bar",
  body: "El lavado incluye un café de especialidad durante el turno. La carta ofrece panadería, cocina y bebidas con y sin alcohol.",
  layout: "list",
  items: carta,
};

const faq: Section = {
  id: "faq",
  title: "Preguntas frecuentes",
  layout: "list",
  items: [
    {
      id: "f1",
      title: "¿Cuánto tarda el tratamiento?",
      body: "Un Signature de auto compacto tarda 45 minutos; una camioneta, 60. El Integral va de 90 a 120 minutos y el Cerámica de 180 a 240. La hora de entrega depende del estado del vehículo y del trabajo en el box.",
    },
    {
      id: "f2",
      title: "¿Puedo esperar en la barra mientras lavan el auto?",
      body: "Sí. El turno incluye un café de especialidad en la barra, donde también hay bebidas sin alcohol y opciones para comer.",
    },
    {
      id: "f3",
      title: "¿Cómo se paga la seña?",
      body: "La seña es del 20% y se descuenta del total. En un turno real puede pagarse por transferencia o en efectivo al llegar. La demo no realiza cobros.",
    },
    {
      id: "f4",
      title: "¿Qué pasa si llego tarde?",
      body: "Hay un margen de llegada de hasta dos horas después del horario reservado. Si el auto ya está en el box, queda allí hasta el retiro.",
    },
    {
      id: "f5",
      title: "¿La seña se devuelve si cancelo?",
      body: "Con al menos 4 horas de anticipación, la seña se devuelve completa. Con menos de 4 horas, se aplica al turno reservado.",
    },
    {
      id: "f6",
      title: "¿Los datos de esta web son reales?",
      body: "La marca, los precios y la carta son ilustrativos. La demo no tiene sede comercial ni envía los datos ingresados.",
    },
  ],
};

/** ── Contenido completo ────────────────────────────────────────────── */
export const lavadero: LavaderoContent = {
  id: rubro.id,
  brand,
  rubro: rubro.rubro,
  tagline: rubro.tagline,
  objeccion: rubro.objeccion,
  theme: {
    name: "gloss-glass",
    palette: { bg: "#101114", fg: "#F2EDE5", accent: "#D08A3E" },
    // BaseLayout respeta href: no pedir los pesos 700/800 del kit para la serif.
    fonts: {
      display: "Bodoni Moda",
      body: "Archivo",
      href: "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;0,6..96,600;1,6..96,400&family=Archivo:wght@400;500;600&display=swap",
    },
    radius: "0.15rem",
  },
  nav: [
    { label: "Inicio", href: "/" },
    { label: "Servicios", href: "/servicios" },
    { label: "Bar", href: "/bar" },
    { label: "Reservar", href: "/reservar" },
    { label: "Contacto", href: "/contacto" },
    { label: "Legal", href: "/legal" },
  ],
  hero: {
    kicker: "Lavado y cuidado de pintura",
    title: ["Detailing", "y café de especialidad"],
    subtitle: "El turno incluye lavado a mano y un café de especialidad en la barra.",
    cta: { label: "Reservar lavado", href: "/reservar" },
    secondaryCta: { label: "Armar mi tratamiento", href: "/servicios" },
    video: {
      src: video(47833),
      poster: poster(47833),
      alt: "Detalle de pulido sobre la pintura en el box de GLOSS & GLASS (imagen de demostración).",
      isVideo: true,
    },
    live: { label: "Abierto ahora", count: 4, min: 2, max: 6, unit: "mesas libres", interval: 4200 },
  },
  sections: [lavados, serviciosSection, paquetesSection, barSection, faq],
  conversion: {
    id: "reserva",
    kicker: "Reserva de demostración",
    title: "Reserva de lavado",
    body: "La simulación genera un pase con el turno, el código y el importe de la seña.",
    steps: ["Vehículo", "Tratamiento y extras", "Turno y seña", "Pase"],
    options: tamanos,
    slots: [
      { id: "h1", day: "Jueves 20", time: "09:00", places: 3 },
      { id: "h2", day: "Jueves 20", time: "11:30", places: 2 },
      { id: "h3", day: "Jueves 20", time: "15:00", places: 5 },
      { id: "h4", day: "Viernes 21", time: "08:30", places: 4 },
      { id: "h5", day: "Viernes 21", time: "10:45", places: 2 },
      { id: "h6", day: "Viernes 21", time: "13:15", places: 6 },
      { id: "h7", day: "Viernes 21", time: "17:30", places: 3 },
      { id: "h8", day: "Sábado 22", time: "09:30", places: 2 },
      { id: "h9", day: "Sábado 22", time: "14:00", places: 4 },
      { id: "h10", day: "Sábado 22", time: "16:00", places: 5 },
    ],
    demoNotice: "Demo: no se envían datos.",
  },
  legal: {
    company: brand,
    pricesIncludeTaxes: true,
    taxNote:
      "Los precios incluyen IVA. La seña del 20%, sin recargos impositivos, se descuenta del total del tratamiento.",
    withdrawal: {
      enabled: true,
      label: "Botón de baja · Cancelar una reserva online",
      note:
        "El formulario simula la cancelación con un DNI y un email de prueba. Si se cancela con al menos 4 horas de anticipación, la seña se devuelve completa.",
      resolution: "Resolución 316/2018 y 271/2020 — Botón de arrepentimiento para compras online.",
    },
    consumerDefense: {
      label: "Defensa del Consumidor",
      url: "https://www.argentina.gob.ar/produccion/defensadelconsumidor",
    },
    documents: [
      { label: "Términos y condiciones", href: "/legal#terminos" },
      { label: "Política de privacidad", href: "/legal#privacidad" },
      { label: "Información sobre precios", href: "/legal#precios" },
      { label: "Política de cancelaciones", href: "/legal#cancelaciones" },
    ],
    privacy: [
      "La demo funciona con datos de prueba; no hace falta ingresar información personal.",
      "Los datos de prueba de la reserva aparecen en el pase de muestra.",
      "El formulario del pie de página simula una solicitud de baja. No crea un trámite.",
      "Los formularios no envían información a ningún servidor.",
    ],
    terms: [
      "La seña del 20% se toma al confirmar la reserva y se descuenta del precio final del tratamiento.",
      "El pase con código muestra el horario seleccionado en la simulación.",
      "La hora de entrega es orientativa y depende del estado del vehículo y del trabajo en el box.",
      "Con al menos 4 horas de anticipación, la cancelación libera el turno y la seña se devuelve completa.",
      "El tratamiento interior requiere que el vehículo esté libre de objetos personales.",
      "El turno incluye un café de especialidad. El resto de la carta se cobra aparte.",
      "Las bebidas alcohólicas son para mayores de 18 años. Quienes tomen alcohol pueden coordinar un taxi o retirar el auto más tarde.",
    ],
  },
  contact: {
    hours: "Lavadero: lunes a sábado de 8 a 20 h · Barra: martes a sábado de 10 a 22 h; domingos de 10 a 20 h",
  },
};

/** Fotos de la app (pool verificado de `media.ts`). */
export const fotos = {
  tunel: img("1626668893632-6f3a4466d22f", 1200),
  box: img("1590362891991-f776e747a588", 1200),
  garage: img("1492144534655-ae79c964c9d7", 1200),
  tecnico: img("1625047509248-ec889cbff17f", 1200),
  /** Blanco descapotable en calle urbana (Pexels 18542767): tamaño Compacto premium, sin reusar el Fiat de concesionario. */
  chico: pex(18542767, 900),
  barra: img("1517248135467-4c7edcad34c4", 1200),
  medialunas: img("1530610476181-d83430b64dcd", 900),
  brindis: img("1470337458703-46ad1756a187", 900),
} as const;
