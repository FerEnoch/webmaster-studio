/**
 * Contenido de ESTUDIO VETA — edición PREMIUM del rubro arquitectura.
 *
 * Marca, obras, equipo y honorarios ficticios para demostración.
 *
 * El objeto `arquitecturaPremium` cumple el contrato `RubroContent` del kit
 * (packages/webmaster-kit/types.ts). Los datos propios de esta edición —el
 * modelo 3D, los alcances, las obras, el equipo— se exportan como estructuras
 * propias de la app, siempre al lado del contrato.
 */

import { fotos } from "@lib/media";
import { requireRubro } from "@lib/rubros";
import type { CatalogItem, Conversion, RubroContent, Section } from "@lib/types";

const rubro = requireRubro("arquitectura-premium");

/* ─────────────────────────────────────────────────────────────────────────
   Tipos propios de la app
   ───────────────────────────────────────────────────────────────────────── */

/** Un ambiente del modelo 3D: una superficie navegable del inmueble. */
interface Ambiente {
  id: string;
  /** Nombre del ambiente. */
  nombre: string;
  /** Metros cuadrados. */
  m2: number;
  /** Frase corta del ambiente. */
  detalle: string;
  /** Planta común a la maqueta y al dibujo, en unidades del modelo. */
  caja: { x: number; y: number; w: number; h: number };
  /** Altura de la pared del ambiente, en unidades de la maqueta. */
  alto: number;
  /** Referencia ilustrativa de construcción en USD por m². */
  usdM2: number;
  /** Materiales declarados en el ambiente. */
  materiales: string[];
}

interface Obra {
  id: string;
  title: string;
  year: string;
  superficie: string;
  estado: "Terminada" | "En obra" | "En anteproyecto";
  zona: string;
  resumen: string;
  /** Tipo de obra: alimenta el filtro del archivo. */
  tipo: "Comercial" | "Reforma" | "Obra nueva";
  equipo: string[];
  entregables: string[];
  antes?: { src: string; alt: string };
  despues: { src: string; alt: string };
  nota: string;
}

/** Una etapa del proceso: el mismo guion para todas las obras. */
interface Etapa {
  id: string;
  title: string;
  body: string;
  puntos: string[];
  entrega: string;
  duracion: string;
}

/** Persona del equipo. */
interface Integrante {
  id: string;
  nombre: string;
  rol: string;
  body: string;
}

/** Una escala de proyecto: define el honorario estimado y el plazo. */
interface Alcance {
  id: string;
  title: string;
  body: string;
  incluye: string[];
  semanas: string;
}

/* ─────────────────────────────────────────────────────────────────────────
   Servicios (4 tipos de encargo)
   ───────────────────────────────────────────────────────────────────────── */

export const serviciosItems: CatalogItem[] = [
  {
    id: "proyecto",
    title: "Proyecto completo",
    kicker: "Proyecto y permisos",
    body: "Comparamos tres esquemas y desarrollamos la opción elegida hasta completar los planos de obra y el expediente municipal.",
    points: [
      "Tres esquemas comparados antes de definir el proyecto",
      "Documentación lista para construir y presupuestar",
      "Presentación municipal y seguimiento del expediente",
    ],
    meta: [
      { label: "Plazo", value: "12 a 20 semanas" },
      { label: "Entregable", value: "Proyecto + permisos + seguimiento" },
    ],
    price: { amount: "desde $ 2.150.000", note: "estimación orientativa, IVA incluido" },
    badge: "Más pedido",
  },
  {
    id: "direccion",
    title: "Dirección de obra",
    kicker: "Seguimiento en obra",
    body: "En las visitas semanales verificamos que la ejecución se ajuste al proyecto y registramos el avance en informes con fotografías.",
    points: [
      "Visitas semanales con acta y registro fotográfico",
      "Control de materiales y de subcontratos",
      "Informes quincenales con cronograma actualizado",
    ],
    meta: [
      { label: "Plazo", value: "Durante toda la obra" },
      { label: "Entregable", value: "Informes + control documentado" },
    ],
    price: { amount: "desde $ 980.000", note: "estimación orientativa, IVA incluido" },
  },
  {
    id: "interiorismo",
    title: "Interiorismo",
    kicker: "Equipamiento y montaje",
    body: "Definimos la distribución del mobiliario y las terminaciones. Acompañamos la compra de los materiales y dirigimos el montaje.",
    points: [
      "Plano de mobiliario y jerarquía de circulaciones",
      "Paleta de materiales con muestras físicas",
      "Dirección de montaje y compras acompañadas",
    ],
    meta: [
      { label: "Plazo", value: "8 a 12 semanas" },
      { label: "Entregable", value: "Planos + paleta + montaje" },
    ],
    price: { amount: "desde $ 720.000", note: "estimación orientativa, IVA incluido" },
  },
  {
    id: "permisos",
    title: "Permisos y habilitaciones",
    kicker: "Gestión municipal",
    body: "Revisamos la normativa aplicable al uso previsto y gestionamos la presentación y las correcciones del expediente.",
    points: [
      "Relevamiento de normativa municipal y restricciones",
      "Presentación, subsanaciones y seguimiento",
      "Gestión de habilitación final de uso",
    ],
    meta: [
      { label: "Plazo", value: "6 a 12 semanas" },
      { label: "Entregable", value: "Expediente aprobado + habilitación" },
    ],
    price: { amount: "desde $ 420.000", note: "estimación orientativa, IVA incluido" },
  },
];

