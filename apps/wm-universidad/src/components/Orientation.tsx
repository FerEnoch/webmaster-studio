import { useState } from 'react';
import { areas, activities, carreras, recommend, type Preferences } from '../content/universidades';
import { DegreeLine, type DegreeActions } from './DegreeDetail';

const stages: { key: keyof Preferences; title: string; choices: (string | number)[] }[] = [
  { key: 'interests', title: 'Áreas de interés', choices: areas },
  {
    key: 'activities',
    title: 'Actividades para explorar',
    choices: [...new Set(Object.values(activities).flat())],
  },
  { key: 'modes', title: 'Modalidad de cursada', choices: ['presencial', 'online'] },
  { key: 'years', title: 'Duración de la carrera', choices: [3, 4, 5] },
];
const empty: Preferences = { interests: [], activities: [], modes: [], years: [] };
export default function Orientation({ actions, all }: { actions: DegreeActions; all: () => void }) {
  const [index, go] = useState(0),
    [prefs, answer] = useState(empty);
  const stage = stages[index];
  const { matches, excluded, relevant } = recommend(prefs);
  const reset = () => {
    answer(empty);
    go(0);
  };
  const values: (string | number)[] = stage ? prefs[stage.key] : [];
  const none = Object.values(prefs).every((p) => !p.length);

  return (
    <section className="orientation" id="orientacion">
      <div className="orientation-header">
        <div>
          <p className="eyebrow">Guía de preferencias · Opcional</p>
          <h2>Orientación académica</h2>
        </div>
        <p>
          Los intereses sirven para explorar alternativas. Esta guía no evalúa aptitudes y las respuestas
          solo se usan en esta página.
        </p>
      </div>
      <div className="track" aria-label="Etapas">
        {stages.map((s, i) => (
          <button key={s.key} aria-current={index === i ? 'step' : undefined} onClick={() => go(i)}>
            <b>0{i + 1}</b>
            <span>{['Áreas', 'Actividades', 'Cursada', 'Duración'][i]}</span>
            {prefs[s.key].length > 0 ? ' ✓' : ''}
          </button>
        ))}
      </div>
      {stage ? (
        <div className="question" key={stage.key}>
          <div>
            <h3 aria-live="polite">{stage.title}</h3>
            <p>Una o varias opciones. También se puede omitir esta etapa.</p>
            <figure className="orientation-figure">
              <figcaption>Opciones que coinciden con la selección</figcaption>
              <svg viewBox="0 0 300 38" aria-hidden="true" preserveAspectRatio="none">
                {carreras.map((c, i) => (
                  <rect
                    key={c.id}
                    x={i * 50}
                    width={44}
                    height={38}
                    fill={relevant.includes(c) ? c.color : '#cbd0d4'}
                  />
                ))}
              </svg>
              <strong aria-live="polite">
                {relevant.length} de {carreras.length}
              </strong>
            </figure>
          </div>
          <div className="options">
            {stage.choices.map((choice) => {
              const included = values.includes(choice);
              return (
                <button
                  key={choice}
                  aria-pressed={included}
                  onClick={() =>
                    answer({
                      ...prefs,
                      [stage.key]: included ? values.filter((v) => v !== choice) : [...values, choice],
                    })
                  }
                >
                  <span aria-hidden="true">{included ? '✓' : '+'}</span>{' '}
                  {typeof choice === 'number'
                    ? choice + ' años'
                    : choice.charAt(0).toUpperCase() + choice.slice(1)}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="recommendations">
          <h3 role="status">
            {matches.length
              ? none
                ? 'Alternativas del catálogo'
                : 'Carreras para explorar'
              : 'Sin opciones compatibles'}
          </h3>
          <p>
            {none
              ? 'Sin preferencias se muestran las tres primeras carreras del catálogo. '
              : 'La modalidad y la duración excluyen las opciones incompatibles. '}
            Cada área elegida suma dos puntos y cada actividad suma uno. A igual puntuación se mantiene
            el orden del catálogo.
          </p>
          <ul>
            {matches.map(({ degree, reasons, score }) => (
              <DegreeLine
                key={degree.id}
                degree={degree}
                actions={actions}
                notes={
                  (score ? 'Intereses relacionados: ' : 'Alternativa: ') +
                  (reasons.join(' · ') || degree.area)
                }
              />
            ))}
          </ul>
          {excluded.length > 0 && (
            <div className="conflicts">
              <h4>Fuera de la selección</h4>
              {excluded.map((m) => (
                <p key={m.degree.id}>
                  <b>{m.degree.title}:</b> {m.reasons.join('. ')}. {m.degree.years} años ·{' '}
                  {m.degree.modalidades.join(' y ')}.
                </p>
              ))}
            </div>
          )}
          <div className="actions">
            <a className="textlink" href="#buscador" onClick={all}>
              Ver todas las carreras ↑
            </a>
            {actions.selected.length > 0 && (
              <a className="textlink" href="#seleccion">
                Ver selección ({actions.selected.length}) ↑
              </a>
            )}
          </div>
        </div>
      )}
      <div className="actions">
        {index > 0 && (
          <button className="textlink" onClick={() => go(index - 1)}>
            ← Anterior
          </button>
        )}
        {stage ? (
          <button className="button" onClick={() => go(index + 1)}>
            {index === 3 ? 'Ver resultados' : values.length ? 'Continuar' : 'Omitir'} →
          </button>
        ) : (
          <button className="button" onClick={() => go(0)}>
            Editar respuestas
          </button>
        )}
        <button className="textlink" onClick={reset}>
          Reiniciar
        </button>
      </div>
    </section>
  );
}
