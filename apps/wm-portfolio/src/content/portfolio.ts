/** Contenido del sitio de Orbital Dev. Emprendimiento unipersonal: sin razón social, CUIT ni domicilio publicados. */

import { apparelCovers, img, pex, poster, video } from "@lib/media";
import type { ApparelCover } from "@lib/media";
import { appUrl } from "@lib/urls";
import { PORTFOLIO, RUBROS } from "@lib/rubros";
import type { CatalogItem, RubroContent, Section } from "@lib/types";
import { DEMO_MEDIA } from "./demo-gallery";

export const brand = "Orbital Dev";
const rubro = "Estudio de desarrollo de software";

// Parte de la composición aprobada; no es el origen ni un destino de navegación.
export const orbitalDesignDomain = "orbitaldev.online";

/** Copy exclusivo del portfolio: no amplía el contrato compartido de los rubros. */
type SolutionId =
  | "concesionario"
  | "lavadero"
  | "lavadero-premium"
  | "estetica"
  | "universidad"
  | "inmobiliaria"
  | "inmobiliaria-premium"
  | "arquitectura"
  | "arquitectura-premium"
  | "locales-catalogo"
  | "tiendas-ecommerce";

type SolutionCopy = {
  tagline: string;
  objeccion: string;
  capabilities: readonly [string, string, string, string?, string?];
  /** Título del panel destacado del rubro en el home. Solo lo usan las demos destacadas. */
  panelTitle?: string;
};

