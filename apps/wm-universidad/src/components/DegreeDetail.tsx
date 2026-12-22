import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { monthly, modes, timeline, validateTimeline, type Carrera } from '../content/universidades';
import { admissionLink } from '../lib/links';
import { Discipline } from './Identity';
export const colorOf = (c: Carrera) => ({ '--discipline': c.color }) as CSSProperties;
export type DegreeActions = {
  selected: string[];
  toggle: (c: Carrera) => void;
  open: (c: Carrera) => void;
};
export function CompareButton({ degree, actions }: { degree: Carrera; actions: DegreeActions }) {
  const active = actions.selected.includes(degree.id);
  const full = !active && actions.selected.length === 3;
  return (
    <button
      className="compare"
      aria-pressed={active}
      disabled={full}
      title={full ? 'Quita una carrera antes de agregar otra.' : undefined}
      onClick={() => actions.toggle(degree)}
    >
      <span aria-hidden="true">{active ? '−' : '+'}</span>
      {active ? 'Quitar' : 'Comparar'}
    </button>
  );
}
export function DegreeLine({
  degree: c,
  actions,
  notes,
}: {
  degree: Carrera;
  actions: DegreeActions;
  notes?: string;
}) {
  return (
    <li className="degree-line" style={colorOf(c)}>
      <div className="degree-head">
        <p className="eyebrow">
          <i />
          {c.code} / {c.area}
        </p>
        <h3>
          <button onClick={() => actions.open(c)}>{c.title}</button>
        </h3>
        {notes && <p className="matches">{notes}</p>}
      </div>
      <div className="facts">
        <b>
          {c.years} años · {c.sede}
        </b>
        <span>{modes(c)}</span>
      </div>
      <strong className="price">{monthly(c.fee)}</strong>
      <div className="row-actions">
        <button className="textlink" onClick={() => actions.open(c)}>
          Ver plan
        </button>
        <a className="textlink" href={admissionLink(c)}>
          Admisión ↗
        </a>
        <CompareButton degree={c} actions={actions} />
      </div>
    </li>
  );
}

