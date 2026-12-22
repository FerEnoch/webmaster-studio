/**
 * Contenido de ESQUINA BRILLO — lavadero de autos con bar.
 *
 * Marca ficticia. Los turnos y los datos de contacto son de demostración.
 */

import { appUrl } from "@lib/urls";
import fonts from "../styles/fonts.css?url";
import { precio } from "@lib/precio";
import { RUBROS } from "@lib/rubros";
import type { CatalogItem, RubroContent, Section } from "@lib/types";

const rubro = RUBROS.find((r) => r.id === "lavadero")!;

export const brand = "ESQUINA BRILLO";

export { precio };

/** Derivados locales del pool verificado de media.ts. */
export const fotos = {
  espuma: appUrl("/media/espuma.webp"),
  mobile: appUrl("/media/espuma-780.webp"),
  faros: appUrl("/media/faros.webp"),
  chico: appUrl("/media/compacto.webp"),
  agua: appUrl("/media/agua.webp"),
  terminacion: appUrl("/media/terminacion.webp"),
  salida: appUrl("/media/salida.webp"),
  cafe: appUrl("/media/cafe.webp"),
  medialunas: appUrl("/media/medialunas.webp"),
};

export const proceso = [
  { titulo: "Recepción", texto: "El personal recibe el pase y las llaves del vehículo.", foto: fotos.chico },
  { titulo: "Agua a presión", texto: "El primer enjuague desprende la tierra de la carrocería.", foto: fotos.agua },
  { titulo: "Espuma activa", texto: "El lavado a mano comienza en el techo y termina en las ruedas.", foto: fotos.espuma },
  { titulo: "Secado", texto: "Después del secado se revisan los vidrios y las molduras.", foto: fotos.terminacion },
  { titulo: "Entrega", texto: "El personal avisa en la cafetería cuando el auto está listo.", foto: fotos.salida },
];

/** ── Tamaños de auto (paso 1 de la reserva) ───────────────────────── */
export const tamanos: CatalogItem[] = [
  {
    id: "compacto",
    title: "Compacto",
    kicker: "Hatchback o sedán",
    body: "Fiat Cronos, Gol, Onix, Corolla. Hasta 4,20 m de largo.",
    points: [
      "Espuma activa y lavado a mano",
      "Secado con toalla de microfibra",
      "Limpieza de cauces y paragolpes",
    ],
    meta: [
      { label: "Lavado", value: "35 min" },
      { label: "Desde", value: precio(18500) },
    ],
    price: { amount: precio(18500), note: "lavado exterior, final con impuestos" },
  },
  {
    id: "camioneta",
    title: "Camioneta o SUV",
    kicker: "Desde 4,20 m",
    body: "Hilux, Ranger, Amarok o un SUV mediano o grande.",
    points: [
      "Espuma activa y lavado a mano",
      "Secado con toalla de microfibra",
      "Aire comprimido para la rueda",
    ],
    meta: [
      { label: "Lavado", value: "45 min" },
      { label: "Desde", value: precio(24900) },
    ],
    price: { amount: precio(24900), note: "lavado exterior, final con impuestos" },
  },
  {
    id: "furgon",
    title: "Furgón o 7 plazas",
    kicker: "Utilitario",
    body: "Furgón, combi, camioneta con capota, SUV de 7 plazas.",
    points: [
      "Espuma activa y lavado a mano",
      "Doble pasada de secado",
      "Interior de carga aspirado",
    ],
    meta: [
      { label: "Lavado", value: "55 min" },
      { label: "Desde", value: precio(31900) },
    ],
    price: { amount: precio(31900), note: "lavado exterior, final con impuestos" },
  },
];

/** ── Niveles de lavado (paso 2 de la reserva) ──────────────────────── */
export const servicios: CatalogItem[] = [
  {
    id: "express",
    title: "Brillo Express",
    kicker: "Nivel 1",
    body: "Lavado exterior a mano con espuma activa y secado con aire comprimido.",
    points: [
      "Espuma activa y lavado a mano",
      "Secado sin contacto con aire comprimido",
      "Aroma de Cotton en el habitáculo",
    ],
    meta: [
      { label: "Duración", value: "35 a 55 min" },
      { label: "Desde", value: precio(18500) },
    ],
    price: { amount: precio(18500), note: "desde, final con impuestos" },
  },
  {
    id: "completo",
    title: "Brillo Completo",
    kicker: "Nivel 2",
    body: "Lavado exterior, aspirado, limpieza de tapizados, alfombras y molduras, y encerado.",
    points: [
      "Exterior completo",
      "Interior aspirado y tapizados limpios",
      "Encerado de carnauba",
    ],
    meta: [
      { label: "Duración", value: "75 a 100 min" },
      { label: "Desde", value: precio(32900) },
    ],
    price: { amount: precio(32900), note: "desde, final con impuestos" },
  },
  {
    id: "premium",
    title: "Brillo Premium",
    kicker: "Nivel 3",
    body: "Incluye limpieza de tapizados con vapor, pulido de pintura y sellado cerámico.",
    points: [
      "Todo lo del nivel 2",
      "Higienización con vapor",
      "Pulido y sellado cerámico",
    ],
    meta: [
      { label: "Duración", value: "150 a 210 min" },
      { label: "Desde", value: precio(58900) },
    ],
    price: { amount: precio(58900), note: "desde, final con impuestos" },
  },
];

