import type { Carrera } from './universidades.ts';

// Two parallel strands per year. These examples never replace the catalogue's five axes.
type Strand = [string, string];
const examples: Record<string, Strand[][]> = {
  'ingenieria-software': [
    [
      ['Lógica y programación', 'Secuencias e instrucciones para resolver problemas.'],
      ['Matemática discreta', 'Conjuntos y relaciones en modelos computacionales.'],
    ],
    [
      ['Estructuras de datos', 'Listas y árboles para organizar información.'],
      ['Bases de datos', 'Relaciones entre registros y consultas.'],
    ],
    [
      ['Arquitectura de sistemas', 'Interfaces y responsabilidades entre módulos.'],
      ['Gestión de proyectos', 'Planificación y seguimiento de entregas.'],
    ],
    [
      ['Calidad de software', 'Pruebas de comportamiento e integración.'],
      ['Proyecto supervisado', 'Integración de componentes en una aplicación.'],
    ],
  ],
  'diseno-grafico': [
    [
      ['Lenguaje visual', 'Composición mediante forma y color.'],
      ['Tipografía', 'Familias tipográficas y jerarquía de lectura.'],
    ],
    [
      ['Producción editorial', 'Retículas y sistemas de impresión.'],
      ['Medios digitales', 'Ritmo y navegación en interfaces.'],
    ],
    [
      ['Dirección de arte', 'Criterios gráficos de una identidad.'],
      ['Proyecto de comunicación', 'Una propuesta visual a partir de un encargo de ejemplo.'],
    ],
  ],
  'administracion-finanzas': [
    [
      ['Contabilidad inicial', 'Registro de operaciones y balances.'],
      ['Economía', 'Mercados y decisiones de consumo.'],
    ],
    [
      ['Análisis financiero', 'Lectura de estados y flujos de fondos.'],
      ['Gestión comercial', 'Segmentos y canales de distribución.'],
    ],
    [
      ['Finanzas corporativas', 'Valoración de proyectos de inversión.'],
      ['Datos para la gestión', 'Indicadores para interpretar resultados.'],
    ],
    [
      ['Estrategia', 'Comparación de escenarios de negocio.'],
      ['Práctica de gestión', 'Análisis integrado de una organización ficticia.'],
    ],
  ],
  psicologia: [
    [
      ['Psicología general', 'Enfoques sobre el comportamiento humano.'],
      ['Neurociencia', 'Relaciones entre percepción y memoria.'],
    ],
    [
      ['Desarrollo humano', 'Aprendizaje en distintas etapas de la vida.'],
      ['Investigación', 'Lectura de estudios y análisis de evidencia.'],
    ],
    [
      ['Psicología clínica', 'Marcos conceptuales de la práctica clínica.'],
      ['Psicología social', 'Relaciones entre personas y grupos.'],
    ],
    [
      ['Psicopatología', 'Enfoques históricos y contextos de salud.'],
      ['Salud comunitaria', 'Redes de cuidado y trabajo interdisciplinario.'],
    ],
    [
      ['Ética profesional', 'Responsabilidad y límites de la práctica.'],
      ['Práctica supervisada', 'Reflexión sobre situaciones ficticias de atención.'],
    ],
  ],
  'contaduria-publica': [
    [
      ['Registros contables', 'Partidas y organización del libro diario.'],
      ['Derecho comercial', 'Formas de organización de empresas.'],
    ],
    [
      ['Contabilidad aplicada', 'Preparación de estados contables.'],
      ['Régimen impositivo', 'Clasificación de tributos y obligaciones.'],
    ],
    [
      ['Costos', 'Análisis de recursos y producción.'],
      ['Control interno', 'Trazabilidad de procesos y registros.'],
    ],
    [
      ['Auditoría', 'Análisis de documentación de respaldo.'],
      ['Práctica profesional', 'Informe contable de una empresa simulada.'],
    ],
  ],
  'tecnologia-alimentos': [
    [
      ['Química de alimentos', 'Componentes y propiedades de los alimentos.'],
      ['Biología celular', 'Representación de estructuras celulares.'],
    ],
    [
      ['Ciencia de materiales', 'Propiedades de envases y materias primas.'],
      ['Microbiología alimentaria', 'Conceptos de calidad e inocuidad.'],
    ],
    [
      ['Tecnología de procesos', 'Lectura de diagramas de producción.'],
      ['Normativa alimentaria', 'Criterios de trazabilidad y etiquetado.'],
    ],
    [
      ['Gestión de calidad', 'Interpretación de indicadores de control.'],
      ['Planta virtual', 'Análisis de un caso simulado de producción.'],
    ],
  ],
};
export interface Subject {
  id: string;
  year: number;
  title: string;
  description: string;
  needs: string[];
}
export function timeline(c: Carrera): Subject[] {
  const id = (year: number, track: number) => c.id + '-' + year + '-' + track;
  return examples[c.id].flatMap((pair, i, years) =>
    pair.map(([title, description], track) => ({
      id: id(i + 1, track),
      year: i + 1,
      title,
      description,
      needs:
        i === 0 ? [] : i === years.length - 1 && track === 1 ? [id(i, 0), id(i, 1)] : [id(i, track)],
    })),
  );
}
export function validateTimeline(c: Carrera, subjects: Subject[]) {
  const known = new Map(timeline(c).map((s) => [s.id, s.year]));
  const byId = new Map(subjects.map((s) => [s.id, s]));
  const years = new Set(subjects.map((s) => s.year));
  if (known.size !== subjects.length || byId.size !== subjects.length || years.size !== c.years)
    return false;
  // A strictly earlier year on every edge is also a proof of acyclicity.
  return subjects.every(
    (s) =>
      known.get(s.id) === s.year &&
      Number.isInteger(s.year) &&
      s.year > 0 &&
      s.year <= c.years &&
      s.needs.every((id) => {
        const prev = byId.get(id);
        return prev !== undefined && prev.year < s.year;
      }),
  );
}
