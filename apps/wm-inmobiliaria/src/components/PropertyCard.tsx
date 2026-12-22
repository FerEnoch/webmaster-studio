import { useState } from "react";
import type { Propiedad } from "../content/inmobiliaria";
import { perMeter, usd } from "../lib/catalog";
import { appUrl } from "../lib/urls";
import { Compare, Facts, Photo, Save } from "./Shared";
import Icon from "./Icon";

type Props = {
  p: Propiedad;
  query?: string;
  onZone?: () => void;
  onOpen?: () => void;
  eager?: boolean;
  expanded?: boolean;
};

export default function PropertyCard({ p, query = "", onZone, onOpen, eager, expanded }: Props) {
  const [index, setIndex] = useState(0);
  const href = appUrl(`/propiedades/${p.id}${query}`);
  return <article className="property" data-property={p.id} id={`prop-${p.id}`}>
    <div className="card-image">
      <a href={href} onClick={onOpen} tabIndex={-1} aria-hidden="true">
        <Photo id={p.fotos[index]} eager={eager} key={index}
          sizes={expanded ? "(max-width: 720px) 92vw, 45vw" : "(max-width: 660px) 92vw, (max-width: 980px) 45vw, 32vw"} />
      </a>
      <Save p={p} />
      {p.fotos.length > 1 && <button className="photo-count" onClick={() => setIndex((index + 1) % p.fotos.length)}
        aria-label={`Siguiente foto de ${p.title}, ${index + 1} de ${p.fotos.length}`}>
        <Icon name="photo" size={16} /> {index + 1} / {p.fotos.length}
      </button>}
    </div>
    <div className="card-copy">
      <div className="property-line">
        {onZone ? <button onClick={onZone} className="overline" aria-label={`Ver ${p.zona} en el mapa`}><Icon name="zona" size={15} />{p.zona}</button>
          : <span className="overline">{p.zona}</span>}
        <span className="overline">{p.tipo}</span>
      </div>
      <strong className="price">{usd(p.precioUsd)}</strong>
      <h3><a onClick={onOpen} href={href}>{p.title}</a></h3>
      <Facts p={p} />
      {expanded && <div className="preview-copy">
        <span>{usd(perMeter(p))} por m² publicado</span>
        <p>{p.body}</p>
      </div>}
      <a href={`${href}#observaciones`} onClick={onOpen} className="observation-link">{p.imperfecciones.length} aspectos a considerar <Icon name="up" size={14} /></a>
    </div>
    <div className="card-actions">
      <Compare p={p} />
      <a href={appUrl(`/?prop=${p.id}#visita`)} className="action" aria-label={`Agendar visita: ${p.title}`}><Icon name="calendar" size={17} />Visita</a>
      <a className="action detail-link" href={href} onClick={onOpen}>Ver ficha <Icon name="right" size={16} /></a>
    </div>
  </article>;
}
