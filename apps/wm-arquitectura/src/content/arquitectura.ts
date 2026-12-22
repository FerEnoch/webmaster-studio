import { img, poster, video } from "@lib/media";
import { requireRubro } from "@lib/rubros";
import type { CatalogItem, Conversion, RubroContent, Section } from "@lib/types";

const rubro = requireRubro("arquitectura");
export const brand = "ESTUDIO TRAZO";
export const numberLabel = (index: number) => String(index + 1).padStart(2, "0");

export const servicios = [
  {
    id: "proyecto", title: "Proyecto completo", badge: "Más pedido",
    kicker: "Obra nueva o reforma integral",
    body: "Desde los primeros croquis hasta la documentación para construir y el seguimiento de la obra.",
    points: ["Estudio del sitio y alternativas de distribución", "Planos, especificaciones y cómputo de materiales", "Permisos e informes quincenales de avance con fotografías"],
    meta: [{ label: "Proyecto", value: "10 a 16 semanas" }, { label: "Entrega", value: "Anteproyecto, proyecto y permisos" }],
    price: { amount: "desde $ 1.850.000", note: "final, IVA incluido" },
  },
  {
    id: "direccion", title: "Dirección de obra", kicker: "Obras con proyecto definido",
    body: "Visitas semanales para revisar la ejecución, coordinar a los contratistas y actualizar el cronograma.",
    points: ["Acta y registro fotográfico de cada visita", "Control de calidad y revisión de subcontratos", "Informes de avance con las decisiones pendientes"],
    meta: [{ label: "Plazo", value: "Durante toda la obra" }, { label: "Entrega", value: "Informes quincenales y acta de cierre" }],
    price: { amount: "desde $ 980.000", note: "final, IVA incluido" },
  },
  {
    id: "interiorismo", title: "Interiorismo", kicker: "Viviendas y locales",
    body: "Distribución del mobiliario, selección de materiales e iluminación para espacios existentes.",
    points: ["Plano de mobiliario y circulaciones", "Selección de terminaciones con muestras físicas", "Asistencia en compras y dirección del montaje"],
    meta: [{ label: "Plazo", value: "6 a 10 semanas" }, { label: "Entrega", value: "Planos de interiores y muestras" }],
    price: { amount: "desde $ 640.000", note: "final, IVA incluido" },
  },
  {
    id: "permisos", title: "Permisos y habilitaciones", kicker: "Obras y cambios de uso",
    body: "Revisión de normativa y preparación del expediente para presentar ante el municipio.",
    points: ["Análisis de restricciones del predio", "Presentación y respuesta a observaciones", "Seguimiento del trámite de habilitación de uso"],
    meta: [{ label: "Plazo estimado", value: "4 a 10 semanas" }, { label: "Entrega", value: "Expediente y constancias del trámite" }],
    price: { amount: "desde $ 320.000", note: "final, IVA incluido" },
  },
] satisfies CatalogItem[];

export const etapas = [
  {
    id: "anteproyecto", title: "Anteproyecto", duracion: "2 a 3 semanas",
    body: "En la primera reunión se definen los usos y el presupuesto disponible. El relevamiento permite comparar distintas distribuciones sobre el mismo terreno.",
    puntos: ["Relevamiento y análisis normativo", "Croquis comparativos y estimación por metro cuadrado"],
    entrega: "Croquis del esquema elegido y estimación inicial.",
  },
  {
    id: "proyecto", title: "Proyecto", duracion: "6 a 8 semanas",
    body: "Sobre la propuesta elegida se coordinan los planos de arquitectura, estructura e instalaciones. El pliego define materiales y terminaciones.",
    puntos: ["Documentación técnica y cómputo de materiales", "Presupuesto por escrito con previsión de contingencias"],
    entrega: "Legajo de proyecto, presupuesto y cronograma.",
  },
  {
    id: "obra", title: "Dirección de obra", duracion: "Durante la ejecución",
    body: "Las visitas semanales permiten revisar lo construido y acordar los ajustes antes de iniciar el siguiente trabajo.",
    puntos: ["Control de subcontratos y del cumplimiento del pliego", "Registro fotográfico de las visitas"],
    entrega: "Informe quincenal con avance, cambios y decisiones pendientes.",
  },
  {
    id: "entrega", title: "Entrega", duracion: "2 semanas",
    body: "En un recorrido conjunto se revisan las terminaciones y se registran las tareas pendientes con su fecha de cierre.",
    puntos: ["Recepción y registro de terminaciones", "Revisión de la documentación final"],
    entrega: "Acta de recepción, planos conforme a obra y manual de uso.",
  },
];