/* ─────────────────────────────────────────────────────────────────────────
   Proceso por etapas
   ───────────────────────────────────────────────────────────────────────── */

export const etapas: Etapa[] = [
  {
    id: "escucha",
    title: "Visita y relevamiento",
    body: "Medimos el sitio y revisamos qué permite construir la normativa local.",
    puntos: [
      "Relevamiento del sitio y análisis normativo",
      "Revisión de restricciones y permisos municipales",
      "Presupuesto de obra estimado por metro cuadrado",
    ],
    entrega: "Croquis + números de referencia",
    duracion: "2 a 3 semanas",
  },
  {
    id: "esquemas",
    title: "Tres esquemas",
    body: "Para una misma superficie útil, comparamos la distribución, el costo y el plazo de tres alternativas.",
    puntos: [
      "Tres esquemas con usos y superficies comparados",
      "Estimación de costo y plazo para cada alternativa",
      "Elección del esquema junto con el cliente",
    ],
    entrega: "Esquema elegido + número de consulta",
    duracion: "3 a 4 semanas",
  },
  {
    id: "proyecto",
    title: "Proyecto y permisos",
    body: "Coordinamos los planos de arquitectura con los de estructura e instalaciones y preparamos el presupuesto por escrito.",
    puntos: [
      "Planos de arquitectura, estructura e instalaciones",
      "Pliego de especificaciones y cómputo de materiales",
      "Presupuesto cerrado por escrito, con contingencias a la vista",
    ],
    entrega: "Legajo de proyecto + presupuesto + cronograma",
    duracion: "7 a 10 semanas",
  },
  {
    id: "obra",
    title: "Obra y entrega",
    body: "El informe quincenal reúne fotografías de la obra y detalla las decisiones pendientes de aprobación.",
    puntos: [
      "Visitas semanales con acta y registro fotográfico",
      "Control de subcontratos y cumplimiento del pliego",
      "Informe quincenal con avance y cronograma revisado",
    ],
    entrega: "Obra terminada + documentación conforme",
    duracion: "Durante la obra",
  },
];

/* ─────────────────────────────────────────────────────────────────────────
   Obras
   ───────────────────────────────────────────────────────────────────────── */

export { fotos };

