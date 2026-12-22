import { useEffect, useRef, useState } from 'react';
import { appUrl } from '@lib/urls';
import {
  availableSlots,
  carreras,
  degreeById,
  modes,
  monthly,
  readAdmission,
  transition,
  visitDuration,
  type Appointment,
  type Carrera,
  type Turno,
} from '../content/universidades';
import { detailLink } from '../lib/links';
import { DegreeSelect } from './Fees';
import { colorOf } from './DegreeDetail';
import Identity, { Discipline } from './Identity';

const initial: Appointment = { id: carreras[0].id, mode: '', type: 'visita', slot: '' };
const steps = ['Carrera', 'Modalidad', 'Encuentro', 'Confirmación'];
function Pass({
  degree,
  state,
  slot,
  reset,
}: {
  degree: Carrera;
  state: Appointment;
  slot: Turno;
  reset: () => void;
}) {
  const code =
    'UA-' + degree.code + '-' + slot.id.toUpperCase() + '-' + (state.mode === 'online' ? 'O' : 'P');
  return (
    <>
      <div className="pass" style={colorOf(degree)}>
        <div className="pass-main">
          <div className="pass-label">
            <Identity />
            <span className="mono">ALTA PASS / DEMO</span>
          </div>
          <h3>Pase de admisión</h3>
          <p className="pass-degree">{degree.title}</p>
          <dl>
            <div>
              <dt>Cursada</dt>
              <dd>{state.mode === 'online' ? 'Online' : 'Presencial'}</dd>
            </div>
            <div>
              <dt>Sede de referencia</dt>
              <dd>{degree.sede}</dd>
            </div>
            <div>
              <dt>Encuentro</dt>
              <dd>{slot.label}</dd>
            </div>
            <div>
              <dt>Turno simulado</dt>
              <dd>
                {slot.day} · {slot.time}
              </dd>
            </div>
          </dl>
        </div>
        <div className="pass-stub">
          <span className="mono">Código local</span>
          <Discipline degree={degree} />
          <strong className="mono">{code}</strong>
        </div>
      </div>
      <p role="status">
        <b>Simulación completa.</b> Este pase no reserva una vacante ni permite el acceso al campus.
      </p>
      <div className="actions">
        <button className="button" onClick={reset}>
          Generar otro pase
        </button>
        <a className="textlink" href={detailLink(degree)}>
          Ver carrera ↗
        </a>
        <a className="textlink" href={appUrl('/campus')}>
          Consultar campus ↗
        </a>
      </div>
    </>
  );
}