export const alcances = [
  {
    id: "a1", title: "Hasta 80 m²", semanas: "6 a 8 semanas",
    body: "Reforma parcial o ampliación pequeña.",
    incluye: ["Dos croquis de anteproyecto", "Documentación para obra", "Presupuesto por escrito"],
  },
  {
    id: "a2", title: "80 a 150 m²", semanas: "10 a 14 semanas",
    body: "Vivienda de dos o tres dormitorios.",
    incluye: ["Tres esquemas de anteproyecto", "Proyecto y permisos", "Dirección de obra"],
  },
  {
    id: "a3", title: "150 a 300 m²", semanas: "14 a 20 semanas",
    body: "Vivienda con cochera o local comercial.",
    incluye: ["Anteproyecto de arquitectura e interiorismo", "Proyecto y permisos", "Dirección de obra y control de subcontratos"],
  },
  {
    id: "a4", title: "Más de 300 m²", semanas: "20 a 32 semanas",
    body: "Vivienda colectiva, local de gran superficie o galpón.",
    incluye: ["Programa y factibilidad", "Proyecto por etapas", "Seguimiento de obra y habilitación"],
  },
  {
    id: "a5", title: "Todavía no sé la superficie", semanas: "2 a 3 semanas",
    body: "Relevamiento inicial para definir la escala del trabajo.",
    incluye: ["Visita y relevamiento", "Croquis de escala", "Presupuesto del proyecto"],
  },
] as const;
export type Alcance = typeof alcances[number];
export interface ConversionArq extends Conversion {
  alcances: readonly Alcance[];
}

export const conversion: ConversionArq = {
  id: "cotizacion", title: "Consulta de presupuesto",
  body: "Simulación de honorarios y plazos según el servicio y la superficie.",
  steps: ["Tipo de proyecto", "Superficie y alcance", "Tus datos", "Confirmación"],
  options: servicios, alcances,
  slots: alcances.map(a => ({ id: a.id, day: a.title, time: a.semanas, places: a.id === "a2" || a.id === "a5" ? 3 : 2 })),
  demoNotice: "Demo: no se envían datos.",
};

export const fotos = {
  dunaAntes: img("1560448204-e02f11c3d0e2"),
  dunaDespues: img("1600585154340-be6161a56a0c"),
  portada: img("1600585154340-be6161a56a0c", 2200),
  azcuenagaAntes: img("1616486338812-3dadae4b4ace"),
  azcuenagaDespues: img("1600210492486-724fe5c67fb0"),
  galeria: img("1487958449943-2429e8be8625"),
  obra: img("1541888946425-d81bb19240f5"),
  estudio: img("1497366754035-f200968a6e72"),
};

interface Foto { src: string; alt: string }
export interface Obra {
  id: string;
  title: string;
  year: string;
  superficie: string;
  estado: "Terminada" | "En curso" | "En anteproyecto";
  zona: string;
  resumen: string;
  equipo: string[];
  entregables: string[];
  antes?: Foto;
  despues: Foto;
  nota: string;
  tipo: string;
  categoria: string;
  servicio: typeof servicios[number]["id"];
  escala: Alcance["id"];
}