export const obras: Obra[] = [
  {
    id: "casa-alameda",
    title: "Casa Alameda",
    year: "2025",
    superficie: "212 m²",
    estado: "Terminada",
    zona: "San Isidro",
    tipo: "Obra nueva",
    resumen: "Casa de tres dormitorios sobre un lote en esquina, con un patio central que ordena los ambientes alrededor.",
    equipo: ["Estudio Veta", "Ingeniería Costera (estructura)", "Constructora del Sur (ejecución)"],
    entregables: ["Croquis y anteproyecto", "Proyecto con permisos", "Dirección de obra", "Documentación conforme a obra"],
    antes: {
      src: fotos.piso,
      alt: "Estar amueblado con ventanas laterales y una mesa circular.",
    },
    despues: {
      src: fotos.alamedaInterior,
      alt: "Galerías interiores alrededor de un vacío con cubierta de vidrio.",
    },
    nota: "Referencias de iluminación lateral y cenital en espacios diferentes.",
  },
  {
    id: "local-mitre",
    title: "Local Mitre",
    year: "2026",
    superficie: "96 m²",
    estado: "En obra",
    zona: "Palermo",
    tipo: "Comercial",
    resumen: "La reforma de un local en esquina para una cafetería incorpora una vidriera continua y una barra de acero frente a la cocina abierta.",
    equipo: ["Estudio Veta", "Cálculo & Estructuras", "Carpintería Costa"],
    entregables: ["Proyecto", "Licencia de obra", "Dirección de obra", "Habilitación de uso"],
    despues: {
      src: fotos.localConcreto,
      alt: "Interior de hormigón con luz natural en obra (imagen de demostración).",
    },
    nota: "Referencia de luz sobre hormigón visto.",
  },
  {
    id: "piso-velez",
    title: "Piso Vélez",
    year: "2024",
    superficie: "124 m²",
    estado: "Terminada",
    zona: "Villa Crespo",
    tipo: "Reforma",
    resumen: "En este departamento de los años cuarenta, la reforma permitió que la luz del patio alcanzara el fondo del estar.",
    equipo: ["Estudio Veta", "Ingeniería Almendral (estructura)"],
    entregables: ["Croquis", "Proyecto", "Permisos", "Dirección de obra"],
    antes: {
      src: fotos.vacia,
      alt: "Sala con sillones junto a un ventanal en esquina.",
    },
    despues: {
      src: fotos.velezReforma,
      alt: "Luz rasante sobre un muro alto de hormigón junto a un banco.",
    },
    nota: "Referencias de luz directa y reflejada en espacios diferentes.",
  },
  {
    id: "galeria-norte",
    title: "Galería Norte",
    year: "2025",
    superficie: "640 m²",
    estado: "En anteproyecto",
    zona: "La Boca",
    tipo: "Comercial",
    resumen: "El anteproyecto propone cubrir el patio de un galpón de los años sesenta y liberar la planta para su uso como galería.",
    equipo: ["Estudio Veta", "Ingeniería Sparse", "Carpintería Costa"],
    entregables: ["Factibilidad y programa", "Anteproyecto", "Proyecto de reciclaje"],
    despues: {
      src: fotos.galeriaBA,
      alt: "Pasarelas y cerramientos de vidrio sobre un patio interior.",
    },
    nota: "Referencia de circulaciones en un patio cubierto.",
  },
];

/* ─────────────────────────────────────────────────────────────────────────
   Equipo
   ───────────────────────────────────────────────────────────────────────── */

export const equipo: Integrante[] = [
  {
    id: "malena",
    nombre: "Malena Ferreyra",
    rol: "Arquitecta, socia fundadora",
    body: "Dirige el desarrollo del anteproyecto y revisa los planos de arquitectura.",
  },
  {
    id: "santiago",
    nombre: "Santiago Ocampo",
    rol: "Arquitecto, jefe de proyecto",
    body: "Coordina el cronograma y las compras durante la ejecución.",
  },
  {
    id: "renata",
    nombre: "Renata Ocampo",
    rol: "Arquitecta, interiorismo y equipamiento",
    body: "Estudia la distribución interior y prepara las muestras de terminaciones.",
  },
  {
    id: "nicanor",
    nombre: "Nicanor Paiva",
    rol: "Director de obra e ingeniería",
    body: "Supervisa el trabajo de los contratistas y realiza las visitas semanales.",
  },
];

/* ─────────────────────────────────────────────────────────────────────────
   FAQ
   ───────────────────────────────────────────────────────────────────────── */

export const faq = {
  id: "faq",
  kicker: "Dudas",
  title: "Consultas frecuentes",
  layout: "list",
  items: [
    {
      id: "f1",
      title: "¿Cuánto cuesta un proyecto?",
      body: "Los honorarios se estiman según el tipo de encargo y la superficie. El importe definitivo se acuerda por escrito después de la visita.",
    },
    {
      id: "f2",
      title: "¿Cuánto tarda?",
      body: "El relevamiento y el croquis requieren de 2 a 3 semanas. La documentación de proyecto lleva de 7 a 10 semanas. Los plazos municipales varían según la jurisdicción.",
    },
    {
      id: "f3",
      title: "¿Qué representa la maqueta?",
      body: "Casa Patio es un modelo conceptual independiente del archivo de obras. Los acabados elegidos sirven como referencia visual y no modifican los honorarios.",
    },
    {
      id: "f4",
      title: "¿Trabajan con la municipalidad?",
      body: "Sí. Relevamos la normativa del municipio, presentamos el expediente, seguimos las subsanaciones y tramitamos la habilitación final de uso.",
    },
    {
      id: "f5",
      title: "¿Qué pasa si el presupuesto se desvía?",
      body: "El estudio informa el motivo y el importe de la diferencia. Los cambios se cotizan por separado y requieren aprobación por escrito.",
    },
    {
      id: "f6",
      title: "¿Los datos de esta web son reales?",
      body: "No. Es una demostración de portfolio: la marca, las obras, el equipo, los honorarios y los datos de contacto son ficticios.",
    },
  ],
} satisfies Section;

