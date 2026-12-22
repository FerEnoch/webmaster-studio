/** Los datos técnicos y comerciales se conservan como datos de la demostración. */
export interface Auto {
  id: string;
  marca: string;
  modelo: string;
  version: string;
  anio: number;
  km: number;
  precio: number;
  /** Referencia editorial sin plazo ni tasa publicados. */
  cuota: number;
  combustible: "Nafta" | "Diésel" | "Híbrido" | "Eléctrico";
  caja: "Manual" | "Automática";
  color: string;
  sucursal: string;
  estado: "Usado" | "Nuevo";
  foto: string;
  fotoAlt: string;
  ficha: { label: string; value: string }[];
  highlights: string[];
  historial: string[];
  badge: string;
}

const specs = (data: Record<string, string>) =>
  Object.entries(data).map(([label, value]) => ({ label, value }));

export const usados: Auto[] = [
  {
    id: "fiat-500-lounge-2019",
    marca: "Fiat",
    modelo: "500",
    version: "Lounge",
    anio: 2019,
    km: 62_400,
    precio: 6_900_000,
    cuota: 145_000,
    combustible: "Nafta",
    caja: "Manual",
    color: "Celeste",
    sucursal: "Dock Sud",
    estado: "Usado",
    foto: "500",
    fotoAlt: "Fiat 500 celeste de perfil frente a una fachada de piedra.",
    ficha: specs({
      Motor: "1.2 8v",
      Potencia: "77 CV",
      Caja: "Manual 5 velocidades",
      Combustible: "Nafta",
      Puertas: "5",
      Airbags: "6",
    }),
    highlights: [
      "Un solo dueño desde 2021",
      "Mantenimiento al día",
      "Neumáticos nuevos de cuatro marcas distintas",
      "Sin uso declarado por fumadores ni traslado de mascotas",
    ],
    historial: [
      "Marzo de 2026 · Revisión general, cambio de correas y mantenimiento completo.",
      "El registro de revisión del chasis no indica el kilometraje.",
      "Documentación al día y transferencia inmediata.",
    ],
    badge: "1 dueño",
  },
  {
    id: "vw-golf-trendline-2021",
    marca: "Volkswagen",
    modelo: "Golf",
    version: "Trendline",
    anio: 2021,
    km: 48_500,
    precio: 12_900_000,
    cuota: 268_000,
    combustible: "Nafta",
    caja: "Manual",
    color: "Azul",
    sucursal: "Dock Sud",
    estado: "Usado",
    foto: "golf",
    fotoAlt: "Volkswagen Golf azul junto a una calle arbolada. Versión R de referencia.",
    ficha: specs({
      Motor: "1.4 TSI",
      Potencia: "150 CV",
      Caja: "Manual 6 velocidades",
      Combustible: "Nafta",
      Puertas: "5",
      Airbags: "6",
    }),
    highlights: [
      "Mantenimiento oficial registrado hasta 2025",
      "Cuatro neumáticos del mismo modelo",
      "Manual de mantenimiento completo",
      "Admite un vehículo como parte de pago",
    ],
    historial: [
      "2024 · Ingreso como parte de pago por un utilitario.",
      "2025 · Último año con mantenimiento oficial registrado.",
      "Peritaje independiente en Avellaneda: motor y caja sin observaciones.",
      "El precio publicado incluye IVA.",
    ],
    badge: "Mantenimiento oficial",
  },
  {
    id: "hyundai-tucson-smart-2020",
    marca: "Hyundai",
    modelo: "Tucson",
    version: "Smart",
    anio: 2020,
    km: 96_200,
    precio: 19_400_000,
    cuota: 372_000,
    combustible: "Nafta",
    caja: "Automática",
    color: "Rojo",
    sucursal: "La Plata",
    estado: "Usado",
    foto: "tucson",
    fotoAlt: "Hyundai Tucson gris de referencia con vista del frente y el lateral.",
    ficha: specs({
      Motor: "2.0 MPI",
      Potencia: "150 CV",
      Caja: "Automática 6 velocidades",
      Combustible: "Nafta",
      Puertas: "5",
      Airbags: "6",
    }),
    highlights: [
      "Tracción integral (AWD)",
      "Cámara 360° y sensores de marcha atrás",
      "Mantenimiento al día",
      "Admite un vehículo como parte de pago",
    ],
    historial: [
      "Dos servicios registrados en el taller oficial.",
      "Revisión del tren delantero y de los frenos sin observaciones.",
      "Transferencia inmediata.",
    ],
    badge: "Cámara 360°",
  },
  {
    id: "ford-expedition-xlt-2019",
    marca: "Ford",
    modelo: "Expedition",
    version: "XLT",
    anio: 2019,
    km: 71_300,
    precio: 27_800_000,
    cuota: 530_000,
    combustible: "Nafta",
    caja: "Automática",
    color: "Blanco",
    sucursal: "San Isidro",
    estado: "Usado",
    foto: "expedition",
    fotoAlt: "Ford Expedition blanca en una carretera entre cerros. Versión Max Limited de referencia.",
    ficha: specs({
      Motor: "3.5 EcoBoost V6",
      Potencia: "380 CV",
      Caja: "Automática 10 velocidades",
      Combustible: "Nafta",
      Puertas: "5",
      Airbags: "7",
    }),
    highlights: [
      "Tracción integral y bloqueo de diferencial",
      "Butacas de cuero con calefacción y ventilación",
      "Seis meses de seguro incluidos en el precio publicado",
      "Admite un vehículo como parte de pago",
    ],
    historial: [
      "Enero de 2026 · Mantenimiento completo y cambio de fluidos.",
      "Peritaje del chasis sin observaciones.",
      "El precio publicado incluye IVA.",
    ],
    badge: "4×4",
  },
];

