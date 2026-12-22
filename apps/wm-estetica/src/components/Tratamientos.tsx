import { useEffect, useRef, useState } from "react";
import { money, tratamientos, type Treatment } from "../content/estetica";
import { available, bookingPath } from "../lib/agenda";
import { photo } from "../lib/media";
import { appUrl } from "../lib/urls";
import Arrow from "./Arrow";

const shapes = {
  Facial: "M26 8C10 8 11 25 16 35Q25 49 33 35C35 30 36 24 34 17Q32 8 26 8ZM17 22Q19 20 22 22M28 22Q30 20 33 22M25 21L23 28H26M22 32Q25 34 28 32",
  Masajes: "M5 19Q14 8 24 19T43 19M5 25Q14 14 24 25T43 25M5 31Q14 20 24 31T43 31",
  Cejas: "M6 22Q18 6 42 20Q23 13 6 22ZM9 29Q24 16 39 29Q24 42 9 29ZM19 25A5 5 0 1 0 29 25",
  Manos: "M18 40Q5 23 11 23L16 28V13Q18 9 20 13V23V8Q22 4 24 8V23V10Q26 6 28 10V23V15Q30 11 32 15V28Q32 34 28 40ZM17 28Q24 29 24 34",
  Depilación: "M24 4Q25 23 43 24Q25 25 24 44Q23 25 5 24Q23 23 24 4ZM8 8L16 16M32 32L40 40M8 40L16 32M32 16L40 8",
};
const categories = [...new Set(tratamientos.map(t => t.category))];

export default function Tratamientos() {
  const [item, setItem] = useState(tratamientos[0]);
  const detail = useRef<HTMLElement>(null);
  const items = tratamientos.filter(t => t.category === item.category);
  const slots = available(item.id);
  function display(t: Treatment) {
    setItem(t);
    document.querySelectorAll<HTMLAnchorElement>("a[data-book]").forEach(link => {
      link.href = appUrl(bookingPath(t));
    });
  }
  useEffect(() => {
    const saved = tratamientos.find(t => t.id === history.state?.lumenTreatment);
    if (saved) display(saved);
  }, []);
  function choose(t: Treatment, jump = false) {
    // Restore the detail on Back without adding an entry per selection.
    history.replaceState({ ...history.state, lumenTreatment: t.id }, "");
    display(t);
    if (jump && matchMedia("(max-width: 840px)").matches) {
      detail.current?.focus({ preventScroll: true });
      detail.current?.scrollIntoView({ block: "start" });
    }
  }
  return <div className="explorer">
    <div className="zones" role="group" aria-label="Zonas de cuidado">
      {categories.map(cat => <button key={cat} aria-pressed={cat === item.category}
        onClick={() => choose(tratamientos.find(t => t.category === cat)!)}>
        <svg aria-hidden="true" width="42" height="42" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
          <path d={shapes[cat]} />
        </svg>{cat}
      </button>)}
    </div>
    <div className="index-list" id="precios">
      <p className="label">Duración y precios</p>
      {tratamientos.map((t, i) => <h2 key={t.id}>
        <button aria-pressed={t.id === item.id} aria-controls="detalle" onClick={() => choose(t, true)}>
          <span className="index-number">0{i+1}</span>
          <span>{t.title}<small>{t.category} · {t.minutes} min{t.id === "laser" && " por sesión"}</small></span>
          <span className="price">{money(t.price)}</span>
          <Arrow />
        </button>
      </h2>)}
      <p className="fine">La tarifa de láser corresponde al pack completo. El precio de manicura es para esmaltado semipermanente.</p>
    </div>
    <article id="detalle" ref={detail} tabIndex={-1} aria-label="Detalle del tratamiento" aria-live="polite">
      <div className="treatment-photo">
        <img key={item.id} {...photo(item.image)} />
        <span className="label">{item.category}</span>
      </div>
      {items.length > 1 && <div className="facial-options" role="group" aria-label="Tratamientos faciales">
        {items.map(t => <button key={t.id} onClick={() => choose(t)} aria-pressed={item.id === t.id}>{t.title}</button>)}
      </div>}
      <div className="treatment-copy" key={item.id}>
        <p className="display">{item.title}</p>
        <p className="price">{item.minutes} min{item.id === "laser" && " por sesión"} · {money(item.price)}</p>
        <p>{item.description}</p>
        <ul>{item.notes.map(n => <li key={n}>{n}</li>)}</ul>
        <p className="fine">Agenda de ejemplo: {slots[0].day.toLowerCase()} a {slots.at(-1)!.day.toLowerCase()}.</p>
        <div className="actions">
          <a className="button" href={appUrl(bookingPath(item))}>Reservar turno <Arrow /></a>
          <a className="text-link" href="#precios">Comparar precios <Arrow down /></a>
        </div>
      </div>
    </article>
  </div>;
}