export default function AdmisionFlow() {
  const [step, go] = useState(0);
  const [state, set] = useState(initial);
  const [profile, accept] = useState(false);
  const [invalid, warn] = useState(false);
  const degree = degreeById(state.id)!;
  const slots = availableSlots(degree, state.type);
  const slot = slots.find((s) => s.id === state.slot);
  const panel = useRef<HTMLDivElement>(null);
  const fromStep = useRef(0);
  useEffect(() => {
    const q = readAdmission(location.search);
    set({ ...initial, id: q.id, mode: q.mode, type: q.mode === 'online' ? 'video' : 'visita' });
    warn(q.invalid);
    const sync = (e: Event) => {
      const c = degreeById((e as CustomEvent<string>).detail);
      if (c) {
        fromStep.current = 0;
        set({ ...initial, id: c.id });
        accept(false);
        go(0);
        warn(false);
      }
    };
    document.addEventListener('alta:degree', sync);
    return () => document.removeEventListener('alta:degree', sync);
  }, []);
  useEffect(() => {
    if (step === fromStep.current) return;
    fromStep.current = step;
    const top = panel.current?.closest('section')?.getBoundingClientRect().top;
    if (top !== undefined && top < -60) panel.current?.scrollIntoView({ block: 'start' });
    panel.current?.focus({ preventScroll: true });
  }, [step]);
  function change(c: Carrera) {
    set(transition(state, { id: c.id }));
    accept(false);
    warn(false);
    document.dispatchEvent(new CustomEvent('alta:degree', { detail: c.id }));
  }
  function reset() {
    set(initial);
    go(0);
    accept(false);
    warn(false);
    document.dispatchEvent(new CustomEvent('alta:degree', { detail: initial.id }));
    history.replaceState(history.state, '', location.pathname + '#admision');
  }
  return (
    <div className="admission">
      <ol className="steps">
        {steps.map((label, i) => (
          <li
            key={label}
            aria-current={step === i ? 'step' : undefined}
            className={step > i ? 'past' : ''}
          >
            <span>0{i + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <p className="notice">
        <b>Demo: no se envían datos.</b> Los turnos son ficticios y no se bloquean cupos.
      </p>
      <div
        className="step-panel"
        tabIndex={-1}
        ref={panel}
        aria-label={'Paso ' + (step + 1) + ' de 4: ' + steps[step]}
        role="group"
      >
        {step === 0 && (
          <div className="step-content">
            <div>
              <h3>Carrera de interés</h3>
              {invalid && (
                <p role="status">
                  La selección del enlace no es válida. Puedes elegir una carrera del catálogo.
                </p>
              )}
              <DegreeSelect degree={degree} change={change} />
              <p>
                {degree.years} años · {degree.sede} · {modes(degree)}
              </p>
              <strong>{monthly(degree.fee)}</strong>
              <div className="actions">
                <button className="button" onClick={() => go(1)}>
                  Modalidad <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
            <aside>
              <p className="eyebrow">Requisitos específicos</p>
              <ul>
                {degree.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <p className="fine">No se solicitan documentos en la demostración.</p>
              <a className="textlink" href={detailLink(degree)}>
                Ver plan de estudios ↗
              </a>
            </aside>
          </div>
        )}
        {step === 1 && (
          <div>
            <h3>Modalidad de cursada</h3>
            <p>
              {degree.title} ·{' '}
              {degree.modalidades.length === 1 ? 'Única opción de cursada' : 'Dos opciones de cursada'}
            </p>
            <div className="mode-options">
              {degree.modalidades.map((mode) => (
                <button
                  key={mode}
                  aria-pressed={mode === state.mode}
                  onClick={() => {
                    set(
                      transition(state, {
                        mode,
                        type: mode === 'online' ? 'video' : 'visita',
                        slot: '',
                      }),
                    );
                    accept(false);
                    go(2);
                  }}
                >
                  <b>Elegir {mode} →</b>
                  <span>
                    {mode === 'presencial'
                      ? 'Clases en ' +
                        degree.sede +
                        '. La actividad de orientación es una visita guiada.'
                      : 'Clases online con una videollamada de orientación. El campus de referencia no implica asistencia presencial.'}
                  </span>
                </button>
              ))}
            </div>
            <button className="textlink" onClick={() => go(0)}>
              ← Cambiar carrera
            </button>
          </div>
        )}
        {step === 2 && (
          <div>
            <h3>
              {state.type === 'visita'
                ? 'Visita guiada · ' + degree.sede
                : 'Videollamada de orientación'}
            </h3>
            <p>
              {degree.title} · Cursada {state.mode} · Encuentro de{' '}
              {state.type === 'visita' ? visitDuration : 45} min
            </p>
            <div className="slot-options">
              {slots.map((t) => (
                <button
                  key={t.id}
                  aria-pressed={t === slot}
                  onClick={() => set(transition(state, { slot: t.id }))}
                >
                  <b>
                    {t.day} · {t.time}
                  </b>
                  <span>{t.places} lugares simulados</span>
                  {t.id === 'vo-3' && <small>Incluye recorrido virtual</small>}
                </button>
              ))}
            </div>
            <label className="check">
              <input type="checkbox" checked={profile} onChange={(e) => accept(e.target.checked)} />
              Continuar como visitante de demostración
            </label>
            <div className="actions">
              <button className="textlink" onClick={() => go(1)}>
                ← Cambiar modalidad
              </button>
              <button className="button" disabled={!slot || !profile} onClick={() => go(3)}>
                Confirmación <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        )}
        {step === 3 && slot && <Pass degree={degree} state={state} slot={slot} reset={reset} />}
      </div>
    </div>
  );
}
