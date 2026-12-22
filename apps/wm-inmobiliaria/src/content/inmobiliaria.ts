import type { CatalogItem, Slot } from "../lib/types";
import type { PhotoId } from "../lib/media";

export const brand = "CLAVE";
export const demoNotice = "Demo: no se envían datos.";

export const barrios = {
  Palermo: "En las calles arboladas conviven casas de los años treinta y edificios de pocas unidades. La selección incluye un patio y un balcón francés.",
  Recoleta: "Los edificios residenciales de los años setenta combinan balcones al frente y patios interiores. La ficha describe cómo se distribuyen los ambientes entre ambos lados.",
  "Villa Crespo": "Entre las casas con jardín y los PH renovados se conservan viviendas de dos plantas con escalera interior y balcón.",
  "Villa Urquiza": "En las manzanas de casas con terreno, parte del espacio exterior se destina a jardines, quinchos y piletas.",
  Núñez: "Los locales de las avenidas comparten edificios con departamentos. Para un uso comercial conviene revisar el acceso de carga y las instalaciones.",
};
export type Barrio = keyof typeof barrios;
export interface Propiedad extends CatalogItem {
  zona: Barrio;
  tipo: "Casa" | "Departamento" | "PH" | "Local";
  ambientes: number;
  m2: number;
  precioUsd: number;
  fotos: [PhotoId, ...PhotoId[]];
  destacado?: boolean;
  dormitorios?: number;
  banos?: number;
  exterior?: string;
  expensas?: number;
  cuota?: number;
  alquiler?: number;
  datos: Record<string, string>;
  points: string[];
  imperfecciones: string[];
}

