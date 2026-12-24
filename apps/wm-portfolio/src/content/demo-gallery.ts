import { CONTRAPESO_FAMILIES } from "../lib/contrapeso.ts";
import { requireRubro } from "../lib/rubros.ts";

export interface DemoImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface GalleryShot extends DemoImage {
  slug: string;
  feature: string;
}

const root = "/media/portfolio-demos";

function shot(id: string, name: string, feature: string, alt: string): GalleryShot {
  const { slug } = requireRubro(id);
  return { slug, feature, alt, src: `${root}/${slug}/${name}.webp`, width: 940, height: 546 };
}

// El orden dentro de cada rubro es editorial, no el orden del catálogo de demos.
const shotsByKey: Record<string, readonly GalleryShot[]> = {
  concesionarios: [
    shot("concesionario", "showroom", "Showroom virtual de vehículos en 3D",
      "Vista del vehículo conceptual en el showroom."),
    shot("concesionario", "usados", "Catálogo de usados con filtros de búsqueda",
      "Catálogo de usados con filtros y vehículos disponibles."),
    shot("concesionario", "ficha", "Ficha de equipamiento y precio",
      "Foto, equipamiento y precio de un Volkswagen Golf Trendline de ejemplo."),
    shot("concesionario", "cuotas", "Simulador de cuotas de financiación",
      "Controles para calcular cuotas de financiación de un usado."),
    shot("concesionario", "prueba", "Agenda de pruebas de manejo",
      "Agenda simulada para elegir una fecha para probar el vehículo."),
    shot("concesionario", "consulta", "Consultas por modelo de vehículo",
      "Selector de vehículo y preguntas para simular una consulta sin enviar mensajes."),
  ],
  multiservicios: [
    shot("lavadero", "tarifas", "Tarifas de lavado por tamaño de vehículo",
      "Lista de lavados y precios por tamaño."),
    shot("lavadero-premium", "cotizacion", "Cotización del lavado según el servicio",
      "Configurador con la vista del auto, los servicios y el precio estimado."),
    shot("lavadero", "adicionales", "Tratamientos extra para el auto",
      "Tratamientos adicionales para sumar al lavado."),
    shot("lavadero-premium", "servicio", "Selección del servicio a reservar",
      "Selección del servicio en el flujo de reserva de demostración."),
    shot("lavadero", "reserva", "Reserva por tipo de vehículo",
      "Selección de tipo de vehículo y servicio para una reserva de prueba."),
    shot("lavadero", "carta", "Carta de cafetería y pastelería con precios",
      "Carta de cafetería con precios y una fotografía de la pastelería."),
  ],
  salud: [
    shot("estetica", "resultados", "Comparación de resultados antes y después",
      "Comparador de fotografías de referencia de un tratamiento."),
    shot("estetica", "tratamientos", "Catálogo de tratamientos y precios",
      "Precios y detalle de un tratamiento de estética."),
    shot("estetica", "yoga", "Horarios y docentes de yoga",
      "Clases de yoga con día, horario, duración y docente."),
    shot("estetica", "turnos", "Turnos para clases y tratamientos",
      "Inicio de la reserva simulada para tratamientos o clases."),
    shot("estetica", "reserva", "Seña y condiciones de la reserva",
      "Aviso sobre seña ilustrativa y condiciones de una reserva de prueba."),
    shot("estetica", "equipo", "Fotos del espacio y del equipo",
      "Fotos del espacio y presentación del equipo de estética y yoga."),
  ],
  institucional: [
    shot("universidad", "campus", "Recorrida virtual por las instalaciones",
      "Recorrido guiado del campus con la fotografía de la biblioteca y la lista de paradas."),
    shot("universidad", "disciplinas", "Mapa de carreras por área de estudio",
      "Atlas de disciplinas con el resumen de Ingeniería en Software."),
    shot("universidad", "carreras", "Buscador de carreras por sede y modalidad",
      "Listado de carreras con filtros y resultados de cursada online."),
    shot("universidad", "becas", "Simulador de aranceles y becas",
      "Cálculo del arancel mensual con una beca de ayuda económica."),
    shot("universidad", "requisitos", "Requisitos de ingreso por carrera",
      "Proceso de admisión y requisitos desplegados por carrera."),
    shot("universidad", "orientacion", "Turnos de orientación académica",
      "Selección de un turno simulado para una videollamada de orientación."),
  ],
  inmobiliaria: [
    shot("inmobiliaria-premium", "mapa", "Mapa de propiedades por localidad",
      "Mapa con accesos al catálogo de propiedades por localidad."),
    shot("inmobiliaria", "filtros", "Filtros de búsqueda por precio",
      "Buscador de propiedades con filtros y resultados del catálogo."),
    shot("inmobiliaria-premium", "ficha", "Galería de fotos y detalle de superficies",
      "Galería, precio y superficies de una casa ficticia."),
    shot("inmobiliaria", "comparador", "Comparación de precios y equipamiento",
      "Tabla para comparar precio, superficie y equipamiento de propiedades ficticias."),
    shot("inmobiliaria-premium", "recorrido", "Recorrido fotográfico por ambientes",
      "Exploración fotográfica interactiva en la ficha de una casa ficticia."),
    shot("inmobiliaria-premium", "asoleamiento", "Simulación del recorrido del sol en 3D",
      "Maqueta del terreno con la hora del sol modificada."),
  ],
  "estudios-profesionales": [
    shot("arquitectura", "ficha", "Ficha de obra con datos del proyecto",
      "Imagen de una obra residencial con datos del proyecto."),
    shot("arquitectura-premium", "maqueta", "Maqueta 3D interactiva con plano",
      "Modelo interactivo con controles de cámara y plano."),
    shot("arquitectura", "comparador", "Comparación del antes y después de la obra",
      "Comparador visual entre dos estados de la obra."),
    shot("arquitectura-premium", "reforma", "Fotos y descripción de la reforma",
      "Ficha de una obra con texto de la intervención y fotografía."),
    shot("arquitectura", "honorarios", "Servicios y honorarios del estudio",
      "Servicios del estudio y alcance del encargo."),
    shot("arquitectura-premium", "presupuesto", "Presupuesto según el alcance de la obra",
      "Selección de parámetros y monto estimativo para una obra."),
  ],
  "locales-y-tiendas": [
    shot("locales-catalogo", "filtros", "Filtros de prendas por talle y color",
      "Prendas disponibles para explorar por categoría, talle y color."),
    shot("tiendas-ecommerce", "variantes", "Stock por talle y variante de la prenda",
      "Ficha con fotografía de la prenda, elección de variante y disponibilidad."),
    shot("locales-catalogo", "medidas", "Tabla de medidas para comparar talles",
      "Tabla de medidas para comparar talles disponibles."),
    shot("tiendas-ecommerce", "carrito", "Carrito con cantidades editables y total",
      "Carrito con la prenda seleccionada, cantidad editable y resumen de compra."),
    shot("locales-catalogo", "local", "Ubicación y horarios del local",
      "Horarios, ubicación y datos útiles para una visita al local."),
    shot("tiendas-ecommerce", "checkout", "Opciones de entrega y medios de pago",
      "Paso para elegir entrega y medio de pago de ejemplo."),
  ],
};