/* ─────────────────────────────────────────────────────────────────────────
   Maqueta 3D: ambientes y planos de referencia
   ───────────────────────────────────────────────────────────────────────── */

export const ambientes: Ambiente[] = [
  {
    id: "estar",
    nombre: "Estar",
    m2: 38,
    detalle: "Un ventanal conecta el estar con la pérgola. El comedor se sitúa junto al paso a la cocina.",
    caja: { x: 0, y: 0, w: 7.6, h: 5 },
    alto: 3.5,
    usdM2: 1450,
    materiales: ["Cemento pulido", "Vidrio fijo", "Robinia"],
  },
  {
    id: "cocina",
    nombre: "Cocina",
    m2: 16,
    detalle: "La isla central deja libre la circulación entre la zona de trabajo y el comedor.",
    caja: { x: 7.6, y: 0, w: 4, h: 4 },
    alto: 2.9,
    usdM2: 1850,
    materiales: ["Mármol Carrara", "Acero inoxidable", "Luz natural"],
  },
  {
    id: "dormitorio",
    nombre: "Dormitorio",
    m2: 22,
    detalle: "El armario ocupa el muro compartido con la cocina. La abertura lateral da al patio.",
    caja: { x: 7.6, y: 4, w: 4, h: 5.5 },
    alto: 2.9,
    usdM2: 1320,
    materiales: ["Losa de cerámica", "Vestidor a medida", "Lino"],
  },
  {
    id: "patio",
    nombre: "Patio",
    m2: 54,
    detalle: "La pérgola cubre parte de la terraza de quebracho y deja espacio para el árbol junto al estar.",
    caja: { x: 0, y: 5, w: 7.6, h: 54 / 7.6 },
    alto: 2.7,
    usdM2: 980,
    materiales: ["Deck de quebracho", "Pérgola de acero", "Vegetación nativa"],
  },
];

/* ─────────────────────────────────────────────────────────────────────────
   Alcances (bandas de escala del cotizador)
   ───────────────────────────────────────────────────────────────────────── */

export const alcances: Alcance[] = [
  {
    id: "a1",
    title: "Hasta 80 m²",
    body: "Reforma pequeña, ampliación o monoambiente.",
    incluye: ["Croquis y dos esquemas", "Documentación para obra", "Presupuesto cerrado"],
    semanas: "6 a 8 semanas",
  },
  {
    id: "a2",
    title: "80 a 150 m²",
    body: "Vivienda de dos o tres dormitorios.",
    incluye: ["Tres esquemas de anteproyecto", "Proyecto y permisos", "Dirección de obra"],
    semanas: "12 a 16 semanas",
  },
  {
    id: "a3",
    title: "150 a 300 m²",
    body: "Local comercial o vivienda con cochera.",
    incluye: [
      "Anteproyecto de arquitectura y de interiorismo",
      "Proyecto y permisos",
      "Dirección de obra y control de subcontratos",
    ],
    semanas: "16 a 22 semanas",
  },
  {
    id: "a4",
    title: "Más de 300 m²",
    body: "Conjunto de viviendas, local grande o galpón.",
    incluye: ["Programa y factibilidad", "Proyecto por etapas con hitos", "Seguimiento de obra y habilitación"],
    semanas: "22 a 32 semanas",
  },
  {
    id: "a5",
    title: "Todavía no sé la superficie",
    body: "La superficie se define durante el relevamiento.",
    incluye: ["Visita y relevamiento", "Croquis a escala", "Número cerrado para decidir"],
    semanas: "2 a 3 semanas",
  },
];

/** Honorarios estimados por tipo de encargo y banda de escala (ARS, IVA incluido). */
export const PRECIOS: Record<string, Record<string, number>> = {
  proyecto: { a1: 2150000, a2: 2850000, a3: 4200000, a4: 6400000, a5: 0 },
  direccion: { a1: 780000, a2: 1150000, a3: 1700000, a4: 2600000, a5: 0 },
  interiorismo: { a1: 720000, a2: 980000, a3: 1450000, a4: 2200000, a5: 0 },
  permisos: { a1: 420000, a2: 480000, a3: 690000, a4: 950000, a5: 0 },
};