/** ── Add-ons (paso 2 de la reserva) ────────────────────────────────── */
export const addons: CatalogItem[] = [
  {
    id: "encerado",
    title: "Encerado de carnauba",
    body: "Capa de cera que sella la pintura: brillo y protección por unas semanas.",
    price: { amount: precio(9900), note: "adicional, final" },
  },
  {
    id: "interior",
    title: "Limpieza interior profunda",
    body: "Alfombras, tapizados, filtros de aire y vidrios con producto y vapor seco.",
    price: { amount: precio(12500), note: "adicional, final" },
  },
  {
    id: "vapor",
    title: "Higienización con vapor",
    body: "Vapor a 140 grados en asientos, alfombras y ruedas. Saca olor y ácaros.",
    price: { amount: precio(14900), note: "adicional, final" },
  },
  {
    id: "detalle",
    title: "Detalle premium de pintura",
    body: "Pulido de pintura, corrección de rayas finas y sellado cerámico de 12 meses.",
    price: { amount: precio(39900), note: "adicional, final" },
  },
];

/**
 * Precios finales por (servicio, tamaño). El precio publicado es el que se
 * paga: la app no recalcula nada al vuelo, salvo la seña (20%).
 */
export const PRECIOS: Record<string, Record<string, number>> = {
  express: { compacto: 18500, camioneta: 24900, furgon: 31900 },
  completo: { compacto: 32900, camioneta: 42900, furgon: 51900 },
  premium: { compacto: 58900, camioneta: 76900, furgon: 92900 },
};

/** Porcentaje de seña que se toma al reservar. */
export const SENIA_PORCENTAJE = 0.2;

/** Precios finales de cada add-on (monto fijo, igual para todos los autos). */
export const PRECIOS_ADDONS: Record<string, number> = {
  encerado: 9900,
  interior: 12500,
  vapor: 14900,
  detalle: 39900,
};

/** ── Paquetes productizados (precio fijo + seña) ───────────────────── */
export const paquetes: CatalogItem[] = [
  {
    id: "semanal",
    title: "Brillo Semanal",
    kicker: "Frecuencia semanal",
    body: "Lavado exterior todos los lunes, con café de cortesía en cada turno.",
    points: [
      "4 lavados Express al mes",
      "Turno fijo: siempre el mismo horario",
      "Seña del 20% por cada turno",
    ],
    meta: [
      { label: "Precio mensual", value: precio(55500) },
      { label: "Seña por turno", value: precio(2800) },
    ],
    price: { amount: precio(55500), note: "4 lavados al mes, final con impuestos" },
    badge: "25% de descuento",
  },
  {
    id: "quincenal",
    title: "Esquina Quincenal",
    kicker: "Auto + interior",
    body: "Lavado completo con limpieza interior y encerado cada 15 días.",
    points: [
      "2 lavados Completos al mes",
      "Turno fijo con prioridad",
      "Encerado en cada lavado",
    ],
    meta: [
      { label: "Precio mensual", value: precio(65800) },
      { label: "Seña por turno", value: precio(6600) },
    ],
    price: { amount: precio(65800), note: "2 lavados al mes, final con impuestos" },
  },
  {
    id: "detalle",
    title: "Carta de Detalle",
    kicker: "Frecuencia anual",
    body: "Un lavado Premium al año con pulido, sellado y fotos del vehículo antes y después.",
    points: [
      "1 lavado Premium por año",
      "Foto antes y después",
      "Seña del 20% para reservar el turno",
    ],
    meta: [
      { label: "Precio", value: precio(58900) },
      { label: "Seña", value: precio(11800) },
    ],
    price: { amount: precio(58900), note: "un lavado, final con impuestos" },
  },
];

