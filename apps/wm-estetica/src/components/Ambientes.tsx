import { useState } from "react";
import { appUrl } from "../lib/urls";
import { photo } from "../lib/media";
import { clases, tratamientos, money } from "../content/estetica";
import Arrow from "./Arrow";

const rooms = [
  {
    label: "Estética", photo: "facial", href: "/estetica", action: "Ver tratamientos",
    text: "Los gabinetes de la planta baja reúnen el cuidado facial, los masajes, la manicura, el diseño de cejas y la depilación láser.",
    items: tratamientos,
  },
  {
    label: "Yoga", photo: "movimiento", href: "/yoga", action: "Ver clases y horarios",
    text: "En el primer piso hay clases grupales de movimiento y respiración los martes, jueves y sábados.",
    items: clases,
  },
] as const;

export default function Ambientes() {
  const [selection, select] = useState(0);
  const room = rooms[selection];
  return <section id="ambientes" className="rooms section" data-room={selection} aria-label="Ambientes del estudio">
    <div className="wrap room-grid">
      <div className="room-copy">
        <p className="eyebrow">El estudio</p>
        <div role="group" aria-label="Explorar por actividad" className="room-tabs">
          {rooms.map((item, i) => <button key={item.label} aria-pressed={selection === i} onClick={() => select(i)}>
            <span className="label">0{i+1}</span>{item.label}
          </button>)}
        </div>
        <div aria-live="polite" key={room.href} className="room-info">
          <p>{room.text}</p>
          <p className="fine">{room.items.length} {selection ? "clases" : "tratamientos"} · Desde {money(Math.min(...room.items.map(s => s.price)))} {selection ? "por clase suelta" : "por turno"}</p>
          <div className="actions">
            <a className="text-link" href={appUrl(room.href)}>{room.action} <Arrow /></a>
            <a className="text-link" href="#selector">Buscar por preferencias <Arrow down /></a>
          </div>
        </div>
      </div>
      <div className="room-photos">
        {rooms.map((item, i) => <button key={item.photo} aria-label={`Explorar ${item.label}`} aria-pressed={selection === i} onClick={() => select(i)}>
          <img {...photo(item.photo)} loading="lazy" />
          <span className="label">0{i+1}</span>
        </button>)}
      </div>
    </div>
  </section>;
}