/** Porcentaje de seña que se toma al reservar la visita. */
export const SENA = 0.2;

/** Visitas al sitio disponibles para reservar. */
export const visitas: { id: string; day: string; time: string; places: number }[] = [
  { id: "v1", day: "Martes 24", time: "10:00", places: 2 },
  { id: "v2", day: "Martes 24", time: "16:30", places: 1 },
  { id: "v3", day: "Miércoles 25", time: "09:30", places: 3 },
  { id: "v4", day: "Jueves 26", time: "11:00", places: 2 },
  { id: "v5", day: "Jueves 26", time: "17:00", places: 1 },
];

/** Formatea un número como pesos argentinos. */
export function precio(n: number): string {
  return `$ ${n.toLocaleString("es-AR")}`;
}

/* ─────────────────────────────────────────────────────────────────────────
   Contenido completo
   ───────────────────────────────────────────────────────────────────────── */

export const conversion = {
  id: "cotizacion",
  kicker: "Cotización",
  title: "Estimación de honorarios",
  body: "Los honorarios dependen del encargo y la superficie. La visita es simulada.",
  steps: ["Tipo de trabajo", "Escala", "Visita", "Tu pase"],
  options: serviciosItems,
  slots: visitas,
  demoNotice: "Demo: no se envían datos ni se cobra nada.",
} satisfies Conversion;

export const arquitecturaPremium = {
  id: rubro.id,
  brand: "ESTUDIO VETA",
  rubro: rubro.rubro,
  tagline: rubro.tagline,
  objeccion: rubro.objeccion,
  theme: {
    name: "veta",
    palette: rubro.palette,
    fonts: {
      display: "Instrument Serif",
      body: "Manrope Variable",
    },
    radius: "0.25rem",
  },
  nav: [
    { label: "Inicio", href: "/" },
    { label: "Obras", href: "/obras" },
    { label: "Servicios", href: "/servicios" },
    { label: "Estudio", href: "/estudio" },
    { label: "Cotizar", href: "/cotizar" },
    { label: "Contacto", href: "/contacto" },
    { label: "Legal", href: "/legal" },
  ],
  hero: {
    kicker: "Arquitectura y dirección de obra",
    title: ["Casa", "Patio"],
    subtitle: "Una vivienda de una planta con el estar y el dormitorio abiertos a un patio de 54 m².",
    cta: { label: "Cotizar mi proyecto", href: "/cotizar" },
    secondaryCta: { label: "Ver las obras", href: "/obras" },
    video: {
      src: fotos.casaTerminada,
      alt: "Referencia de vivienda contemporánea con un árbol frente a la galería.",
    },
    live: { label: "Agenda simulada", count: 3, min: 1, max: 5, unit: "visitas esta semana", interval: 4600 },
  },
  sections: [faq],
  conversion,
  legal: {
    company: "Estudio Veta Arquitectura (ficticio)",
    cuit: "",
    address: "Buenos Aires, Argentina",
    email: "",
    phone: "",
    pricesIncludeTaxes: true,
    taxNote:
      "Los valores publicados son estimaciones orientativas y incluyen impuestos. El honorario definitivo se cierra por escrito, con el alcance detallado, antes de firmar el encargo.",
    withdrawal: {
      enabled: true,
      label: "Baja de consulta",
      note:
        "La visita es simulada. La opción de baja elimina las preferencias temporales de la maqueta en esta pestaña. El pase se descarta al salir del cotizador.",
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
    ],
    privacy: [
      "El simulador no solicita datos personales. Las opciones de consulta y de visita se procesan en el navegador.",
      "Esta pestaña conserva temporalmente la selección de la maqueta. Se puede borrar desde esta página o al cerrar la pestaña.",
    ],
    terms: [
      "La cotización online es una simulación: no genera contrato ni reserva horas de trabajo.",
      "Los honorarios de proyecto se pagan por etapa, contra entrega de cada etapa documentada.",
      "Los tiempos municipales dependen de cada comuna y no están garantizados por el estudio.",
      "Cualquier modificación de alcance en obra se cotiza aparte y no se ejecuta hasta su aprobación por escrito.",
    ],
  },
  contact: {
    whatsapp: "",
    phone: "",
    email: "",
    address: "Buenos Aires, Argentina",
    hours: "Lunes a viernes de 9 a 19 h (horario de demostración)",
  },
  jsonLd: {
    "@type": "WebPage",
    "about": "Estudio ficticio de arquitectura · Demostración interactiva",
  },
} satisfies RubroContent;