export const nuevos: Auto[] = [
  {
    id: "tesla-model-3-long-range",
    marca: "Tesla",
    modelo: "Model 3",
    version: "Long Range",
    anio: 2026,
    km: 0,
    precio: 52_900_000,
    cuota: 1_080_000,
    combustible: "Eléctrico",
    caja: "Automática",
    color: "Blanco perla",
    sucursal: "Dock Sud",
    estado: "Nuevo",
    foto: "model-3",
    fotoAlt: "Tesla Model 3 blanco en un camino de montaña.",
    ficha: specs({
      Autonomía: "545 km",
      Carga: "Supercharger 250 kW",
      Potencia: "384 CV",
      Tracción: "RWD",
      Garantía: "4 años / 160.000 km",
      Entrega: "Inmediata",
    }),
    highlights: [
      "Carga en 27 minutos según la ficha de Dock Sud, sin detalle del nivel inicial ni final",
      "Prueba de manejo de 45 minutos sin cargo",
      "Bonificación de patente en 2026",
    ],
    historial: ["Entrega inmediata en Dock Sud.", "Gestión de documentación y patentamiento incluida."],
    badge: "0 km",
  },
  {
    id: "tesla-model-y-long-range-2026",
    marca: "Tesla",
    modelo: "Model Y",
    version: "Long Range AWD",
    anio: 2026,
    km: 0,
    precio: 57_400_000,
    cuota: 1_170_000,
    combustible: "Eléctrico",
    caja: "Automática",
    color: "Blanco perla",
    sucursal: "San Isidro",
    estado: "Nuevo",
    foto: "model-y",
    fotoAlt: "Tesla Model Y blanco en un terreno de grava.",
    ficha: specs({
      Autonomía: "545 km",
      Carga: "Supercharger 250 kW",
      Potencia: "384 CV",
      Tracción: "AWD",
      Garantía: "4 años / 160.000 km",
      Entrega: "En 15 días",
    }),
    highlights: [
      "Carga en 27 minutos según la ficha de San Isidro, sin detalle del nivel inicial ni final",
      "Prueba de manejo de 45 minutos sin cargo",
      "Butacas calefaccionadas y techo panorámico de serie",
    ],
    historial: ["Color de fábrica y matriculación a nombre del comprador.", "Precio final con IVA."],
    badge: "AWD",
  },
  {
    id: "bmw-m4-competition-2026",
    marca: "BMW",
    modelo: "M4",
    version: "Competition xDrive",
    anio: 2026,
    km: 0,
    precio: 78_500_000,
    cuota: 1_590_000,
    combustible: "Nafta",
    caja: "Automática",
    color: "Azul",
    sucursal: "La Plata",
    estado: "Nuevo",
    foto: "m4",
    fotoAlt: "BMW M4 de perfil en acabado plata. Imagen de referencia del modelo.",
    ficha: specs({
      Motor: "3.0 Turbo",
      Potencia: "510 CV",
      Tracción: "xDrive",
      Caja: "Automática 8 velocidades",
      Garantía: "3 años / 100.000 km",
      Entrega: "En 45 días",
    }),
    highlights: [
      "Paquete M Carbon incluido",
      "Tasa preferencial mencionada en el catálogo, sin porcentaje publicado",
      "Entrega en La Plata o Dock Sud a elección",
    ],
    historial: ["El precio incluye IVA y la patente del primer año.", "Servicio de cortesía de 60.000 km."],
    badge: "510 CV",
  },
];
export const stock = [...usados, ...nuevos];
export const spec = (a: Auto, label: string) => a.ficha.find((item) => item.label === label)?.value;
export const nameOf = (a: Auto) => `${a.marca} ${a.modelo}`;
export const condition = (a: Auto) => (a.estado === "Nuevo" ? "0 km" : "Usado");
export const ars = (amount: number) => `$ ${Math.round(amount).toLocaleString("es-AR")}`;
export const km = (value: number) => `${value.toLocaleString("es-AR")} km`;
export const detailPath = (a: Auto) => `/${a.estado === "Nuevo" ? "nuevos" : "usados"}/${a.id}`;
export const byId = (id: unknown) => stock.find((a) => a.id === id);
export function fromQuery(search: string) {
  const ids = new URLSearchParams(search).getAll("auto");
  return ids.length === 1 ? byId(ids[0]) : undefined;
}
export function findCars(autos: Auto[], query: string) {
  const normalize = (value: string) =>
    value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
  const words = normalize(query).split(" ");
  return autos.filter((a) => {
    const text = normalize(`${nameOf(a)} ${a.version}`);
    return words.every((word) => text.includes(word));
  });
}
