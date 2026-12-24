/** Catalogue for a fictional institution. Fees are final monthly amounts in whole pesos. */
export type Modalidad = 'presencial' | 'online';
export type Meeting = 'visita' | 'video';
export interface Carrera {
  id: string;
  title: string;
  short: string;
  code: string;
  color: string;
  area: string;
  sede: string;
  modalidades: Modalidad[];
  years: number;
  fee: number;
  body: string;
  salida: string;
  points: string[];
  plan: string[];
}
export const carreras: Carrera[] = [
  {
    id: 'ingenieria-software',
    title: 'Ingeniería en Software',
    short: 'Software',
    code: 'IS',
    color: '#244bd8',
    area: 'Ingeniería',
    sede: 'Campus Norte',
    modalidades: ['presencial', 'online'],
    years: 4,
    fee: 68000,
    body: 'El diseño de sistemas se estudia desde la lógica de un programa hasta la arquitectura de aplicaciones que trabajan con grandes volúmenes de datos.',
    salida: 'Desarrollador/a de software en banca digital, retail o logística',
    points: ['Secundario completo', 'Promedio mínimo 6', 'Entrevista de admisión de 30 min'],
    plan: [
      'Programación y lógica',
      'Estructuras de datos y algoritmos',
      'Bases de datos y arquitectura de software',
      'Ingeniería de software y gestión de proyectos',
      'Práctica profesional supervisada',
    ],
  },
  {
    id: 'diseno-grafico',
    title: 'Diseño Gráfico y Comunicación Visual',
    short: 'Diseño gráfico',
    code: 'DG',
    color: '#c45128',
    area: 'Diseño',
    sede: 'Campus Centro',
    modalidades: ['presencial', 'online'],
    years: 3,
    fee: 54000,
    body: 'El trabajo de taller combina tipografía y composición con la producción de piezas editoriales y proyectos de identidad visual para medios impresos y digitales.',
    salida: 'Diseñador/a en agencia, estudio propio o comunicación de empresa',
    points: ['Secundario completo', 'Promedio mínimo 6', 'Portfolio o prueba de taller'],
    plan: [
      'Taller de lenguaje visual',
      'Tipografía y producción gráfica',
      'Diseño para medios digitales',
      'Dirección de arte y comunicación de marca',
      'Proyecto final con cliente real',
    ],
  },
  {
    id: 'administracion-finanzas',
    title: 'Administración y Finanzas',
    short: 'Administración',
    code: 'AF',
    color: '#d79b12',
    area: 'Economía',
    sede: 'Campus Sur',
    modalidades: ['presencial', 'online'],
    years: 4,
    fee: 58000,
    body: 'El análisis de estados financieros y datos comerciales permite estudiar cómo se organizan los recursos y se evalúan proyectos de inversión.',
    salida: 'Analista financiero, controller o consultor de empresas',
    points: ['Secundario completo', 'Promedio mínimo 6', 'Entrevista de admisión'],
    plan: [
      'Contabilidad y estados financieros',
      'Finanzas corporativas y valuation',
      'Marketing y gestión comercial',
      'Análisis de datos para decisiones',
      'Práctica en empresa',
    ],
  },
  {
    id: 'psicologia',
    title: 'Psicología',
    short: 'Psicología',
    code: 'PS',
    color: '#7954b6',
    area: 'Salud',
    sede: 'Campus Norte',
    modalidades: ['presencial'],
    years: 5,
    fee: 62000,
    body: 'La formación relaciona el estudio del comportamiento con la investigación y la práctica clínica supervisada en distintos contextos de salud.',
    salida: 'Psicólogo/a clínico en consultorio, hospital o centro de salud',
    points: ['Secundario completo', 'Promedio mínimo 7', 'Entrevista y charla de motivación'],
    plan: [
      'Psicología general y neurociencia',
      'Métodos de investigación',
      'Psicología clínica y psicopatología',
      'Intervención y dispositivos de salud',
      'Práctica clínica supervisada',
    ],
  },
  {
    id: 'contaduria-publica',
    title: 'Contaduría Pública',
    short: 'Contaduría',
    code: 'CP',
    color: '#067f7b',
    area: 'Economía',
    sede: 'Campus Sur',
    modalidades: ['presencial'],
    years: 4,
    fee: 56000,
    body: 'La lectura de registros contables se complementa con el análisis de costos y el estudio de impuestos y sistemas de control.',
    salida: 'Contador/a público/a en estudio contable o área impositiva',
    points: ['Secundario completo', 'Promedio mínimo 6', 'Entrevista de admisión'],
    plan: [
      'Contabilidad básica y aplicada',
      'Impuestos y régimen legal',
      'Auditoría y control interno',
      'Finanzas aplicadas y costos',
      'Práctica profesional',
    ],
  },
  {
    id: 'tecnologia-alimentos',
    title: 'Licenciatura en Tecnología de Alimentos',
    short: 'Alimentos',
    code: 'TA',
    color: '#528539',
    area: 'Ciencias aplicadas',
    sede: 'Campus Centro',
    modalidades: ['online'],
    years: 4,
    fee: 51000,
    body: 'La cursada online aborda la composición de los alimentos y los métodos de control de calidad mediante casos y simulaciones de procesos de planta.',
    salida: 'Tecnólogo/a de alimentos en industria, bromatología o comercio',
    points: ['Secundario completo', 'Promedio mínimo 6', 'Entrevista de admisión'],
    plan: [
      'Química de alimentos',
      'Microbiología y biología celular',
      'Tecnología de procesos',
      'Normativa y control de calidad',
      'Práctica en planta',
    ],
  },
];
export const sedes = [...new Set(carreras.map((c) => c.sede))];
export const areas = [...new Set(carreras.map((c) => c.area))];
export const campusOverview = {
  file: 'galeria',
  caption: 'Galería central',
  alt: 'Una estudiante camina por la galería entre las aulas y una hilera de árboles.',
};
export const campus = [
  {
    name: sedes[0],
    code: 'N',
    title: 'Laboratorios y biblioteca',
    copy: 'Las salas de trabajo y la biblioteca se conectan con los laboratorios de ingeniería. La residencia se organiza en torno a un patio.',
    photo: 'biblioteca',
    view: {
      file: 'lectura',
      caption: 'Sala de lectura',
      alt: 'Mesas de estudio entre dos hileras de estanterías, vistas desde el piso superior.',
    },
  },
  {
    name: sedes[1],
    code: 'C',
    title: 'Talleres de producción',
    copy: 'Los talleres de diseño comparten un patio con los estudios de grabación y las salas de edición. Es la sede de referencia para la cursada online de Alimentos.',
    photo: 'taller',
    view: {
      file: 'diseno',
      caption: 'Taller de diseño',
      alt: 'Un equipo de diseño compara muestras de color y láminas en una mesa compartida.',
    },
  },
  {
    name: sedes[2],
    code: 'S',
    title: 'Aulas de gestión',
    copy: 'El laboratorio de datos y las aulas de Administración y Contaduría se distribuyen a lo largo de una galería cubierta.',
    photo: 'aulas',
    view: {
      file: 'auditorio',
      caption: 'Aula magna',
      alt: 'Aula escalonada con butacas azules y mesas largas de madera.',
    },
  },
] as const;