/** Cobertura de las demos y entre tres y cinco ítems por tarjeta. */
const solutionCopy: Record<string, SolutionCopy | undefined> = {
  concesionario: {
    tagline: "Catálogo de vehículos con fichas y consultas comerciales.",
    panelTitle: "Stock y fichas de vehículos",
    objeccion: "Información de cada vehículo y condiciones de compra en un mismo lugar.",
    capabilities: [
      "Consultá autos nuevos. Filtrá y ordená el stock de usados.",
      "Abrí fichas con fotos y detalles de cada vehículo.",
      "Estimá cuotas según el plazo de financiación.",
      "Simulá una prueba de manejo y obtené un ticket de muestra.",
    ],
  },
  lavadero: {
    tagline: "Presentación de servicios de lavado y gestión de reservas.",
    panelTitle: "Reservas de lavado + bar",
    objeccion: "Detalle de los tratamientos y del cuidado del vehículo.",
    capabilities: [
      "Consultá servicios, precios y adicionales de lavado.",
      "Explorá la carta del bar para la espera.",
      "Probá una reserva simulada con ticket de muestra.",
    ],
  },
  "lavadero-premium": {
    tagline: "Solución PREMIUM Gloss & Glass: showroom de luz, bar y detalle.",
    objeccion: "La experiencia premium del rubro: reserva en 30 segundos, cero letra chica.",
    capabilities: [
      "Cotizá en vivo según tamaño del auto, servicio y adicionales.",
      "Recorré una entrada interactiva al desplazarte por la página.",
      "Explorá los servicios y la carta del bar.",
      "Probá una reserva simulada con ticket de muestra.",
    ],
  },
  estetica: {
    tagline: "Servicios de estética, actividades y solicitud de turnos.",
    panelTitle: "Turnos de estética y clases",
    objeccion: "Información sobre tratamientos, profesionales y disponibilidad.",
    capabilities: [
      "Conocé los tratamientos y sus detalles.",
      "Explorá las clases de yoga.",
      "Compará imágenes de antes y después.",
      "Probá una reserva de turno simulada.",
    ],
  },
  universidad: {
    tagline: "Campus fotográfico, oferta académica y admisión.",
    panelTitle: "Oferta académica y admisión",
    objeccion: "Programas de estudio y orientación para futuros estudiantes.",
    capabilities: [
      "Buscá carreras y compará hasta tres opciones.",
      "Recorré el campus en una visita guiada con fotografías.",
      "Consultá becas y requisitos de admisión.",
      "Probá una preinscripción simulada.",
    ],
  },
  inmobiliaria: {
    tagline: "Catálogo de propiedades y coordinación de visitas.",
    panelTitle: "Catálogo de propiedades y visitas",
    objeccion: "Fichas de propiedades con imágenes y características relevantes.",
    capabilities: [
      "Filtrá por zona, tipo, precio y ambientes.",
      "Abrí fichas de propiedades con fotos y detalles.",
      "Probá una visita simulada con ticket de muestra.",
    ],
  },
  "inmobiliaria-premium": {
    tagline: "Demo premium de propiedades con recorridos fotográficos y asoleamiento 3D.",
    objeccion: "Probá la experiencia con propiedades ficticias, sin enviar datos.",
    capabilities: [
      "Recorré los ambientes con un tour fotográfico interactivo.",
      "Cambiá la hora y la estación para ver el asoleamiento del lote en 3D.",
      "Probá simuladores de tasación y de visita, sin generar una solicitud real.",
      "Guardá tus favoritos en este navegador.",
    ],
  },
  arquitectura: {
    tagline: "Presentación de proyectos y consultas de obra.",
    panelTitle: "Proyectos y presupuesto de obra",
    objeccion: "Etapas de trabajo, alcance y criterios para solicitar un presupuesto.",
    capabilities: [
      "Explorá proyectos y sus fichas con antes y después.",
      "Conocé el estudio y las etapas de una obra.",
      "Probá opciones de presupuesto en una consulta simulada.",
    ],
  },
  "arquitectura-premium": {
    tagline: "Solución PREMIUM del rubro arquitectura: recorrido 3D, tour de obra y cotización en vivo.",
    objeccion: "Ver la obra terminada antes de firmar: recorrido 3D, tour y precio en vivo.",
    capabilities: [
      "Navegá un modelo 3D interactivo.",
      "Explorá las fichas de proyectos.",
      "Probá una cotización dinámica al cambiar las opciones.",
      "Organizá una visita simulada, sin reserva real.",
    ],
  },
  "locales-catalogo": {
    tagline: "Telar: catálogo de indumentaria para explorar antes de visitar el local.",
    objeccion: "Mostrá talles, colores y disponibilidad sin sumar un carrito.",
    capabilities: [
      "Combiná filtros por categoría, talle, color y disponibilidad.",
      "Abrí la ficha de una prenda y consultá el stock por variante.",
      "Recorré las colecciones y consultá la guía de talles.",
    ],
  },
  "tiendas-ecommerce": {
    tagline: "TRAMA: tienda de ropa urbana con carrito de compras, entrega y checkout.",
    objeccion: "Mostrá el costo total antes de confirmar el pedido.",
    capabilities: [
      "Elegí variantes con stock y editá las cantidades del carrito.",
      "Compará el costo de envío con el retiro en el local.",
      "Probá los recorridos de Mercado Pago y MODO en un checkout simulado, sin cargos.",
    ],
  },
} satisfies Record<SolutionId, SolutionCopy>;

export const solutions = RUBROS.map((r) => ({ ...r, ...solutionCopy[r.id] }));

export function getSolutionCapabilities(id: string): SolutionCopy["capabilities"] {
  const copy = Object.hasOwn(solutionCopy, id) ? solutionCopy[id] : undefined;
  if (!copy) throw new Error(`Falta el contenido del catálogo para la demo "${id}".`);
  return copy.capabilities;
}

/** Copia aprobada del explorador por rubro (artboard 04, sección #soluciones). */
export interface FamilySubtitleCopy {
  subtitle: string;
  /** Nombre visible alternativo; no cambia el id del rubro ni del kit. */
  displayName?: string;
}

