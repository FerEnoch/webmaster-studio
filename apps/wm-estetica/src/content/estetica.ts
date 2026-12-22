import type { Photo } from "../lib/media";
import type { Slot } from "../lib/types";

export const brand = "LUMEN";
export const hours = "Lunes a viernes de 9 a 21 h y sábados de 9 a 18 h.";
export const sena = 15_000;
export const pack = { classes: 8, price: 148_000, days: 60 };
export const introPrice = 9_900;
export const natural = { minutes: 30, price: 26_000 };
export const laser = { sessions: 6, price: 240_000 };
export const money = (amount: number) => `$ ${amount.toLocaleString("es-AR")}`;
export const taxes = "Precios finales en pesos argentinos con IVA incluido.";
export const cancellation = "La seña se descuenta del total y se devuelve si se cancela con más de 24 horas de anticipación. Con menos de 24 horas o ante una inasistencia sin aviso, se retiene.";
export const yogaCare = "Fuerza y Movilidad requieren autorización médica en caso de embarazo, posparto, lesión reciente o tratamiento médico. En Descanso y Respiración, las adaptaciones se evalúan con un profesional cualificado.";
export const laserCare = "El láser no se aplica durante el embarazo o la lactancia, sobre piel bronceada, con exposición al sol ni con medicación fotosensibilizante.";
export const comparison = "La comparación es ilustrativa. Se utiliza la misma fotografía con distintos ajustes de color. No muestra resultados de tratamientos.";

export const team = {
  carla: "Carla Méndez",
  nahuel: "Nahuel Rivas",
  ivo: "Ivo Bauso",
  sol: "Sol Ferreyra",
};

type Activity = {
  id: string;
  title: string;
  minutes: number;
  price: number;
  description: string;
  notes: string[];
};
export type Treatment = Activity & {
  category: "Facial" | "Masajes" | "Cejas" | "Manos" | "Depilación";
  image: Photo;
};
export type Practice = Activity & { teacher: string; slots: string[] };
export type Service = Treatment | Practice;

export const tratamientos: Treatment[] = [
  {
    id: "limpieza", title: "Limpieza facial profunda", category: "Facial", image: "facial",
    price: 62_000, minutes: 60,
    description: "La sesión combina vapor, extracción manual suave y una mascarilla calmante. Termina con un masaje de hombros y cuello.",
    notes: ["Se recomienda asistir sin maquillaje ni crema.", "En caso de rosácea activa, es necesaria una evaluación profesional previa."],
  },
  {
    id: "ritual", title: "Ritual Lumen", category: "Facial", image: "aceite",
    price: 84_000, minutes: 75,
    description: "Ritual para piel seca con limpieza, exfoliación enzimática y un ácido de baja concentración. Incluye 15 minutos de masaje del cuero cabelludo.",
    notes: ["En verano se incorpora protección solar.", "Incluye una rutina por escrito. La frecuencia de referencia es cada cuatro semanas, sujeta a evaluación profesional."],
  },
  {
    id: "masaje", title: "Masaje descontracturante", category: "Masajes", image: "aceite",
    price: 72_000, minutes: 60,
    description: "Trabajo por zonas en espalda, cuello y hombros. La presión se ajusta durante la sesión y se puede solicitar una pausa.",
    notes: ["Ante una lesión o molestia reciente, embarazo o tratamiento médico, se requiere valoración profesional para adaptar o suspender la sesión.", "También existe una modalidad de 30 minutos. La tarifa publicada corresponde a 60 minutos."],
  },
  {
    id: "cejas", title: "Cejas: diseño y tinte", category: "Cejas", image: "retrato",
    price: 38_000, minutes: 45,
    description: "Diseño individual y tinte con henna vegetal que se retira con agua tibia. La depilación de la zona se cotiza por separado.",
    notes: ["Se recomienda asistir sin maquillaje en la zona.", "El retoque tiene como referencia los 21 días."],
  },
  {
    id: "uñas", title: "Manicura semipermanente", category: "Manos", image: "materiales",
    price: 56_000, minutes: 90,
    description: "Preparación de la uña, cuidado de cutículas y esmaltado semipermanente. Se trabaja sin acrílico ni uñas postizas.",
    notes: ["Se puede llevar una base propia. La duración estimada del esmalte es de tres a cuatro semanas y puede variar.", `Alternativa fuera de la agenda: uña natural, ${natural.minutes} min por ${money(natural.price)}.`],
  },
  {
    id: "laser", title: "Depilación láser · pack de 6", category: "Depilación", image: "materiales",
    price: laser.price, minutes: 30,
    description: `Láser de diodo en piernas, axilas o línea de bikini. Seis sesiones de 30 minutos en 12 meses, equivalentes a ${money(laser.price / laser.sessions)} por sesión.`,
    notes: [laserCare, "Una inasistencia dentro del plazo de 48 horas descuenta una sesión del pack. La agenda permite elegir un turno por vez."],
  },
];

