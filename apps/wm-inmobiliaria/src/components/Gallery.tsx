import { useEffect, useState } from "react";
import { findProperty, parseSearch, queryFor } from "../lib/catalog";
import { appUrl } from "../lib/urls";
import { description } from "../lib/media";
import { Arrows, Compare, Modal, Photo, Save, useGesture } from "./Shared";
import Icon from "./Icon";

export function DetailActions({ id }: { id: string }) {
  const p = findProperty(id)!;
  return <div className="detail-actions"><Save p={p} text /><Compare p={p} /></div>;
}

export function ResultsLink({ id }: { id: string }) {
  const [query, setQuery] = useState("");
  useEffect(() => setQuery(queryFor(parseSearch(location.search))), []);
  return <a className="action back-link" href={appUrl(`/propiedades${query}#prop-${id}`)}><Icon name="left" />Volver a resultados</a>;
}

export default function Gallery({ id }: { id: string }) {
  const p = findProperty(id)!;
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const n = p.fotos.length;
  const move = (delta: number) => setIndex(i => (i + delta + n) % n);
  const { onKeyDown, ...touch } = useGesture(move);
  const controls = <>
    {n > 1 && <Arrows move={move} noun="Foto" />}
    <span className="photo-label" aria-live="polite">{index + 1} / {n} · {open ? description(p.fotos[index]) : "Imagen ilustrativa"}</span>
  </>;
  return <>
    <div className="gallery" {...touch} onKeyDown={onKeyDown}>
      <button className="main-photo" aria-label="Ampliar fotografía" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Photo id={p.fotos[index]} key={index} eager sizes="(max-width: 840px) 95vw, 58vw" />
        <span className="circle"><Icon name="expand" /></span>
      </button>
      <div className="photo-tools">
        {n > 1 && <div className="thumbnails">{p.fotos.map((image, i) =>
          <button key={image} aria-label={`Ver foto ${i + 1}`} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <Photo id={image} sizes="80px" decorative />
          </button>)}</div>}
        {controls}
      </div>
    </div>
    {open && <Modal title={p.title} kind="viewer" close={() => setOpen(false)} onKeyDown={onKeyDown}>
      <div className="enlargement" {...touch}>
        <Photo id={p.fotos[index]} key={index} eager sizes="100vw" />
        <div className="photo-tools">{controls}</div>
      </div>
    </Modal>}
  </>;
}