const comparativa = "Imágenes ilustrativas de espacios distintos. Los encuadres no coinciden.";
export const obras: Obra[] = [
  {
    id: "casa-duna", title: "Casa Duna", year: "2024", superficie: "186 m²", estado: "Terminada", zona: "San Isidro",
    tipo: "Vivienda unifamiliar", categoria: "Viviendas", servicio: "proyecto", escala: "a3",
    resumen: "La vivienda ocupa un lote en esquina. Las áreas de uso diario se abren al patio, que amplía el espacio de estar al aire libre. El programa incluye dos dormitorios.",
    equipo: ["Estudio Trazo", "Ingeniería Almendral (estructura)", "Constructora del Sur (ejecución)"],
    entregables: ["Anteproyecto", "Proyecto con permisos", "Dirección de obra", "Documentación conforme a obra"],
    antes: { src: fotos.dunaAntes, alt: "Sala con ventanales al jardín y comedor al fondo." },
    despues: { src: fotos.dunaDespues, alt: "Fachada de dos plantas con listones de madera y galería vidriada junto a un árbol." },
    nota: comparativa,
  },
  {
    id: "colectivo-azcuenaga", title: "Colectivo Azcuénaga", year: "2025", superficie: "420 m² · 8 unidades", estado: "Terminada", zona: "Villa Crespo",
    tipo: "Vivienda colectiva", categoria: "Viviendas", servicio: "proyecto", escala: "a4",
    resumen: "Ocho viviendas de 52 m² se organizan alrededor de un patio común. El conjunto reúne el lavadero y el espacio para bicicletas en las áreas compartidas.",
    equipo: ["Estudio Trazo", "Cálculo & Estructuras", "Marmolería Sur"],
    entregables: ["Proyecto de vivienda multifamiliar", "Licencia de obra", "Dirección de obra", "Gestión de habilitación"],
    antes: { src: fotos.azcuenagaAntes, alt: "Sala en tonos claros con un sofá frente a la ventana lateral." },
    despues: { src: fotos.azcuenagaDespues, alt: "Sala con sillones de madera y un ventanal que ilumina la zona de estar." },
    nota: comparativa,
  },
  {
    id: "galeria-curva", title: "Galería Curva", year: "2023", superficie: "1.240 m²", estado: "Terminada", zona: "La Boca",
    tipo: "Galería de arte", categoria: "Cultura", servicio: "permisos", escala: "a4",
    resumen: "La adaptación de un antiguo galpón para uso cultural incorporó el patio cubierto al recorrido de la galería. Las salas de exposición ocupan la planta libre.",
    equipo: ["Estudio Trazo", "Ingeniería Sparse", "Carpintería Costa"],
    entregables: ["Proyecto de reciclaje", "Habilitación cultural", "Interiorismo expositivo"],
    despues: { src: fotos.galeria, alt: "Volúmenes blancos en voladizo sobre una fachada vidriada." },
    nota: "Imagen ilustrativa de arquitectura cultural.",
  },
  {
    id: "casa-portico", title: "Casa Pórtico", year: "2026", superficie: "240 m²", estado: "En curso", zona: "Palermo",
    tipo: "Reforma y ampliación", categoria: "Reformas", servicio: "direccion", escala: "a3",
    resumen: "La ampliación de una vivienda de los años sesenta abre el estar hacia el patio. La reforma también recupera la terraza como espacio de uso diario.",
    equipo: ["Estudio Trazo", "Ingeniería Almendral (estructura)"],
    entregables: ["Anteproyecto", "Proyecto", "Permisos", "Dirección de obra"],
    despues: { src: fotos.obra, alt: "Vista general de una obra con personal técnico y armaduras a la vista." },
    nota: "Imagen ilustrativa del trabajo en obra.",
  },
];

export const referencias = obras.map(({ id, title, servicio, escala, despues }) =>
  ({ id, title, servicio, escala, src: despues.src }));
export type Referencia = typeof referencias[number];

export const materiales = [
  { id: "madera", nombre: "Madera", obra: "casa-duna", posicion: "22% 75%", texto: "Los listones verticales dan continuidad a los paños de fachada. El cambio de dirección en el vano destaca la ventana horizontal." },
  { id: "vidrio", nombre: "Vidrio", obra: "galeria-curva", posicion: "19% 96%", texto: "El cerramiento transparente deja a la vista la modulación de los perfiles. Sobre la entrada, el volumen opaco proyecta sombra." },
  { id: "acero", nombre: "Acero", obra: "casa-portico", posicion: "43% 50%", texto: "En esta referencia de obra, la trama de las barras queda visible antes del hormigonado. Es una de las etapas que se registran durante las visitas." },
];

export const equipo = [
  { id: "lucia", nombre: "Lucía Bandeira", rol: "Arquitecta, socia fundadora", body: "Define el programa con cada cliente y desarrolla las alternativas de anteproyecto." },
  { id: "tomas", nombre: "Tomás Ocampo", rol: "Arquitecto, jefe de proyecto", body: "Coordina la documentación del proyecto, las compras y el calendario de trabajos." },
  { id: "irina", nombre: "Irina Sokolova", rol: "Arquitecta, interiorismo y equipamiento", body: "Estudia la distribución y prepara muestras de materiales, iluminación y mobiliario." },
  { id: "gonzalo", nombre: "Gonzalo Paiva", rol: "Director de obra e ingeniería", body: "Coordina a los contratistas y documenta el avance en las visitas semanales." },
];