/** ── Carta del bar ─────────────────────────────────────────────────── */
export const carta: CatalogItem[] = [
  {
    id: "espresso",
    title: "Espresso doble",
    kicker: "Café de barra",
    body: "Café de tueste medio con un vaso de agua.",
    price: { amount: precio(3200) },
  },
  {
    id: "cortado",
    title: "Cortado",
    kicker: "Café de barra",
    body: "Espresso con un poco de leche caliente.",
    price: { amount: precio(3900) },
  },
  {
    id: "capuccino",
    title: "Cappuccino",
    kicker: "Café de barra",
    body: "Espresso con leche, espuma y canela.",
    price: { amount: precio(5400) },
  },
  {
    id: "medialunas",
    title: "Medialunas de manteca (x2)",
    kicker: "Para esperar",
    body: "Recién hechas a las 9 y a las 16. Con dulce de leche o solas.",
    price: { amount: precio(4800) },
  },
  {
    id: "tostado",
    title: "Tostado de la casa",
    kicker: "Para esperar",
    body: "Pan de piedra con queso y pesto.",
    price: { amount: precio(7900) },
  },
  {
    id: "limonada",
    title: "Limonada de la casa",
    kicker: "Sin alcohol",
    body: "Jugo de limón con menta y hielo.",
    price: { amount: precio(6200) },
  },
  {
    id: "cerveza",
    title: "Cerveza tirada",
    kicker: "Algo más",
    body: "Dos variedades disponibles, 330 ml.",
    price: { amount: precio(4500) },
  },
  {
    id: "vermut",
    title: "Vermut de la casa",
    kicker: "Algo más",
    body: "Con hielo, oliva y naranja. De 11 a 19 h.",
    price: { amount: precio(7500) },
  },
];

/** ── Secciones estáticas ────────────────────────────────────────────── */
const lavados: Section = {
  id: "lavados",
  kicker: "Por tamaño de auto",
  title: "Precios por tamaño de vehículo",
  body: "Los precios se actualizan según el tamaño seleccionado e incluyen impuestos.",
  layout: "grid",
  items: tamanos,
};

const serviciosSection: Section = {
  id: "servicios",
  kicker: "Tres niveles",
  title: "Tipos de lavado",
  body: "Los tres servicios incluyen espuma activa, lavado a mano y secado.",
  layout: "grid",
  items: servicios,
};

const paquetesSection: Section = {
  id: "paquetes",
  kicker: "Turno fijo",
  title: "Paquetes con precio fijo y turno reservado",
  body: "La seña es del 20%. El saldo se paga al retirar el vehículo.",
  layout: "grid",
  items: paquetes,
};

const barSection: Section = {
  id: "bar",
  kicker: "La barra",
  title: "Carta del bar",
  body: "Cada lavado incluye un café de cortesía. Los demás productos se cobran por separado.",
  layout: "list",
  items: carta,
};

const faq: Section = {
  id: "faq",
  kicker: "Dudas",
  title: "Preguntas frecuentes",
  layout: "list",
  items: [
    {
      id: "f1",
      title: "¿Cuánto tarda el lavado?",
      body: "El lavado Express tarda entre 35 y 55 minutos, el Completo entre 75 y 100 y el Premium entre 150 y 210. La duración varía según el tamaño y el estado del vehículo.",
    },
    {
      id: "f2",
      title: "¿Puedo esperar adentro mientras lavan el auto?",
      body: "Sí. La cafetería abre de martes a domingo de 10 a 22 h. El lavado incluye un café de cortesía.",
    },
    {
      id: "f3",
      title: "¿Cómo se paga la seña?",
      body: "La seña del 20% se descuenta del precio final. Las formas de pago previstas son transferencia y efectivo. Esta demo solo muestra el cálculo.",
    },
    {
      id: "f4",
      title: "¿Qué pasa si llego tarde?",
      body: "El personal de turno puede recibir el vehículo hasta dos horas después del horario reservado.",
    },
    {
      id: "f5",
      title: "¿La seña se devuelve si cancelo?",
      body: "La seña se devuelve completa si la cancelación se realiza con más de 4 horas de anticipación. Con menos de 4 horas, se retiene.",
    },
    {
      id: "f6",
      title: "¿Los datos de esta web son reales?",
      body: "La marca, los precios y la carta son ficticios. Las reservas son simuladas y los formularios no envían datos.",
    },
  ],
};

const demoContact = {
  phone: "012 3456789",
  address: "Av. Ada Ficticia 1234",
  email: "contacto@esquinabrillo.invalid",
};