function AcademicPath({ degree: c }: { degree: Carrera }) {
  const subjects = timeline(c);
  const [narrow, resize] = useState(false);
  useEffect(() => {
    const small = matchMedia('(max-width:760px)');
    const sync = () => resize(small.matches);
    sync();
    small.addEventListener('change', sync);
    return () => small.removeEventListener('change', sync);
  }, []);
  const [selected, choose] = useState(subjects[0].id);
  const [done, complete] = useState<string[]>([]);
  if (!validateTimeline(c, subjects))
    return (
      <p role="alert">
        El itinerario ilustrativo no está disponible. Los ejes se pueden consultar arriba.
      </p>
    );
  const current = subjects.find((s) => s.id === selected)!;
  const next = subjects.filter((s) => s.needs.includes(selected));
  const name = (id: string) => subjects.find((s) => s.id === id)!.title;
  const ready = current.needs.every((id) => done.includes(id));
  const finished = done.includes(selected);
  function toggle() {
    if (!finished) {
      if (ready) complete([...done, selected]);
      return;
    }
    // Rebuild in chronological order so removing a prerequisite clears its descendants.
    const keep: string[] = [];
    for (const subject of subjects)
      if (
        subject.id !== selected &&
        done.includes(subject.id) &&
        subject.needs.every((id) => keep.includes(id))
      )
        keep.push(subject.id);
    complete(keep);
  }
  const info = (
    <div className="subject-info">
      <div aria-live="polite">
        <p className="eyebrow">Año {current.year} · Materia de ejemplo</p>
        <h4>{current.title}</h4>
        <p>{current.description}</p>
        <p>
          <b>Previas:</b>{' '}
          {current.needs
            .map((id) => name(id) + (done.includes(id) ? ' (completa)' : ' (pendiente)'))
            .join(' y ') || 'Sin requisitos'}
          .
        </p>
        <p>
          <b>Posteriores:</b> {next.map((s) => s.title).join(' y ') || 'Fin de esta trayectoria'}.
        </p>
      </div>
      <div>
        <button className="button" disabled={!ready} onClick={toggle}>
          {finished ? 'Desmarcar materia' : 'Marcar como completa'}
        </button>
        <p className="fine">
          {ready
            ? 'Simulación local. Al desmarcar se retiran también las materias dependientes.'
            : 'Primero hay que completar las materias previas.'}
        </p>
        <button
          className="textlink"
          onClick={() => {
            complete([]);
            choose(subjects[0].id);
          }}
        >
          Reiniciar progreso
        </button>
      </div>
    </div>
  );
  return (
    <section className="pathway">
      <div className="section-title">
        <h3>Plan de estudios ilustrativo</h3>
        <span className="mono">01 — 0{c.years}</span>
      </div>
      <p>
        Ejemplo de demostración por año. Las materias y sus correlatividades son orientativas y no
        constituyen un plan oficial.
      </p>
      <div className="path-grid" style={{ '--years': c.years } as CSSProperties}>
        <svg aria-hidden="true" viewBox={'0 0 ' + c.years * 100 + ' 200'} preserveAspectRatio="none">
          {subjects.map((subject, i) =>
            subject.needs.map((id) => {
              const j = subjects.findIndex((s) => s.id === id);
              const x = (subject.year - 1) * 100,
                y = 50 + (i % 2) * 100,
                prev = 50 + (j % 2) * 100;
              return (
                <path
                  key={subject.id + id}
                  d={
                    'M' +
                    (x - 50) +
                    ' ' +
                    prev +
                    'C' +
                    x +
                    ' ' +
                    prev +
                    ' ' +
                    x +
                    ' ' +
                    y +
                    ' ' +
                    (x + 50) +
                    ' ' +
                    y
                  }
                  className={id === selected || subject.id === selected ? 'lit' : ''}
                />
              );
            }),
          )}
        </svg>
        {Array.from({ length: c.years }, (_, i) => (
          <section key={i}>
            <h4>Año {i + 1}</h4>
            {subjects
              .filter((s) => s.year === i + 1)
              .map((s) => (
                <Fragment key={s.id}>
                  <button
                    onClick={() => choose(s.id)}
                    aria-pressed={s.id === selected}
                    className={next.includes(s) ? 'successor' : ''}
                  >
                    {done.includes(s.id) && '✓ '}
                    {s.title}
                  </button>
                  {narrow && s.id === selected && info}
                </Fragment>
              ))}
          </section>
        ))}
      </div>
      {!narrow && info}
      <details>
        <summary>Versión textual por año</summary>
        {subjects.map((s) => (
          <p key={s.id}>
            <b>
              Año {s.year} · {s.title}.
            </b>{' '}
            {s.description} Previas: {s.needs.map(name).join(' y ') || 'ninguna'}.
          </p>
        ))}
      </details>
    </section>
  );
}

export default function DegreeDetail({
  degree: c,
  actions,
  close,
}: {
  degree: Carrera;
  actions: DegreeActions;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!,
      previous = document.activeElement;
    dialog.showModal();
    const remove = () => dialog.close();
    document.addEventListener('astro:before-swap', remove);
    return () => {
      document.removeEventListener('astro:before-swap', remove);
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      className="detail"
      ref={ref}
      aria-labelledby="degree-title"
      onCancel={close}
      style={colorOf(c)}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="detail-inner">
        <div className="detail-bar">
          <span className="eyebrow">
            <i />
            {c.code} / {c.area}
          </span>
          <button onClick={close} className="close">
            Cerrar ×
          </button>
        </div>
        <header>
          <div>
            <h2 id="degree-title">{c.title}</h2>
            <p className="lead">{c.body}</p>
          </div>
          <Discipline degree={c} />
        </header>
        <div className="degree-data">
          <strong>{c.years} años</strong>
          <span>{modes(c)}</span>
          <span>
            {c.sede}
            {c.modalidades[0] === 'online' ? ' (referencia)' : ''}
          </span>
          <strong>{monthly(c.fee)}</strong>
        </div>
        <div className="actions">
          <a className="button" href={admissionLink(c)}>
            Admisión ↗
          </a>
          <CompareButton degree={c} actions={actions} />
          <a className="textlink" href={admissionLink(c, undefined, 'becas')}>
            Simular una beca ↗
          </a>
        </div>
        {actions.selected.length === 3 && (
          <p role="status">Para agregar otra carrera hay que quitar una de las tres seleccionadas.</p>
        )}
        <div className="axes">
          <div>
            <h3>Ejes de estudio</h3>
            <ol>
              {c.plan.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          </div>
          <div>
            <h3>Requisitos de ingreso</h3>
            <ul>
              {c.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <h3>Campo profesional orientativo</h3>
            <p>{c.salida}.</p>
          </div>
        </div>
        <AcademicPath degree={c} />
      </div>
    </dialog>
  );
}