export const familySubtitle: Record<string, FamilySubtitleCopy> = {
  concesionario: {
    subtitle: "Gestiona tu salón, agenda test-drives, visitas y muestras.",
  },
  lavadero: {
    subtitle: "Ofrecé tus productos y servicios con valor agregado y un toque distintivo.",
  },
  estetica: {
    // El id canónico sigue siendo "estetica"; solo el explorador muestra "Salud".
    displayName: "Salud",
    subtitle: "Gestiona y automatiza la agenda para tratamientos y sesiones, turnos profesionales y prestaciones de salud",
  },
  universidad: {
    subtitle: "Muestra la institución de manera única, presenta tu oferta académica y de servicios, acompaña en el on-boarding online",
  },
  inmobiliaria: {
    subtitle: "Publicá tus propiedades con fichas, recorridos fotográficos y asoleamiento 3D.",
  },
  arquitectura: {
    subtitle: "Presenta tus proyectos, arma tu portfolio, gestiona y automatiza turnos, consultas y presupuestos.",
  },
  "locales-y-tiendas": {
    subtitle: "Ofrecé tu catálogo digital y tu tienda online con stock, envío o retiro y checkout.",
  },
};

export function getRubroSubtitle(id: string): string {
  const copy = Object.hasOwn(familySubtitle, id) ? familySubtitle[id] : undefined;
  if (!copy) throw new Error(`Falta el subtítulo del rubro "${id}".`);
  return copy.subtitle;
}

const servicios: Section = {
  id: "servicios",
  kicker: "Servicios",
  title: "Desarrollo de software para tu organización",
  body: "Diseñamos y desarrollamos sitios web y aplicaciones según las necesidades de cada proyecto. Definimos el alcance, las integraciones y el mantenimiento junto con tu equipo.",
  layout: "grid",
  items: [
    {
      id: "consulta",
      title: "Análisis y cotización",
      body: "Revisamos los objetivos y requisitos para preparar una propuesta. Podemos preparar una demo rápida para explorar la solución antes de definir el desarrollo.",
      points: ["Relevamiento de necesidades", "Alcance y prioridades", "Propuesta de trabajo"],
      meta: [{ label: "Modalidad", value: "Según el proyecto" }],
    },
    {
      id: "sitio",
      title: "Sitios web por industria",
      body: "Sitios con contenido, navegación y consultas adaptados a la actividad de tu organización.",
      points: ["Diseño y contenido específicos", "Experiencia móvil y de escritorio", "Formularios y canales de contacto"],
      meta: [{ label: "Plazo estimado", value: "1 a 2 semanas, según alcance" }],
    },
    {
      id: "conversion",
      title: "Aplicaciones e integraciones",
      body: "Desarrollamos funcionalidades conectadas a los sistemas que necesita tu operación, según el alcance acordado.",
      points: ["Backend y bases de datos", "Agendas y gestión de reservas", "Integraciones con pagos y notificaciones"],
      meta: [{ label: "Plazo estimado", value: "3 a 5 semanas, según alcance" }],
    },
    {
      id: "mantenimiento",
      title: "Mantenimiento y soporte",
      body: "Acompañamos la operación del sitio con alojamiento, copias de seguridad y revisiones de rendimiento.",
      points: ["Backups y monitoreo", "Actualizaciones y despliegue", "Canal de consultas"],
      meta: [{ label: "Modalidad", value: "Mensual" }],
    },
  ],
};