export const clases: Practice[] = [
  {
    id: "descanso", title: "Descanso", teacher: team.carla, slots: ["sab-1000", "sab-1200"],
    minutes: 60, price: 22_000,
    description: "Práctica en posición recostada con movimientos lentos y respiración prolongada.",
    notes: ["La sala suele estar fresca. Se puede llevar una manta."],
  },
  {
    id: "movilidad", title: "Movilidad", teacher: team.nahuel, slots: ["mar-1915"],
    minutes: 60, price: 22_000,
    description: "Series breves para trabajar la movilidad de caderas, hombros y columna, con pausas y ejercicios de respiración.",
    notes: ["Se utilizan bloques, cintas y mantas."],
  },
  {
    id: "fuerza", title: "Fuerza", teacher: team.ivo, slots: ["jue-1830"],
    minutes: 60, price: 24_000,
    description: "Entrenamiento con peso corporal y bandas. Incluye posturas de yoga para hombros y espalda.",
    notes: ["Se recomienda llevar ropa cómoda y una toalla."],
  },
  {
    id: "ansiedad", title: "Respiración", teacher: team.carla, slots: ["jue-2015"],
    minutes: 75, price: 26_000,
    description: "Secuencia pausada con ejercicios de respiración y un descanso largo al final de la práctica.",
    notes: ["Hasta 14 participantes. Se puede salir de la sala durante la clase."],
  },
];

export const turnos = [
  { id: "lun-1000", day: "Lunes 20", time: "10:00", places: 4 },
  { id: "mar-1130", day: "Martes 21", time: "11:30", places: 3 },
  { id: "mar-1400", day: "Martes 21", time: "14:00", places: 2 },
  { id: "mar-1915", day: "Martes 21", time: "19:15", places: 4 },
  { id: "mie-1200", day: "Miércoles 22", time: "12:00", places: 5 },
  { id: "jue-1800", day: "Jueves 23", time: "18:00", places: 1 },
  { id: "jue-1830", day: "Jueves 23", time: "18:30", places: 3 },
  { id: "jue-1915", day: "Jueves 23", time: "19:15", places: 4 },
  { id: "jue-2015", day: "Jueves 23", time: "20:15", places: 4 },
  { id: "vie-0930", day: "Viernes 24", time: "09:30", places: 2 },
  { id: "vie-1700", day: "Viernes 24", time: "17:00", places: 3 },
  { id: "sab-1000", day: "Sábado 25", time: "10:00", places: 6 },
  { id: "sab-1200", day: "Sábado 25", time: "12:00", places: 2 },
] satisfies Slot[];

export const faq = [
  ["¿Cómo funciona la seña?", `Todos los turnos de la agenda muestran una seña ilustrativa de ${money(sena)}. ${cancellation} En la demostración no se realizan cobros ni devoluciones.`],
  ["¿Se puede tomar una clase suelta?", `Sí. La agenda muestra la tarifa individual de cada actividad. El pack de ${pack.classes} clases cuesta ${money(pack.price)} y vence a los ${pack.days} días corridos desde la primera clase.`],
  ["¿Qué conviene consultar antes de reservar?", `${yogaCare} Para los masajes, una lesión reciente o un tratamiento médico pueden requerir ajustes o la suspensión de la sesión. ${laserCare}`],
  ["¿Qué incluye el espacio de yoga?", "Hay esterillas, bloques, cintas y mantas. El vestidor dispone de duchas y casilleros para usar con candado propio."],
  ["¿Se trabaja con obras sociales?", "Las tarifas son particulares. La demostración no gestiona coberturas, reintegros ni facturación."],
  ["¿Qué muestra el antes y después?", comparison],
  ["¿Se confirma un turno real?", "LUMEN es un estudio ficticio. El pase se genera en este navegador y no ocupa una plaza. No se solicitan datos personales ni se envían mensajes."],
];