/** ── Contenido completo ────────────────────────────────────────────── */
export const lavadero: RubroContent = {
  id: rubro.id,
  brand,
  rubro: rubro.rubro,
  tagline: "Lavado de autos a mano, servicios adicionales y cafetería. Sitio de demostración.",
  objeccion: "¿Cómo se realiza el lavado?",
  theme: {
    name: "esquina-brillo",
    palette: { bg: "#f5f7f4", fg: "#0c192a", accent: "#084fe2" },
    fonts: { display: "Anton", body: "Manrope Variable", href: fonts },
    radius: "0.35rem",
  },
  nav: [
    { label: "Inicio", href: "/" },
    { label: "Servicios", href: "/servicios" },
    { label: "Bar", href: "/bar" },
    { label: "Contacto", href: "/contacto" },
    { label: "Legal", href: "/legal" },
    { label: "Reservar", href: "/reservar" },
  ],
  hero: {
    kicker: "Servicio con turno",
    title: ["Lavado", "de autos", "y cafetería"],
    subtitle: "El lavado a mano incluye un café de cortesía durante la espera.",
    cta: { label: "Reservar un lavado", href: "/reservar" },
    secondaryCta: { label: "Ver los servicios", href: "/servicios" },
    video: {
      src: fotos.espuma,
      alt: "Un Volkswagen blanco cubierto de espuma en el box de lavado.",
      isVideo: false,
    },
    live: { label: "Barra · Demo", count: 2, min: 1, max: 3, unit: "lugares libres", interval: 3800 },
  },
  sections: [lavados, serviciosSection, paquetesSection, barSection, faq],
  conversion: {
    id: "reserva",
    kicker: "Reserva de lavado",
    title: "Reserva de lavado en cuatro pasos",
    body: "El pase incluye el servicio, los adicionales, el horario, la duración estimada y la seña.",
    steps: ["Tu auto", "Lavado y extras", "Turno y seña", "Tu pase"],
    options: tamanos,
    slots: [
      { id: "h1", day: "Martes 21", time: "09:00", places: 3 },
      { id: "h2", day: "Martes 21", time: "11:30", places: 2 },
      { id: "h3", day: "Martes 21", time: "15:00", places: 5 },
      { id: "h4", day: "Miércoles 22", time: "08:30", places: 4 },
      { id: "h5", day: "Miércoles 22", time: "10:45", places: 2 },
      { id: "h6", day: "Miércoles 22", time: "13:15", places: 6 },
      { id: "h7", day: "Miércoles 22", time: "17:30", places: 3 },
      { id: "h8", day: "Jueves 23", time: "09:30", places: 2 },
      { id: "h9", day: "Jueves 23", time: "14:00", places: 4 },
      { id: "h10", day: "Viernes 24", time: "10:00", places: 5 },
    ],
    demoNotice: "Demo: no se envían datos.",
  },
  legal: {
    ...demoContact,
    company: "Esquina Brillo S.A.S. (ficticia)",
    cuit: "No asignado (demo)",
    pricesIncludeTaxes: true,
    taxNote:
      "Los importes incluyen IVA. La seña del 20% se descuenta del total.",
    withdrawal: {
      enabled: true,
      label: "Botón de baja · Cancelar una reserva online",
      note:
        "La simulación de baja requiere un DNI y un correo ficticios. La devolución de la seña corresponde a cancelaciones con más de 4 horas de anticipación.",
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
      "La reserva, las consultas y la baja funcionan con datos ficticios.",
      "Los datos del formulario se utilizan en esta página para mostrar la simulación. No se envían a un servidor ni se comparten con terceros.",
    ],
    terms: [
      "La seña del 20% se toma al confirmar la reserva y se descuenta del precio final del lavado.",
      "El pase de muestra indica el horario seleccionado. La simulación no genera un turno real ni realiza cobros.",
      "El tiempo de entrega puede variar según el estado del auto y la disponibilidad del personal.",
      "La cancelación con más de 4 horas de anticipación permite la devolución de la seña.",
      "Para el lavado interior, el vehículo debe estar libre de objetos personales.",
      "El lavado incluye un café de cortesía. Las demás bebidas se cobran por separado.",
      "Las bebidas alcohólicas están reservadas a mayores de 18 años.",
    ],
  },
  contact: {
    ...demoContact,
    whatsapp: "",
    hours: "Lavadero: lunes a sábado de 8 a 20 h · Barra: martes a domingo de 10 a 22 h",
  },
  jsonLd: {
    "@type": ["LocalBusiness", "AutomotiveBusiness"],
    // Omit the kit's business contact fields from this fictional listing.
    telephone: undefined,
    address: undefined,
    email: undefined,
    priceRange: "$$",
  },
};