const precios: Section = {
  id: "precios",
  kicker: "Valores de referencia",
  title: "Una cotización según el alcance",
  body: "Estos valores orientan la consulta inicial e incluyen impuestos. La propuesta final detalla funcionalidades, plazos y condiciones de cada proyecto.",
  layout: "grid",
  items: [
    {
      id: "plan-home",
      title: "Página de presentación",
      body: "Una página adaptada a tu actividad, con contenido propio y un canal de consulta.",
      points: ["1 a 2 semanas, según alcance", "Hasta 5 secciones", "Formulario, WhatsApp o solicitud de reserva"],
      meta: [{ label: "Incluye", value: "SEO base y despliegue" }],
      price: { amount: "desde USD 300", note: "final, impuestos incluidos" },
    },
    {
      id: "plan-conversion",
      title: "Sitio con integraciones",
      body: "Un sitio con backend para gestionar consultas, turnos o reservas, según lo acordado.",
      points: ["3 a 5 semanas, según alcance", "Turnos, reservas o carritos", "Notificaciones según integración"],
      meta: [{ label: "Incluye", value: "Panel o base de datos" }],
      price: { amount: "USD 600 a 1.200", note: "final, impuestos incluidos" },
    },
    {
      id: "plan-pack",
      title: "Contenido y SEO local",
      body: "Preparación de imágenes, textos y presencia en buscadores para acompañar el desarrollo.",
      points: ["Sesión de fotos o selección de imágenes", "Textos por sección", "Ficha de Google y SEO local"],
      meta: [{ label: "Duración estimada", value: "1 semana" }],
      price: { amount: "+ USD 200", note: "final, impuestos incluidos" },
    },
    {
      id: "plan-mantenimiento",
      title: "Mantenimiento",
      body: "Soporte técnico y revisiones periódicas para mantener el sitio actualizado.",
      points: ["Hosting y backups", "Cambios menores incluidos", "Revisión mensual de rendimiento"],
      meta: [{ label: "Modalidad", value: "Mensual" }],
      price: { amount: "USD 30 a 60 / mes", note: "final, impuestos incluidos" },
    },
  ],
};

const proceso: Section = {
  id: "proceso",
  kicker: "Proceso de trabajo",
  title: "De la consulta a la propuesta de desarrollo",
  body: "Partimos de las necesidades de tu organización para definir una solución, acordar su alcance y planificar la implementación.",
  layout: "timeline",
  items: [
    {
      id: "p1",
      title: "Consulta inicial",
      body: "Nos contás sobre tu actividad, tus objetivos y los procesos que necesitás mejorar.",
      points: ["Actividad y contexto", "Objetivos del proyecto"],
    },
    {
      id: "p2",
      title: "Análisis de requisitos",
      body: "Revisamos funcionalidades, contenido e integraciones. Si ayuda a evaluar la propuesta, podemos preparar una demo rápida.",
      points: ["Necesidades y prioridades", "Sistemas a integrar"],
    },
    {
      id: "p3",
      title: "Cotización y planificación",
      body: "Preparamos una propuesta con alcance, presupuesto y plazos para revisar antes de iniciar el trabajo.",
      points: ["Entregables definidos", "Condiciones y etapas acordadas"],
    },
    {
      id: "p4",
      title: "Desarrollo y seguimiento",
      body: "Implementamos la solución por etapas y revisamos los avances con tu equipo hasta la entrega.",
      points: ["Revisiones de avance", "Validación y puesta en marcha"],
    },
  ],
};

const prueba: Section = {
  id: "prueba",
  kicker: "Criterios de trabajo",
  title: "Calidad y claridad en cada etapa",
  layout: "grid",
  items: [
    {
      id: "lighthouse",
      title: "Rendimiento y accesibilidad",
      body: "Incluimos revisiones de rendimiento, accesibilidad y SEO en el proceso de validación.",
      points: ["Evaluación con herramientas de diagnóstico"],
    },
    {
      id: "un-cta",
      title: "Navegación orientada a objetivos",
      body: "Organizamos el contenido y las acciones principales para facilitar las consultas y el uso del sitio.",
      points: ["Jerarquía de contenido", "Acciones claras"],
    },
    {
      id: "consola",
      title: "Validación técnica",
      body: "Revisamos las vistas móviles y de escritorio y realizamos comprobaciones técnicas antes de la entrega.",
      points: ["Revisión de rutas", "Comprobación de tipos"],
    },
    {
      id: "entrega",
      title: "Alcance documentado",
      body: "La propuesta establece qué se desarrolla y qué integraciones se incluyen, con plazos acordados para cada etapa.",
      points: ["Entregables y condiciones", "Seguimiento del proyecto"],
    },
  ],
};

