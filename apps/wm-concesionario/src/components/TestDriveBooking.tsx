import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { img } from "@lib/media";
import { makeCode, timeRange } from "@lib/pass";
import {
  brand,
  byId,
  concesionario,
  condition,
  fromQuery,
  km,
  nameOf,
  stock,
} from "../content/concesionario";
import Icon from "./Icon";

const { slots, steps } = concesionario.conversion;
const days = [...new Set(slots.map((s) => s.day))];
const profile = "Alex · Perfil de demostración";
export default function TestDriveBooking({ unit }: { unit?: string }) {
  const [id, choose] = useState(unit ?? stock[0].id);
  const [step, advance] = useState(0),
    [day, selectDay] = useState(days[0]),
    [slotId, select] = useState("");
  const [error, warn] = useState("");
  const focus = useRef<HTMLDivElement>(null),
    changed = useRef(false);
  const a = byId(unit ?? id);
  const slot = slots.find((s) => s.id === slotId && s.day === day && s.places > 0);
  useEffect(() => {
    if (unit || !new URLSearchParams(location.search).has("auto")) return;
    const selected = fromQuery(location.search);
    choose(selected?.id ?? "");
    if (!selected) warn("La unidad del enlace no existe. Selecciona una del catálogo.");
  }, [unit]);
  useEffect(() => {
    if (!changed.current || !focus.current) return;
    focus.current.focus({ preventScroll: true });
    focus.current.scrollIntoView({ block: "start", behavior: "instant" });
    if (step !== 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "power3.out", clearProps: "all" } })
        .from(".pass", { rotationX: -9, y: 26, duration: 0.45 })
        .from(".pass-photo", { scale: 1.1, x: 25, duration: 0.5 }, 0)
        .from(".pass-stub", { x: 34, opacity: 0.2, duration: 0.35 }, 0.18);
    }, focus);
    return () => ctx.revert();
  }, [step]);
  function go(next: number) {
    if (next > 0 && !a) {
      warn("Selecciona una unidad disponible.");
      return;
    }
    if (next === 2 && !slot) {
      warn("Selecciona un horario para generar el pase.");
      return;
    }
    changed.current = true;
    warn("");
    advance(next);
  }
  return (
    <div className="book-flow" ref={focus} tabIndex={-1}>
      <ol className="progress">
        {steps.map((title, i) => (
          <li key={title} aria-current={step === i ? "step" : undefined}>
            0{i + 1} / {title}
          </li>
        ))}
      </ol>
      {step === 2 && a && slot ? (
        <div role="status">
          <div className="pass wm-ticket dark">
            <div className="pass-photo">
              <img src={img(a.foto, true)} alt={a.fotoAlt} />
            </div>
            <div className="pass-body">
              <p className="eyebrow">AUTOPISTA</p>
              <h3 className="display">Test Drive Pass</h3>
              <p className="pass-unit">
                {nameOf(a)} · {a.anio}
              </p>
              <p>
                {a.version} · {condition(a)}
              </p>
              <dl>
                <div>
                  <dt>Día de ejemplo</dt>
                  <dd>{slot.day}</dd>
                </div>
                <div>
                  <dt>Horario · 45 min</dt>
                  <dd>{timeRange(slot.time)}</dd>
                </div>
                <div>
                  <dt>Zona</dt>
                  <dd>{a.sucursal}</dd>
                </div>
                <div>
                  <dt>Perfil de prueba</dt>
                  <dd>Alex</dd>
                </div>
              </dl>
            </div>
            <div className="pass-stub">
              <strong>Simulación</strong>
              <div>
                <span className="micro">Código del pase</span>
                <b>{makeCode(brand, `${a.id}|${slot.id}|demo`)}</b>
              </div>
              <p>Sin validez para una visita real.</p>
            </div>
          </div>
          <div className="row">
            <button className="text-link" onClick={() => go(1)}>
              Modificar turno
            </button>
            <button
              className="text-link"
              onClick={() => {
                select("");
                selectDay(days[0]);
                go(0);
              }}
            >
              Descartar pase
            </button>
          </div>
        </div>
      ) : (
        <div className="book-steps">
          <div className="book-input">
            {step === 0 ? (
              <>
                <h3>Vehículo y perfil</h3>
                {unit && a ? (
                  <p>
                    {nameOf(a)} {a.version} · {a.anio}
                  </p>
                ) : (
                  <label className="field">
                    Unidad
                    <select
                      value={id}
                      onChange={(e) => {
                        choose(e.target.value);
                        select("");
                        warn("");
                      }}
                    >
                      <option value="" disabled>
                        Elegir una unidad
                      </option>
                      {stock.map((v) => (
                        <option value={v.id} key={v.id}>
                          {nameOf(v)} {v.version} · {v.anio}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="demo-profile">
                  <Icon name="check" />
                  <span>
                    <strong>{profile}</strong>
                    <br />
                    La prueba no requiere datos personales.
                  </span>
                </div>
              </>
            ) : (
              <>
                <h3>Turnos de ejemplo</h3>
                <fieldset>
                  <legend>Día</legend>
                  <div className="choices">
                    {days.map((d) => (
                      <button
                        key={d}
                        aria-pressed={day === d}
                        onClick={() => {
                          selectDay(d);
                          select("");
                          warn("");
                        }}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>Horario de inicio</legend>
                  <div className="choices">
                    {slots
                      .filter((s) => s.day === day)
                      .map((s) => (
                        <button
                          key={s.id}
                          disabled={!s.places}
                          aria-pressed={slotId === s.id}
                          onClick={() => {
                            select(s.id);
                            warn("");
                          }}
                        >
                          {s.time}
                        </button>
                      ))}
                  </div>
                </fieldset>
                <p className="fine">
                  Días independientes de una agenda simulada. Cada prueba dura 45 minutos.
                </p>
              </>
            )}
            {error && (
              <p role="alert" className="notice">
                {error}
              </p>
            )}
            <div className="row">
              {step === 1 && (
                <button className="btn" onClick={() => go(0)}>
                  Volver
                </button>
              )}
              <button className="btn primary" onClick={() => go(step + 1)}>
                {step === 0 ? "Continuar" : "Confirmar simulación"} <Icon name="arrow" />
              </button>
            </div>
          </div>
          {a && (
            <aside className="booking-summary dark">
              <img src={img(a.foto, true)} alt={a.fotoAlt} loading="lazy" />
              <div>
                <h3>{nameOf(a)}</h3>
                <p>
                  {a.version} · {a.anio} · {a.estado === "Nuevo" ? condition(a) : km(a.km)}
                </p>
                <p>{a.sucursal} · 45 min</p>
                {step === 1 && (
                  <b aria-live="polite">
                    {day} {slot ? `· ${timeRange(slot.time)}` : "· Horario pendiente"}
                  </b>
                )}
                <small>Imagen de referencia del modelo</small>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