export interface Turno {
  id: string;
  day: string;
  time: string;
  places: number;
  type: Meeting;
  sede?: string;
  label: string;
}
export const turnos: Turno[] = [
  {
    id: 'vp-1',
    day: 'Jueves 10',
    time: '10:00',
    places: 8,
    type: 'visita',
    sede: 'Campus Norte',
    label: 'Visita guiada',
  },
  {
    id: 'vp-2',
    day: 'Jueves 10',
    time: '16:00',
    places: 5,
    type: 'visita',
    sede: 'Campus Norte',
    label: 'Visita guiada',
  },
  {
    id: 'vp-3',
    day: 'Viernes 11',
    time: '09:30',
    places: 11,
    type: 'visita',
    sede: 'Campus Centro',
    label: 'Visita guiada',
  },
  {
    id: 'vp-4',
    day: 'Viernes 11',
    time: '15:00',
    places: 3,
    type: 'visita',
    sede: 'Campus Centro',
    label: 'Visita guiada',
  },
  {
    id: 'vp-5',
    day: 'Sábado 12',
    time: '11:00',
    places: 14,
    type: 'visita',
    sede: 'Campus Sur',
    label: 'Visita guiada',
  },
  {
    id: 'vo-1',
    day: 'Martes 12',
    time: '18:30',
    places: 20,
    type: 'video',
    label: 'Videollamada de orientación',
  },
  {
    id: 'vo-2',
    day: 'Miércoles 13',
    time: '19:00',
    places: 17,
    type: 'video',
    label: 'Videollamada de orientación',
  },
  {
    id: 'vo-3',
    day: 'Jueves 14',
    time: '12:00',
    places: 9,
    type: 'video',
    label: 'Videollamada con recorrido virtual',
  },
];

