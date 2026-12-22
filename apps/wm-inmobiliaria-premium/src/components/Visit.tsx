import { useState } from "react";
import { area, formatPrice, presentation, type Property } from "../lib/properties";
import { imagePath } from "../lib/paths";
import { number, usd, type Scenario } from "../lib/scenarios";
import Icon from "./Icon";

function Figures({ property, state, label }: { property: Property; state: Scenario; label: string }) {
  return <div className="figures">
    <dt>{label}</dt>
    <dd>{state.estimate !== null ? `${usd(state.estimate)} para ${area(state.size)}` : "Tasación pendiente"}</dd>
    {state.monthly !== null && <dd>{property.op === "Venta"
      ? `Cuota: ${usd(state.monthly)} por mes · Entrada del ${number(state.deposit)} %, tasa anual del ${number(state.rate)} %, ${state.years} años.`
      : `Alquiler del ejercicio: ${property.currency} ${number(state.monthly)} por mes sobre una base de ${usd(state.basis)}.`}</dd>}
  </div>;
}

type Props = { property: Property; current: Scenario; saved: Scenario | null };
export default function Visit({ property: p, current, saved }: Props) {
  const [day,setDay] = useState("Sábado");
  const [time,setTime] = useState("11:00");
  const [confirmed,setConfirmed] = useState(false);
  const [interests,setInterests] = useState<string[]>([]);
  const [assessment,setAssessment] = useState("");
  const { image, alt } = presentation(p);
  return <section className="visit" id="visita" aria-labelledby="visita-titulo">
    <form className="appointment" aria-label="Simulador de visita" autoComplete="off" data-simulator-visita
      onSubmit={e => { e.preventDefault(); setConfirmed(true); }}>
      <p className="eyebrow">{p.title} · {p.barrio}</p>
      <h2 id="visita-titulo">Simular una visita</h2>
      <p>Los días y horarios son ficticios. La simulación no genera una cita ni solicita datos de contacto.</p>
      <div className="slots">
        <label>Día
          <select data-visita-dia value={day} onChange={e => { setConfirmed(false); setDay(e.target.value); }}>
            {["Sábado","Domingo","Lunes","Martes"].map(d => <option key={d}>{d}</option>)}
          </select>
        </label>
        <label>Turno
          <select data-visita-turno value={time} onChange={e => { setConfirmed(false); setTime(e.target.value); }}>
            {["10:00","11:00","15:30","17:00"].map(t => <option key={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <button className="button" type="submit" data-visita-confirmar disabled={confirmed}>
        {confirmed ? "Simulación confirmada" : "Simular reserva"} <Icon name={confirmed ? "check" : "calendar"} />
      </button>
      <div role="status">{confirmed && <div data-visita-resultado>
        <strong>Listo: {day} a las {time}</strong>
        <p>Visita de demostración a {p.title}. No agendamos nada real ni pedimos tus datos.</p>
      </div>}</div>
      <fieldset id="evaluacion">
        <legend>Evaluación personal</legend>
        <p>Selección opcional y temporal. ¿Qué aspectos interesa revisar en la visita?</p>
        <div className="interests">
          {p.features.map(item => <label key={item}><input type="checkbox" checked={interests.includes(item)}
            onChange={e => setInterests(e.target.checked ? [...interests,item] : interests.filter(value => value !== item))} />{item}</label>)}
        </div>
        <label>Interés en la propiedad
          <select value={assessment} onChange={e => setAssessment(e.target.value)}>
            <option value="">Sin evaluar</option>
            <option>Prioridad alta</option><option>En consideración</option><option>Descartada</option>
          </select>
        </label>
        <button type="button" className="text-link" onClick={() => { setInterests([]); setAssessment(""); }}>Borrar evaluación</button>
      </fieldset>
    </form>
    <article data-visit-summary className="summary dark" aria-labelledby="visit-summary-title">
      <img src={imagePath(image)} alt={alt} loading="lazy" width="960" height="640" />
      <div>
        <p className="eyebrow">Estudio Real State · Demostración</p>
        <h3 id="visit-summary-title">Resumen de visita</h3>
        <p>{p.title} · {p.barrio}, {p.ciudad}</p>
        <dl>
          <div><dt>{p.op} · {p.type}</dt><dd>{formatPrice(p)} · {area(p.m2)}{p.type === "Terreno" ? " de lote" : " construidos"}{p.type !== "Terreno" && p.m2Lote ? ` · Terreno de ${area(p.m2Lote)}` : ""}</dd></div>
          <div><dt>{confirmed ? "Visita simulada" : "Horario elegido · pendiente"}</dt><dd>{day} · {time}</dd></div>
          <div><dt>Evaluación personal</dt><dd>{assessment || "Sin evaluar"}</dd>{interests.length > 0 && <dd>Para revisar: {interests.join(" · ")}</dd>}</div>
          {saved && <Figures property={p} state={saved} label="Escenario A" />}
          <Figures property={p} state={current} label={saved ? "Escenario B" : "Simulación económica"} />
        </dl>
        <p className="caveat">Propiedad ficticia y fotografía ilustrativa. Valores orientativos, sin validez comercial. Este resumen no constituye una reserva.</p>
        <button className="text-link" type="button" onClick={() => window.print()}>Imprimir resumen <Icon name="upRight" /></button>
      </div>
    </article>
  </section>;
}
