import { useEffect, useRef, useState } from "react";
import { brand, demoNotice, propiedades, slots } from "../content/inmobiliaria";
import { findProperty, selectedProperty, usd } from "../lib/catalog";
import Icon from "./Icon";
import { Facts, Notes, Photo } from "./Shared";

const steps = ["Propiedad", "Día y hora", "Perfil de ejemplo", "Confirmación"];
const days = [...new Set(slots.map(slot => slot.day))];
const profiles = ["visita@example.com", "recorrido@example.com"];
function makeCode(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 100000;
  return `${brand.slice(0, 3)}-${String(hash).padStart(5, "0")}`;
}

export default function VisitaBooking() {
  const [step, setStep] = useState(0);
  const [property, setProperty] = useState("");
  const [time, setTime] = useState("");
  const [profile, setProfile] = useState("");
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const p = findProperty(property);
  const slot = slots.find(item => item.id === time);

  useEffect(() => {
    const selected = selectedProperty(location.search);
    if (selected) setProperty(selected.id);
    else if (new URLSearchParams(location.search).has("prop")) {
      setError("La propiedad indicada no está disponible. Selecciona otra del catálogo.");
      history.replaceState(history.state, "", location.pathname + location.hash);
    }
  }, []);

  function go(next: number) {
    setError("");
    setStep(next);
    const title = heading.current!;
    title.focus({ preventScroll: true });
    if (title.getBoundingClientRect().top < 10 || title.getBoundingClientRect().top > 170) {
      title.scrollIntoView({ block: "start" });
    }
  }
  function choose(id: string) {
    setProperty(id);
    setTime("");
    setError("");
    history.replaceState(history.state, "", `${location.pathname}${id ? `?prop=${id}` : ""}#visita`);
  }
  function reset() {
    choose("");
    setProfile("");
    go(0);
  }
  function advance() {
    if (!p) return setError("Selecciona una propiedad para ver los horarios.");
    if (step >= 1 && !slot) return setError("Selecciona un día y un horario para continuar.");
    if (step === 2 && !profiles.includes(profile)) return setError("Selecciona un perfil de ejemplo para confirmar.");
    go(step + 1);
  }

  return <div className="booking">
    <div className="booking-title">
      <h2 ref={heading} tabIndex={-1}>Agendar una visita</h2>
      <p>{demoNotice}</p>
    </div>
    <ol className="steps">{steps.map((label, i) =>
      <li key={label} data-done={step >= i} aria-current={step === i ? "step" : undefined}>
        <span>0{i + 1}</span> {label}
      </li>)}</ol>
    {step === 3 && p && slot ? <div className="confirmation" role="status">
      <div className="pass">
        <Photo id={p.fotos[0]} sizes="460px" />
        <div className="invitation">
          <div className="pass-top"><b>{brand}</b><span className="overline">Pase de visita</span></div>
          <h3>{p.title}</h3><p>{p.zona} · {p.tipo} · {p.m2} m² · {p.ambientes} ambientes</p>
          <strong>{usd(p.precioUsd)}</strong>
          <div className="pass-time"><span>{slot.day}</span><span>{slot.time} h</span></div>
          <div className="stamp"><span>AGENDADA</span><b>{makeCode(`${p.id}|${slot.id}`)}</b></div>
          <p>Confirmado (demo)</p><small>{demoNotice} Este pase es ficticio y no tiene validez para una visita real.</small>
        </div>
      </div>
      <div className="booking-controls">
        <button className="btn" onClick={reset}>Agendar otra visita <Icon name="right" /></button>
        <button className="action" onClick={reset}>Descartar pase</button>
      </div>
    </div> : <div className="booking-layout" data-step={step + 1}>
      <div className="booking-form">
        {step === 0 && <fieldset>
          <legend>Selección de propiedad</legend>
          <select className="booking-select" aria-label="Propiedad para visitar" value={property} onChange={event => choose(event.target.value)}>
            <option value="">Elegir propiedad</option>
            {propiedades.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
          <div className="booking-list booking-properties">{propiedades.map(item => <label key={item.id}>
            <input type="radio" name="propiedad" value={item.id} checked={property === item.id} onChange={() => choose(item.id)} />
            <span><b>{item.zona}</b>{item.title}</span>
          </label>)}</div>
        </fieldset>}
        {step === 1 && <>
          <h3>Disponibilidad simulada</h3>
          {days.map(day => <fieldset className="day" key={day}><legend>{day}</legend>
            <div>{slots.filter(t => t.day === day).map(t => <button key={t.id} aria-pressed={t.id === time}
              onClick={() => { setTime(t.id); setError(""); }}>
              {t.time}<span>{t.places === 1 ? "Queda 1" : `Quedan ${t.places}`}</span>
            </button>)}</div>
          </fieldset>)}
        </>}
        {step === 2 && <fieldset>
          <legend>Perfil de visita</legend>
          <p>Estos perfiles son ficticios. El correo solo identifica el ejemplo y no recibirá mensajes.</p>
          <div className="booking-list profiles">{profiles.map((email, index) => <label key={email}>
            <input type="radio" name="perfil" checked={profile === email} onChange={() => { setProfile(email); setError(""); }} />
            <span><b>Visitante {index + 1}</b>{email}</span>
          </label>)}</div>
          <p>La confirmación genera un pase de muestra en esta pantalla. El horario seguirá disponible.</p>
        </fieldset>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="booking-controls">
          {step > 0 && <button className="action" onClick={() => go(step - 1)}><Icon name="left" />Volver</button>}
          <button className="btn" onClick={advance}>
            {["Ver horarios", "Continuar", "Confirmar visita"][step]} <Icon name="right" />
          </button>
        </div>
      </div>
      <aside className="recap" aria-label="Resumen de la visita">
        {p ? <>
          <div className="recap-home">
            <Photo id={p.fotos[0]} sizes="160px" decorative />
            <div><p className="overline">{p.zona} · {p.tipo}</p><h3>{p.title}</h3><strong>{usd(p.precioUsd)}</strong><Facts p={p} /></div>
          </div>
          {slot && <p className="recap-date"><Icon name="calendar" />{slot.day} · {slot.time} h</p>}
          {step === 0 ? <><h4>Aspectos a considerar</h4><Notes p={p} /></> :
            <details><summary>Revisar los {p.imperfecciones.length} aspectos a considerar</summary><Notes p={p} /></details>}
        </> : <div className="recap-empty">
          <Icon name="calendar" size={36} />
          <h3>Antes de la visita</h3>
          <p>Al seleccionar una propiedad podrás revisar el precio y las observaciones sobre su estado.</p>
          <p>La agenda es ilustrativa. El recorrido se completa con un perfil de ejemplo.</p>
        </div>}
      </aside>
    </div>}
  </div>;
}