export const tourOverview = {
  file: 'entrada',
  alt: 'Acceso vidriado al edificio principal con grupos de estudiantes bajo la galería.',
};
export const recorrido = [
  {
    id: 'p1',
    title: 'Punto de encuentro',
    view: {
      file: 'plaza',
      alt: 'Un grupo de estudiantes se reúne en la plaza de acceso.',
    },
    minutes: 10,
    description:
      'El equipo de admisión recibe al grupo en la plaza de entrada y presenta las actividades de la visita.',
  },
  {
    id: 'p2',
    title: 'Laboratorio de la carrera',
    view: {
      file: 'laboratorio',
      alt: 'Estaciones de trabajo con computadoras y equipos de medición en el laboratorio.',
    },
    minutes: 20,
    description:
      'En el laboratorio de ingeniería, los estudiantes muestran cómo conectan los equipos de medición con sus programas.',
  },
  {
    id: 'p3',
    title: 'Clase de muestra',
    view: {
      file: 'clase',
      alt: 'Un docente conversa con estudiantes en un aula escalonada.',
    },
    minutes: 25,
    description:
      'Un ejemplo de una actividad de segundo año permite conocer la dinámica de una clase y el trabajo en equipo.',
  },
  {
    id: 'p4',
    title: 'Biblioteca y centro documental',
    view: {
      file: 'biblioteca',
      alt: 'Biblioteca de dos plantas con mesas de lectura junto a los ventanales.',
    },
    minutes: 15,
    description:
      'La visita continúa por las salas de lectura y las colecciones de consulta para trabajos e investigaciones.',
  },
  {
    id: 'p5',
    title: 'Residencia y comedor',
    view: {
      file: 'comedor',
      alt: 'Mesas de madera junto a la escalera y los ventanales del comedor.',
    },
    minutes: 20,
    description:
      'El recorrido termina en los espacios comunes de la residencia y el comedor con una instancia de consultas.',
  },
];
export const cumulative = (index: number) =>
  recorrido.slice(0, index + 1).reduce((sum, s) => sum + s.minutes, 0);
export const visitDuration = cumulative(recorrido.length - 1);

export const becas = [
  {
    id: 'ninguna',
    title: 'Sin beca',
    rate: 0,
    terms: 'Arancel completo. Doce cuotas fijas sin interés ni costo de inscripción.',
  },
  {
    id: 'merito',
    title: 'Beca Mérito',
    rate: 50,
    terms: 'Promedio de 8 o más. Se consideran los mejores promedios de cada cohorte.',
  },
  {
    id: 'economica',
    title: 'Ayuda económica',
    rate: 30,
    terms:
      'El porcentaje depende de la situación económica familiar. El valor de esta simulación es hipotético.',
  },
  {
    id: 'residencia',
    title: 'Beca Residencia',
    rate: 25,
    terms:
      'Para residentes a más de 80 km. Incluye alojamiento en el campus sin valor monetario asignado en este cálculo.',
  },
  {
    id: 'progreso',
    title: 'Beca Progreso',
    rate: 35,
    terms: 'Revisión anual para la renovación con al menos el 80 % de las materias aprobadas.',
  },
] as const;
export type Grant = (typeof becas)[number]['id'];
export const formatMoney = (amount: number) => '$ ' + amount.toLocaleString('es-AR');
export const monthly = (amount: number) => formatMoney(amount) + ' / mes';
export const modes = (c: Carrera) =>
  c.modalidades.map((m) => (m === 'online' ? 'Online' : 'Presencial')).join(' y ');
export function estimate(degree: Carrera, grant: Grant, aid: number) {
  const program = becas.find((b) => b.id === grant) ?? becas[0];
  const percent =
    program.id === 'economica'
      ? Math.min(program.rate, Math.max(0, Number.isFinite(aid) ? Math.round(aid) : 0))
      : program.rate;
  // The slider uses whole percentage points; round the reduction to the nearest peso.
  const discount = Math.round((degree.fee * percent) / 100);
  return { percent, discount, net: degree.fee - discount };
}

