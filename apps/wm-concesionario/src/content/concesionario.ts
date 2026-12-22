import { img } from "@lib/media";
import type { CatalogItem, RubroContent } from "@lib/types";
import { ars, condition, km, nameOf, nuevos, stock, usados, type Auto } from "./inventory";
export * from "./inventory";

export const brand = "AUTOPISTA";
export const zones = ["Dock Sud", "San Isidro", "La Plata"];
export const notice =
  "Demostración de Webmaster Studio. Los modelos son reales. Las unidades, los precios y la disponibilidad son ficticios.";
export const plans = [
  {
    id: "credito",
    title: "Crédito prendario",
    body: "Hasta el 70% del precio de un usado en 12, 24, 36 o 48 meses. Tasa nominal anual fija del 42%.",
  },
  {
    id: "plan",
    title: "Plan directo",
    body: "Reserva del 20% y saldo en 3, 6 o 9 cuotas fijas sin interés financiero. El plan de ejemplo no requiere informe crediticio. La reserva dura 72 horas y la documentación se firma al completar el saldo.",
  },
  {
    id: "canje",
    title: "Entrega de usado",
    body: "El valor supuesto del vehículo se aplica primero al anticipo. Si el aporte es mayor, se descuenta la diferencia del capital.",
  },
];
export const faq = [
  {
    id: "precios",
    title: "Precios y gastos",
    body: "Los importes están expresados en pesos argentinos e incluyen IVA. La patente, los seguros y los consumibles se consideran por separado salvo indicación en la ficha.",
  },
  {
    id: "referencia",
    title: "Cuota de referencia",
    body: "El catálogo indica un importe mensual sin detallar tasa, anticipo ni plazo. El simulador calcula una cuota independiente con las condiciones del plan seleccionado.",
  },
  {
    id: "estado",
    title: "Historial y garantía de usados",
    body: "Las fichas incluyen las observaciones disponibles. La garantía ilustrativa de motor y caja es de seis meses o de doce meses con financiación de la casa.",
  },
  {
    id: "tasacion",
    title: "Entrega de un vehículo",
    body: "La operación de ejemplo contempla una tasación presencial de 30 minutos sin cargo. El simulador usa únicamente el valor ingresado y no realiza una tasación.",
  },
  {
    id: "prueba",
    title: "Prueba de manejo",
    body: "Cada turno de ejemplo dura 45 minutos. El pase se genera en este navegador sin coordinar una cita real.",
  },
];
export function autoComoItem(a: Auto): CatalogItem {
  return {
    id: a.id,
    title: `${nameOf(a)} ${a.anio}`,
    kicker: a.version,
    body: `${a.estado === "Nuevo" ? condition(a) : km(a.km)} · ${a.sucursal}`,
    points: a.highlights,
    meta: a.ficha,
    price: { amount: ars(a.precio), note: "IVA incluido" },
    media: { src: img(a.foto), alt: a.fotoAlt },
    badge: a.badge,
  };
}
export const concesionario = {
  id: "concesionario",
  brand,
  rubro: "Autos nuevos y usados",
  tagline: notice,
  objeccion: "Condiciones de compra y financiación",
  theme: {
    name: "autopista",
    palette: { bg: "#101113", fg: "#f4f2ec", accent: "#ffcd28" },
    fonts: { display: "Anton", body: "Archivo" },
  },
  nav: [
    { label: "Usados", href: "/usados" },
    { label: "0 km", href: "/nuevos" },
    { label: "Financiación", href: "/financiacion" },
    { label: "Showroom 3D", href: "/#showroom" },
    { label: "Contacto", href: "/contacto" },
  ],
  hero: {
    kicker: brand,
    title: ["Autos nuevos y usados"],
    subtitle: notice,
    cta: { label: "Ver unidades", href: "#stock" },
    video: { src: img("perfil"), alt: nuevos[2].fotoAlt },
    live: { label: "En stock", count: stock.length, unit: "unidades" },
  },
  sections: [
    { id: "usados", title: "Usados seleccionados", items: usados.map(autoComoItem) },
    { id: "nuevos", title: "Modelos 0 km", items: nuevos.map(autoComoItem) },
    { id: "financiacion", title: "Condiciones de financiación", items: plans },
    {
      id: "sucursales",
      title: "Zonas de atención",
      items: zones.map((title, i) => ({ id: `zona-${i}`, title, body: "Lunes a sábado de 9 a 19 h" })),
    },
    { id: "faq", title: "Información comercial", items: faq },
  ],
  conversion: {
    id: "testdrive",
    title: "Agendar test drive",
    steps: ["Unidad", "Turno", "Pase"],
    options: stock.map(autoComoItem),
    slots: [
      { id: "s1", day: "Martes 21", time: "10:00", places: 2 },
      { id: "s2", day: "Martes 21", time: "12:30", places: 3 },
      { id: "s3", day: "Martes 21", time: "16:00", places: 1 },
      { id: "s4", day: "Miércoles 22", time: "09:30", places: 4 },
      { id: "s5", day: "Miércoles 22", time: "11:00", places: 2 },
      { id: "s6", day: "Miércoles 22", time: "15:30", places: 5 },
      { id: "s7", day: "Jueves 23", time: "10:30", places: 3 },
      { id: "s8", day: "Jueves 23", time: "14:00", places: 2 },
      { id: "s9", day: "Sábado 24", time: "11:00", places: 4 },
      { id: "s10", day: "Sábado 24", time: "13:00", places: 1 },
    ],
    demoNotice: "Agenda de demostración. No se envían datos ni se reservan turnos reales.",
  },
  legal: {
    company: "AUTOPISTA · Marca ficticia",
    cuit: "",
    phone: "",
    address: "",
    email: "",
    pricesIncludeTaxes: true,
    taxNote: `${faq[0].body} El catálogo utiliza un IVA ilustrativo del 10,5% que ya está incluido en el precio de cada vehículo.`,
    withdrawal: {
      enabled: false,
      label: "Cancelar simulación",
      note: "La demostración no genera compras ni reservas vinculantes.",
      resolution: "",
    },
    consumerDefense: {
      label: "Defensa del Consumidor",
      url: "https://www.argentina.gob.ar/produccion/defensadelconsumidor",
    },
    documents: [
      { label: "Términos y condiciones", href: "/legal#terminos" },
      { label: "Privacidad", href: "/legal#privacidad" },
      { label: "Precios", href: "/legal#precios" },
    ],
    privacy: [
      "Solo se guardan identificadores del catálogo para favoritos y comparación en el almacenamiento local de este navegador. Pueden quitarse desde la selección. Si el navegador impide guardarlos, la selección es temporal.",
      "Los importes del simulador, el perfil de ejemplo, los turnos y las consultas se procesan en memoria. La aplicación no los envía a terceros ni los guarda al salir de la página.",
      "Los enlaces a financiación y contacto pueden incluir el identificador público de una unidad. La demostración no utiliza cookies de seguimiento.",
    ],
    terms: [
      notice,
      "AUTOPISTA no representa a los fabricantes. Las imágenes ilustran el modelo y pueden diferir en versión, año, color o equipamiento. Las especificaciones del catálogo son ilustrativas y los historiales no equivalen a certificados.",
      "El pase y la conversación de ejemplo se generan localmente. No hay una cita, un asesor conectado ni una operación de compra.",
    ],
  },
  contact: {
    whatsapp: "",
    phone: "",
    address: "",
    email: "",
    hours: "Lunes a sábado de 9 a 19 h · Pruebas los sábados de 10 a 14 h",
  },
} satisfies RubroContent;