export const faq: Section = {
  id: "faq", title: "Preguntas frecuentes", layout: "list",
  items: [
    { id: "f1", title: "¿Cómo se calculan los honorarios?", body: "Los valores publicados indican el importe inicial de cada servicio, con IVA incluido. Para definir el presupuesto se revisan la superficie, el estado del inmueble y la documentación necesaria. El costo de construcción se calcula aparte." },
    { id: "f2", title: "¿Qué plazos tiene un proyecto?", body: "El anteproyecto suele llevar de dos a tres semanas y el desarrollo técnico, de seis a ocho. Los permisos y la duración de la obra dependen del municipio y del alcance acordado." },
    { id: "f3", title: "¿El estudio tramita los permisos?", body: "El servicio de permisos incluye revisar la normativa municipal, presentar el expediente y responder a las observaciones hasta el cierre del trámite." },
    { id: "f4", title: "¿Cómo se sigue el avance de la obra?", body: "El equipo coordina visitas con el cliente. Cada quince días entrega un informe con fotografías, el cronograma actualizado y las decisiones pendientes." },
    { id: "f5", title: "¿Qué ocurre si cambia el alcance?", body: "El estudio detalla el motivo del cambio y su impacto en el costo y el plazo. Los trabajos adicionales requieren aprobación por escrito." },
    { id: "f6", title: "¿Qué validez tiene el comprobante?", body: "Es un ejemplo de consulta. El estudio, las obras, el equipo y los valores son ficticios. La simulación se realiza en este dispositivo." },
  ],
};

const region = "Ciudad de Buenos Aires y Gran Buenos Aires";
const email = "trazo@example.com";
export const arquitectura: RubroContent = {
  id: rubro.id, brand, rubro: rubro.rubro,
  tagline: rubro.tagline,
  objeccion: rubro.objeccion,
  theme: {
    name: "trazo", palette: rubro.palette,
    fonts: { display: "Manrope Variable", body: "Manrope Variable" }, radius: "0",
  },
  nav: [
    { label: "Obras", href: "/obras" }, { label: "Servicios", href: "/servicios" },
    { label: "Estudio", href: "/estudio" }, { label: "Contacto", href: "/contacto" },
  ],
  hero: {
    kicker: "Arquitectura y dirección de obra", title: ["Estudio Trazo"],
    subtitle: "Arquitectura residencial, reformas y espacios comerciales.",
    cta: { label: "Solicitar presupuesto", href: "/cotizacion" },
    secondaryCta: { label: "Ver obras", href: "/obras" },
    video: { src: video(3093), poster: poster(3093), alt: "Escalera y ascensor entre muros de hormigón.", isVideo: true },
    live: { label: "Obras en curso", count: 3, min: 2, max: 4, interval: 4200 },
  },
  sections: [
    { id: "servicios", title: "Servicios", items: servicios, layout: "list" },
    { id: "proceso", title: "Etapas del proyecto", items: etapas.map(e => ({ ...e, points: e.puntos })), layout: "timeline" },
    { id: "obras", title: "Selección de obras", items: obras.map(o => ({ ...o, body: o.resumen, points: o.entregables })), layout: "grid" },
    faq,
  ],
  conversion,
  legal: {
    company: "Estudio Trazo Arquitectura (ficticio)", cuit: "", address: region, email, phone: "",
    pricesIncludeTaxes: true,
    taxNote: "Los honorarios de referencia se expresan en pesos argentinos e incluyen el IVA. La construcción se presupuesta por separado.",
    withdrawal: {
      enabled: true, label: "Baja de consulta", note: "La baja borra los datos de la simulación abierta en esta página. No hay solicitudes almacenadas en un servidor.",
      resolution: "Referencia normativa para operaciones en línea: resoluciones 316/2018 y 271/2020.",
    },
    consumerDefense: { label: "Defensa del Consumidor", url: "https://www.argentina.gob.ar/produccion/defensadelconsumidor" },
    documents: [
      { label: "Términos y condiciones", href: "/legal#terminos" },
      { label: "Privacidad", href: "/legal#privacidad" },
      { label: "Precios", href: "/legal#precios" },
    ],
    privacy: [
      "La demostración funciona con un alias y un correo de ejemplo. Los datos del formulario permanecen solo en la memoria de la página y se descartan al reiniciar la consulta.",
      "Los enlaces desde una obra incluyen únicamente su identificador. La consulta y los mensajes se simulan en el navegador, sin envíos, seguimiento comercial ni almacenamiento persistente.",
    ],
    terms: [
      "Esta demostración de Webmaster Studio presenta un estudio ficticio. Las imágenes de Unsplash y los videos de Mixkit son ilustrativos. Las fichas y los dibujos no constituyen documentación de obra.",
      "El comprobante carece de valor contractual. No genera pagos, reservas ni una solicitud real de servicios.",
      "El modelo de trabajo prevé honorarios por etapa documentada. Los plazos municipales dependen de cada jurisdicción y los cambios de alcance requieren aprobación por escrito.",
    ],
  },
  contact: { whatsapp: "", phone: "", address: region, email, hours: "Lunes a viernes de 9 a 19 h" },
  jsonLd: { "@context": "https://schema.org", "@type": "WebSite", name: "Estudio Trazo · Demostración de arquitectura", inLanguage: "es-AR", description: "Sitio de demostración de un estudio ficticio de arquitectura. Consultas simuladas." },
};