export type Filters = { query?: string; sede?: string; mode?: string; area?: string };
const normalize = (s: string) => s.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const filterDegrees = ({ query = '', sede, mode, area }: Filters) =>
  carreras.filter(
    (c) =>
      (!sede || c.sede === sede) &&
      (!area || c.area === area) &&
      (!mode || c.modalidades.some((m) => m === mode)) &&
      normalize([c.title, c.area, ...c.plan].join(' ')).includes(normalize(query)),
  );
export const degreeById = (id: string) => carreras.find((c) => c.id === id);
export const selection = (ids: string[]) => [...new Set(ids)].filter(degreeById).slice(0, 3);

export function readAdmission(search: string) {
  const params = new URLSearchParams(search);
  const id = params.get('carrera') ?? '';
  const mode = params.get('modalidad') ?? '';
  const degree = degreeById(id);
  const invalid =
    params.size > 0 &&
    (!degree ||
      [...params.keys()].some(
        (key) => !['carrera', 'modalidad'].includes(key) || params.getAll(key).length !== 1,
      ) ||
      (params.has('modalidad') && !degree.modalidades.some((m) => m === mode)));
  return {
    id: !invalid && degree ? id : carreras[0].id,
    mode: invalid ? '' : (mode as Modalidad | ''),
    invalid,
  } as const;
}
export const availableSlots = (c: Carrera, type: Meeting) =>
  turnos.filter((t) => t.type === type && (type === 'video' || t.sede === c.sede));
export interface Appointment {
  id: string;
  mode: Modalidad | '';
  type: Meeting;
  slot: string;
}
export function transition(previous: Appointment, change: Partial<Appointment>): Appointment {
  const next = { ...previous, ...change };
  const degree = degreeById(next.id) ?? carreras[0];
  next.id = degree.id;
  if (!degree.modalidades.some((mode) => mode === next.mode)) next.mode = '';
  if (
    next.id !== previous.id ||
    next.mode !== previous.mode ||
    next.type !== previous.type ||
    !next.mode ||
    next.type !== (next.mode === 'online' ? 'video' : 'visita') ||
    !availableSlots(degree, next.type).some((t) => t.id === next.slot)
  )
    next.slot = '';
  return next;
}
export { timeline, validateTimeline } from './curriculum.ts';

export const activities: Record<string, string[]> = {
  'ingenieria-software': ['Programar sistemas', 'Analizar datos'],
  'diseno-grafico': ['Crear piezas visuales', 'Desarrollar proyectos'],
  'administracion-finanzas': ['Analizar datos', 'Desarrollar proyectos'],
  psicologia: ['Estudiar el comportamiento', 'Investigar'],
  'contaduria-publica': ['Organizar registros', 'Analizar datos'],
  'tecnologia-alimentos': ['Investigar', 'Estudiar materiales'],
};
export interface Preferences {
  interests: string[];
  activities: string[];
  modes: string[];
  years: number[];
}
export function recommend(p: Preferences) {
  const ranked = carreras
    .map((degree) => {
      const area = p.interests.includes(degree.area);
      const related = activities[degree.id].filter((a) => p.activities.includes(a));
      const compatible = !p.modes.length || degree.modalidades.some((m) => p.modes.includes(m));
      const duration = !p.years.length || p.years.includes(degree.years);
      const conflicts = [
        ...(!compatible ? ['Modalidad de cursada incompatible'] : []),
        ...(!duration ? ['Duración fuera de la selección'] : []),
      ];
      const reasons = [
        ...(area ? [degree.area] : []),
        ...related,
        ...(compatible && p.modes.length ? ['Modalidad compatible'] : []),
        ...(duration && p.years.length ? ['Duración compatible'] : []),
      ];
      return { degree, score: Number(area) * 2 + related.length, reasons, conflicts };
    })
    .sort((a, b) => b.score - a.score);
  return {
    matches: ranked.filter((r) => !r.conflicts.length).slice(0, 3),
    relevant: ranked
      .filter(
        (r) => !r.conflicts.length && ((!p.interests.length && !p.activities.length) || r.score > 0),
      )
      .map((r) => r.degree),
    excluded: ranked.filter((r) => r.conflicts.length).map((r) => ({ ...r, reasons: r.conflicts })),
  };
}