const faq: Section = {
  id: "faq",
  kicker: "Preguntas frecuentes",
  title: "Información para iniciar un proyecto",
  layout: "list",
  items: [
    {
      id: "f1",
      title: `¿Qué es ${brand}?`,
      body: `${brand} es un emprendimiento unipersonal de desarrollo de software. Diseño y desarrollo sitios web, aplicaciones e integraciones para distintas actividades.`,
    },
    {
      id: "f2",
      title: "¿Qué representan las soluciones por industria?",
      body: "Son ejemplos navegables con marcas y datos de ejemplo. Muestran el enfoque de diseño y desarrollo; no son servicios operativos ni proyectos de clientes.",
    },
    {
      id: "f3",
      title: "¿Cómo se solicita una cotización?",
      body: "La consulta inicial permite revisar objetivos, funcionalidades y necesidades de integración. Con esa información se prepara una propuesta. Te respondemos en 24-48 h hábiles.",
    },
    {
      id: "f4",
      title: "¿Se puede evaluar una idea antes de desarrollarla?",
      body: "Podemos preparar una demo rápida para revisar una idea o una funcionalidad. Su alcance y disponibilidad se acuerdan durante la consulta, sin prometer una entrega en un plazo fijo.",
    },
    {
      id: "f5",
      title: "¿Cómo se definen los plazos y el presupuesto?",
      body: "Dependen del alcance, el contenido disponible y las integraciones necesarias. Los valores publicados son orientativos; la cotización detalla las condiciones antes de comenzar.",
    },
    {
      id: "f6",
      title: "¿Podemos usar nuestras imágenes y nuestra marca?",
      body: "Sí. Trabajamos con la identidad y los materiales de tu organización. Si necesitás contenido adicional, lo incluimos en la propuesta según lo acordado.",
    },
  ],
};

const rubroOptions: CatalogItem[] = solutions.map((r) => ({
  id: r.id,
  kicker: r.nombre,
  title: r.rubro,
  body: r.tagline,
}));

