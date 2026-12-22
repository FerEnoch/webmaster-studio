import { useState } from "react";
import { demoNotice, propiedades } from "../content/inmobiliaria";
import { appUrl } from "../lib/urls";
import { findProperty, monthly, usd } from "../lib/catalog";
import Icon from "./Icon";

const subjects = ["Precio y expensas", "Estado de la propiedad", "Horarios de visita"];
export default function Inquiry() {
  const [id, setId] = useState(propiedades[0].id);
  const [topic, setTopic] = useState(subjects[0]);
  const [show, setShow] = useState(false);
  const p = findProperty(id)!;
  return <section id="whatsapp" className="inquiry">
    <p className="overline">WhatsApp · Simulación local</p>
    <h2>Consulta de ejemplo</h2>
    <p>La conversación se muestra aquí. El simulador no abre WhatsApp ni contacta con un agente.</p>
    <label>Propiedad<select value={id} onChange={e => { setId(e.target.value); setShow(false); }}>
      {propiedades.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select></label>
    <label>Motivo de la consulta<select value={topic} onChange={e => { setTopic(e.target.value); setShow(false); }}>
      {subjects.map(item => <option key={item}>{item}</option>)}
    </select></label>
    <button className="btn" onClick={() => setShow(!show)} aria-expanded={show}><Icon name="chat" />{show ? "Cerrar conversación" : "Simular consulta"}</button>
    <small>{demoNotice}</small>
    {show && <div className="chat" role="status">
      <p>Me interesa la propiedad «{p.title}». Quisiera consultar sobre {topic.toLowerCase()}.</p>
      <p><b>CLAVE · Respuesta simulada</b>
        {topic === subjects[0] ? `Precio publicado: ${usd(p.precioUsd)}. Expensas: ${monthly(p.expensas)}.` :
          topic === subjects[1] ? p.imperfecciones.join(" ") : "La agenda muestra los días disponibles y la cantidad de lugares por horario."}
      </p>
      <a className="action" href={appUrl(topic === subjects[2] ? `/?prop=${p.id}#visita` : `/propiedades/${p.id}`)}>
        {topic === subjects[2] ? "Abrir agenda" : "Ver ficha"} <Icon name="right" />
      </a>
    </div>}
  </section>;
}
