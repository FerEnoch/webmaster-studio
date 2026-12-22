import { useState } from "react";
import { barrios } from "../content/inmobiliaria";
import { countText, initial, prices, queryFor, results, zones } from "../lib/catalog";
import { appUrl } from "../lib/urls";
import Icon from "./Icon";
import UrbanMap from "./UrbanMap";

export default function Neighborhoods({ guide = false }: { guide?: boolean }) {
  const [zona, setZone] = useState("");
  const search = { ...initial, zona };
  const list = results(search);
  return <>
    <UrbanMap selected={zona} select={setZone} list={list} candidates={results(initial)} />
    <div className="zone-links">
      <a className="btn" href={appUrl(`/propiedades${queryFor(search)}`)}>Ver {countText(list.length)}{zona && ` en ${zona}`} <Icon name="right" /></a>
      {!guide && <a className="action" href={appUrl("/zonas")}>Guía de barrios <Icon name="up" size={17} /></a>}
    </div>
    {guide && <div className="guide">{zones.filter(name => !zona || zona === name).map(name => {
      const query = { ...initial, zona: name };
      const group = results(query);
      return <section key={name}>
        <div><p className="overline">{countText(group.length)}</p><h2>{name}</h2></div>
        <p>{barrios[name]}</p>
        <div>{group.map(p => <a key={p.id} className="action" href={appUrl(`/propiedades/${p.id}`)}>{p.title} <Icon name="up" size={16} /></a>)}
          <strong>{prices(group)}</strong><small>Precios del catálogo de demostración</small>
          <a href={appUrl(`/propiedades${queryFor(query)}`)} className="action">Buscar en {name} <Icon name="right" /></a>
        </div>
      </section>;
    })}</div>}
  </>;
}
