import { carreras, modes, monthly, type Carrera } from '../content/universidades';
import { admissionLink } from '../lib/links';
import { colorOf, CompareButton, type DegreeActions } from './DegreeDetail';
import { Discipline } from './Identity';

// Each adjacency describes a theme, never a credit transfer.
const positions = [
  [24, 12],
  [76, 12],
  [24, 50],
  [76, 50],
  [24, 88],
  [76, 88],
];
const links: [number, number, string][] = [
  [0, 1, 'Interfaces'],
  [0, 2, 'Análisis de datos'],
  [1, 3, 'Percepción'],
  [2, 4, 'Balances'],
  [3, 5, 'Investigación'],
  [4, 5, 'Control de costos'],
];
export default function Atlas({
  results,
  active,
  set,
  actions,
}: {
  results: Carrera[];
  active: Carrera;
  set: (id: string) => void;
  actions: DegreeActions;
}) {
  return (
    <div className="atlas">
      <div className="network">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {links.map(([a, b, label]) => (
            <line
              key={label}
              x1={positions[a][0]}
              y1={positions[a][1]}
              x2={positions[b][0]}
              y2={positions[b][1]}
              pathLength="1"
              className={active === carreras[a] || active === carreras[b] ? 'selected' : ''}
              opacity={results.includes(carreras[a]) && results.includes(carreras[b]) ? 1 : 0.12}
            />
          ))}
        </svg>
        {links.map(
          ([a, b, label]) =>
            results.includes(carreras[a]) &&
            results.includes(carreras[b]) && (
              <span
                key={label}
                className={positions[a][1] === positions[b][1] ? 'relation cross-link' : 'relation'}
                style={{
                  left: (positions[a][0] + positions[b][0]) / 2 + '%',
                  top: (positions[a][1] + positions[b][1]) / 2 + '%',
                }}
              >
                {label}
              </span>
            ),
        )}
        {carreras.map((c, i) => (
          <button
            key={c.id}
            aria-label={c.title}
            disabled={!results.includes(c)}
            onClick={() => set(c.id)}
            aria-pressed={c === active}
            style={{ ...colorOf(c), left: positions[i][0] + '%', top: positions[i][1] + '%' }}
          >
            <i />
            {c.short}
          </button>
        ))}
      </div>
      <article className="atlas-info" style={colorOf(active)} key={active.id}>
        <div>
          <span className="eyebrow">
            {active.code} / {active.area}
          </span>
          <Discipline degree={active} />
        </div>
        <h3 aria-live="polite">{active.title}</h3>
        <p>
          {active.years} años · {active.sede} · {modes(active)}
        </p>
        <strong>{monthly(active.fee)}</strong>
        <ol>
          {active.plan.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
        <p className="fine">
          Temas compartidos:{' '}
          {links
            .filter(([a, b]) => [carreras[a], carreras[b]].includes(active))
            .map(
              ([a, b, t]) =>
                t.toLowerCase() + ' con ' + (carreras[a] === active ? carreras[b] : carreras[a]).short,
            )
            .join(' y ')}
          . Los vínculos son orientativos y no implican equivalencias.
        </p>
        <div className="row-actions">
          <button className="textlink" onClick={() => actions.open(active)}>
            Ver plan
          </button>
          <a className="textlink" href={admissionLink(active)}>
            Admisión ↗
          </a>
          <CompareButton degree={active} actions={actions} />
        </div>
      </article>
    </div>
  );
}