export const portfolio: RubroContent = {
  id: PORTFOLIO.id,
  brand,
  rubro,
  tagline: `${brand}: desarrollo de software, sitios web e integraciones para organizaciones.`,
  objeccion: "Software adaptado a las necesidades de tu organización",
  theme: {
    name: "portfolio",
    palette: { ...PORTFOLIO.palette },
    fonts: {
      display: "Archivo Black",
      body: "Hanken Grotesk",
      // Archivo Black solo ofrece peso 400; se conserva su URL específica.
      href: "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Hanken+Grotesk:wght@400;500;600;700&display=swap",
    },
    radius: "0.6rem",
  },
  nav: [
    { label: "Inicio", href: "/" },
    { label: "Soluciones a medida", href: "/soluciones" },
    { label: "Servicios", href: "/servicios" },
    { label: "Contacto", href: "/contacto" },
    { label: "Legal", href: "/legal" },
  ],
  hero: {
    kicker: rubro,
    title: [brand],
    subtitle: "Diseñamos y desarrollamos sitios web, aplicaciones e integraciones. Acompañamos a tu organización desde la definición del proyecto hasta su implementación y mantenimiento.",
    cta: { label: "Solicitar cotización", href: "#contacto" },
    secondaryCta: { label: "Soluciones a medida", href: "#demos" },
    video: {
      src: video(3257),
      poster: poster(3257),
      alt: "Equipo de software trabajando en un prototipo (imagen de demostración).",
      isVideo: true,
    },
  },
  sections: [servicios, precios, proceso, prueba, faq],
  conversion: {
    id: "demo",
    kicker: "Contacto y cotización",
    title: "Conversemos sobre tu proyecto",
    body: "Contanos qué necesitás para definir el alcance y preparar una cotización. Podemos preparar una demo rápida para explorar la propuesta. Te respondemos en 24-48 h hábiles. Usamos tus datos solo para preparar la cotización.",
    steps: ["Tu proyecto", "Contacto", "Resumen"],
    options: rubroOptions,
    slots: [],
    demoNotice: "Te respondemos en 24-48 h hábiles. Usamos tus datos solo para preparar la cotización.",
  },
  legal: {
    company: brand,
    email: "ferenoch.dev@gmail.com",
    phone: "+54 342 612-1468",
    pricesIncludeTaxes: true,
    taxNote: "Los valores de referencia incluyen impuestos. El presupuesto y las condiciones de pago se definen en la cotización de cada proyecto.",
    withdrawal: {
      enabled: false,
      label: "Botón de baja · Cancelar un servicio online",
      note: "Por el momento no se ofrecen servicios con contratación online, por lo que no hay solicitudes de baja para tramitar por este medio.",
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
      "Los datos del formulario de contacto se usan únicamente para preparar y responder tu cotización. Te respondemos en 24-48 h hábiles.",
      "No compartimos tus datos con terceros ni los usamos con fines publicitarios.",
      "Podés pedir en cualquier momento que corrijamos o eliminemos tus datos escribiendo al email de contacto.",
      "Los enlaces a WhatsApp abren un servicio externo con un mensaje preparado. El mensaje solo se envía si decidís hacerlo desde ese servicio.",
    ],
    terms: [
      `${brand} es un emprendimiento unipersonal de desarrollo de software. Las soluciones por industria son ejemplos de demostración, no servicios operativos ni proyectos de clientes.`,
      "La consulta y la cotización se acuerdan de forma directa por los canales de contacto publicados.",
      "Se puede preparar una demo rápida para evaluar una propuesta; su alcance y disponibilidad se acuerdan durante la consulta, sin un plazo fijo de entrega.",
      "Los valores publicados son de referencia. El alcance, presupuesto, plazos e integraciones se acuerdan en una propuesta específica antes de iniciar un proyecto.",
    ],
  },
  contact: {
    whatsapp: "5493426121468",
    phone: "+54 342 612-1468",
    email: "ferenoch.dev@gmail.com",
    hours: "Lunes a viernes de 8 a 20 h",
  },
  jsonLd: {
    "@type": ["LocalBusiness", "ProfessionalService"],
    areaServed: "AR",
  },
};

/** URL de la portada local más ancha de una demo de indumentaria. */
const apparelCoverSrc = (cover: ApparelCover): string =>
  appUrl(`/media/${cover.file}-${Math.max(...cover.widths)}.webp`);

/** Imágenes ilustrativas de las soluciones por industria. */
export const demoImages: Record<string, string> = {
  concesionario: img("1560958089-b8a1929cea89", 1200),
  // Cover composite: Unsplash 1517248135467-4c7edcad34c4 + https://www.pexels.com/photo/6872591/.
  lavadero: "/images/autolavado-con-bar.webp",
  "lavadero-premium": img("1626668893632-6f3a4466d22f", 1200),
  estetica: img("1570172619644-dfd03ed5d881", 1200),
  universidad: appUrl(DEMO_MEDIA.universidad.hero.src),
  inmobiliaria: img("1512917774080-9991f1c4c750", 1200),
  "inmobiliaria-premium": pex(30781823, 1200), // Misma foto editorial que el hero de la demo.
  arquitectura: img("1487958449943-2429e8be8625", 1200),
  "arquitectura-premium": img("1600585154340-be6161a56a0c", 1200),
  "locales-catalogo": apparelCoverSrc(apparelCovers["locales-catalogo"]),
  "tiendas-ecommerce": apparelCoverSrc(apparelCovers["tiendas-ecommerce"]),
};

export const fotoEstudio = pex(6804073, 1200);