export const propiedades: Propiedad[] = [
  {
    id: "casa-palermo-hernando",
    title: "Casa de los años 30 con patio",
    zona: "Palermo", tipo: "Casa", ambientes: 4, m2: 148, precioUsd: 385000,
    destacado: true, dormitorios: 2, exterior: "Patio con parral y deck", cuota: 1180,
    fotos: ["patio", "tejas"],
    datos: { Orientación: "Norte", Antigüedad: "38 años según la ficha original; la fecha de construcción requiere verificación." },
    body: "El ventanal de la sala se abre a un patio cercado con parral. La cocina comedor está en la planta baja y los dos dormitorios se encuentran en la planta alta.",
    points: [
      "Patio con deck de madera y espacio para un auto",
      "Cocina comedor con placa vitrocerámica y horno a gas",
      "Dos dormitorios y un escritorio",
      "Calefacción por radiadores en todos los ambientes",
    ],
    imperfecciones: [
      "Mancha de humedad leve en la pared del lavadero, reparada en 2024.",
      "El techo del galpón tiene una infiltración estacional en lluvias fuertes.",
      "El piso de la cocina es de los años setenta y tiene desgaste visible.",
    ],
  },
  {
    id: "depto-recoleta-edificio-70",
    title: "Departamento en edificio de los 70",
    zona: "Recoleta", tipo: "Departamento", ambientes: 3, m2: 92, precioUsd: 285000,
    dormitorios: 2, banos: 1, exterior: "Balcón al frente", expensas: 190, cuota: 890,
    fotos: ["fachadas"], datos: { Antigüedad: "54 años", Piso: "Tercero" },
    body: "El balcón del tercer piso tiene vista abierta sobre una calle interna. La cocina es independiente y conserva el piso de granito. Los dormitorios dan al patio interior.",
    points: [
      "Balcón de 4 m de profundidad con baranda de vidrio",
      "Dos dormitorios con piso de madera y un baño completo",
      "Calefacción por equipos split inverter en cada ambiente",
      "Sala de uso común, lavandería y espacio para bicicletas",
      "Ascensor con servicio de mudanzas",
    ],
    imperfecciones: [
      "El ascensor tiene capacidad para cuatro personas y suele haber espera en hora pico.",
      "En los dormitorios que dan al patio interno se escucha la caldera.",
      "El sistema de agua caliente es individual y tarda unos ocho minutos en calentar.",
    ],
  },
  {
    id: "casa-villa-crespo-jardin",
    title: "Casa con jardín y escalera interna",
    zona: "Villa Crespo", tipo: "Casa", ambientes: 5, m2: 172, precioUsd: 465000,
    destacado: true, dormitorios: 2, exterior: "Jardín de 8 × 12 m y balcón", cuota: 1410,
    fotos: ["jardin"], datos: { Antigüedad: "61 años", Terreno: "320 m²" },
    body: "La planta baja reúne la sala, la cocina y un baño. Una escalera interior conecta con los dos dormitorios con balcón. En el jardín hay un limonero y canteros.",
    points: [
      "Jardín de 8 × 12 m con césped",
      "Escalera interior con baranda de caño",
      "Ventanal de piso a techo en la sala",
      "Dos dormitorios con armarios empotrados",
      "Garaje para dos autos con portón automático",
    ],
    imperfecciones: [
      "La fachada hacia la medianera necesita una nueva mano de pintura.",
      "El cuarto de servicio tiene una pendiente leve y retiene humedad en días de lluvia.",
      "La caldera es de 1998 y requiere una revisión cada seis meses.",
    ],
  },
  {
    id: "ph-palermo-boutique",
    title: "PH en edificio boutique de los 90",
    zona: "Palermo", tipo: "PH", ambientes: 2, m2: 68, precioUsd: 245000,
    exterior: "Balcón francés", expensas: 165, cuota: 760,
    fotos: ["estar"], datos: { Antigüedad: "29 años", Piso: "Segundo" },
    body: "PH amueblado de dos ambientes en un edificio de seis pisos. La cocina con isla se integra a la sala y el balcón francés da a una calle interna.",
    points: [
      "Cocina con isla y artefactos de acero",
      "Baño en suite con ducha tipo lluvia",
      "Balcón francés con persiana automática",
      "Se vende amueblado",
      "Edificio de seis unidades con servicio de limpieza",
    ],
    imperfecciones: [
      "El PH está en el segundo piso y no tiene ascensor.",
      "La vereda es angosta y el acceso a la cochera es compartido.",
      "La caldera es individual y hay que encenderla con anticipación.",
    ],
  },
  {
    id: "casa-villa-urquiza-pileta",
    title: "Casa con pileta y quincho",
    zona: "Villa Urquiza", tipo: "Casa", ambientes: 5, m2: 210, precioUsd: 520000,
    destacado: true, dormitorios: 3, exterior: "Pileta, quincho y balcón", cuota: 1640,
    fotos: ["pileta"], datos: { Antigüedad: "17 años", Terreno: "410 m²" },
    body: "Casa de dos plantas con sala de doble altura y cocina comedor. Dos dormitorios están en planta baja y el tercero tiene balcón en la planta alta. El jardín conecta con el quincho.",
    points: [
      "Sala de doble altura con ventanal al jardín",
      "Pileta de 6 × 3 m con deck y sombra",
      "Quincho con parrilla y barra",
      "Tres dormitorios, dos con vestidor",
      "Calefacción y agua caliente centrales",
    ],
    imperfecciones: [
      "La pileta necesita filtro y cambio de cloro cada 15 días.",
      "La persiana de la sala es manual y se baja a mano.",
      "El garaje es semisubterráneo y el piso se humedece con lluvias fuertes.",
    ],
  },
  {
    id: "local-nunez-comercial",
    title: "Local comercial a media cuadra",
    zona: "Núñez", tipo: "Local", ambientes: 2, m2: 74, precioUsd: 195000,
    expensas: 140, alquiler: 1900,
    fotos: ["vidrio", "sala"], datos: { Antigüedad: "44 años", Depósito: "18 m²" },
    body: "Local con frente vidriado sobre una avenida. Ocupa la planta baja de un edificio residencial de uso mixto y cuenta con dos ambientes y un depósito.",
    points: [
      "Frente vidriado con persiana enrollable",
      "Dos ambientes y un depósito de 18 m²",
      "Piso de loseta pulida y artefacto de gas natural",
      "Aire acondicionado split en ambos ambientes",
      "Acceso de carga y descarga por el pasillo lateral",
    ],
    imperfecciones: [
      "La altura del local es de 2,60 m. Según la ficha, no entra un congelador de altura estándar.",
      "No tiene columna de gases y hay que instalar la campana sobre una base.",
      "La vidriera tiene un golpe en la esquina inferior izquierda.",
    ],
  },
];

export const slots: Slot[] = [
  { id: "s1", day: "Martes 21", time: "10:00", places: 3 },
  { id: "s2", day: "Martes 21", time: "12:30", places: 2 },
  { id: "s3", day: "Martes 21", time: "17:00", places: 4 },
  { id: "s4", day: "Miércoles 22", time: "10:30", places: 5 },
  { id: "s5", day: "Miércoles 22", time: "15:00", places: 2 },
  { id: "s6", day: "Jueves 23", time: "11:00", places: 3 },
  { id: "s7", day: "Jueves 23", time: "18:30", places: 1 },
  { id: "s8", day: "Viernes 24", time: "10:00", places: 4 },
];