export const DEMO_GALLERY = CONTRAPESO_FAMILIES.map(({ key }) => ({ key, shots: shotsByKey[key] }));

function media(id: string, width: number, height: number, heroAlt: string, phoneAlt: string) {
  const { slug } = requireRubro(id);
  const hero = { src: `${root}/${slug}/hero.webp`, width, height, alt: heroAlt };
  const phone = { src: `${root}/${slug}/phone.webp`, width: 390, height: 2532, alt: phoneAlt };
  return [slug, { hero, phone }] as const;
}

/** El hero es el fondo original; Soluciones superpone el texto o logotipo de la portada. */
export const DEMO_MEDIA: Readonly<Record<string, { hero: DemoImage; phone: DemoImage }>> = Object.fromEntries([
  media("concesionario", 880, 281,
    "Perfil del BMW M4 de la primera escena de Autopista.",
    "Portada con un BMW M4 destacado y el catálogo de vehículos disponibles."),
  media("lavadero", 880, 904,
    "Espuma sobre la carrocería, imagen de apertura del lavadero.",
    "Portada con el lavado y la cafetería, una demostración de limpieza y los precios por tamaño de vehículo."),
  media("lavadero-premium", 880, 495,
    "Imagen fija del GT en el estudio de luz de Gloss & Glass.",
    "Portada con un auto iluminado y las etapas del tratamiento de detailing."),
  media("estetica", 880, 880,
    "Composición circular de la portada de Lumen.",
    "Portada con la oferta de estética y yoga, los tratamientos y un comparador de antes y después."),
  media("universidad", 1440, 960,
    "Una estudiante camina por la galería arbolada del campus.",
    "Portada con la fotografía de la galería del campus, vistas de las sedes y atlas de carreras."),
  media("inmobiliaria", 880, 598,
    "Foto de la primera propiedad en la portada de Clave.",
    "Portada con una propiedad en venta destacada y una selección de casas con espacio exterior."),
  media("inmobiliaria-premium", 880, 587,
    "Casa iluminada junto a la pileta al atardecer.",
    "Portada con Casa Laguna al atardecer, un catálogo de propiedades y un recorrido fotográfico."),
  media("arquitectura", 880, 587,
    "Foto de Casa Duna, la obra del comparador de portada.",
    "Portada con Casa Duna, una presentación del estudio y la selección de obras."),
  media("arquitectura-premium", 880, 869,
    "Planta arquitectónica de Casa Patio usada como vista fija en el hero.",
    "Portada con la maqueta de Casa Patio, su plano y una selección de obras."),
  media("locales-catalogo", 880, 1100,
    "Vestido de lino, primera lámina del hero de TELAR.",
    "Portada con el catálogo de indumentaria, la colección Oficina flexible y preguntas antes de la visita."),
  media("tiendas-ecommerce", 880, 1100,
    "Foto de campaña del hero de TRAMA.",
    "Portada con la Remera pesada 220, la sección de conjuntos y el catálogo de prendas."),
]);
