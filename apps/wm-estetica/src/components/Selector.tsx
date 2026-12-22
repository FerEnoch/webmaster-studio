import { useRef, useState } from "react";
import { matches, periods, category, bookingPath, type Preferences } from "../lib/agenda";
import { tratamientos, money, taxes } from "../content/estetica";
import { appUrl } from "../lib/urls";
import Arrow from "./Arrow";
import "../styles/selector.css";

const types = [...new Set(tratamientos.map(t => t.category)), "Yoga"];
const fields = [
  { key: "type", label: "Actividad", empty: "Todas las actividades", values: types },
  { key: "minutes", label: "Tiempo disponible", empty: "Cualquier duración", values: [30,45,60,75,90] },
  { key: "budget", label: "Presupuesto", empty: "Sin límite de precio", values: [22_000,26_000,40_000,60_000,75_000,90_000,240_000] },
  { key: "when", label: "Horario", empty: "Cualquier horario", values: periods },
] as const;

export default function Selector() {
  const [filters, setFilters] = useState<Preferences>({});
  const [show, setShow] = useState(false);
  const first = useRef<HTMLSelectElement>(null);
  const output = useRef<HTMLHeadingElement>(null);
  const results = matches(filters);
  const adjustable = fields.filter(f => filters[f.key] && matches({ ...filters, [f.key]: undefined }).length);
  return <section className="finder section wrap" id="selector">
    <div className="finder-heading">
      <div><p className="eyebrow">Selección por preferencias</p><h2>Buscar una actividad</h2></div>
      <p className="note">Todos los filtros son opcionales. Se muestran hasta tres opciones con un horario de ejemplo para cada una.</p>
    </div>
    <form onSubmit={e => {
      e.preventDefault();
      setShow(true);
      requestAnimationFrame(() => output.current?.focus());
    }}>
      <div className="filters">
        {fields.map(({key,label,empty,values}, i) => <label key={key}>
          <span className="label">0{i+1} / {label}</span>
          <select ref={i === 0 ? first : undefined} value={filters[key] ?? ""} onChange={e => {
            const value = e.currentTarget.value;
            setFilters({ ...filters, [key]: value ? (key === "minutes" || key === "budget" ? +value : value) : undefined });
            setShow(false);
          }}>
            <option value="">{empty}</option>
            {values.map(v => <option key={v} value={v}>{typeof v === "string" ? v : `Hasta ${key === "minutes" ? `${v} min` : money(v)}`}</option>)}
          </select>
        </label>)}
      </div>
      <div className="actions">
        <button type="submit" className="button">Buscar opciones <Arrow down /></button>
        <button type="button" className="text-link" onClick={() => { setFilters({}); setShow(false); first.current?.focus(); }}>Reiniciar</button>
        <p className="fine">La selección se borra al salir. {taxes}</p>
      </div>
    </form>
    {show && <div className="matches">
      <h3 ref={output} tabIndex={-1}>{results.length ? "Opciones que coinciden con tu selección" : "Sin coincidencias exactas"}</h3>
      {!results.length && <p className="note">{adjustable.length
        ? `Para encontrar opciones, puedes quitar el filtro «${adjustable[0].label}».`
        : "Prueba con un presupuesto o una duración mayor y sin limitar el horario."}</p>}
      {results.map(({service,slot}) => <div className="match" key={service.id}>
        <div><p className="label">{category(service)}</p><strong>{service.title}</strong></div>
        <span>{service.minutes} min · <b className="price">{money(service.price)}</b></span>
        <span>{slot.day} · {slot.time} h</span>
        <a className="text-link" aria-label={`Reservar ${service.title}`} href={appUrl(bookingPath(service,slot.id))}>Reservar <Arrow /></a>
      </div>)}
    </div>}
  </section>;
}
