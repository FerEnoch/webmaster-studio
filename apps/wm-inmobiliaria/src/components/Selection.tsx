import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Propiedad } from "../content/inmobiliaria";
import { areaSide, findProperty, monthly, perMeter, usd } from "../lib/catalog";
import { appUrl } from "../lib/urls";
import { compare, save, useSelection } from "../lib/selection";
import Icon from "./Icon";
import { Modal, Notes, Photo } from "./Shared";

export function Favorites() {
  const { saved } = useSelection();
  return <a className="favorites" href={appUrl("/propiedades?favoritos=1")} aria-label={`Favoritos: ${saved.length}`}>
    <Icon name="heart" /><span>Favoritos</span><b>{saved.length}</b>
  </a>;
}

type Row = {
  title: string;
  value: (p: Propiedad) => string | number | undefined;
  mark?: "min" | "max";
  cell?: (p: Propiedad) => React.ReactNode;
};
const rows: Row[] = [
  { title: "Precio publicado", value: p => p.precioUsd, mark: "min", cell: p => usd(p.precioUsd) },
  { title: "USD por m² publicado", value: p => Math.round(perMeter(p)), mark: "min", cell: p => usd(perMeter(p)) },
  { title: "Barrio", value: p => p.zona },
  { title: "Tipo", value: p => p.tipo },
  { title: "Superficie publicada", value: p => p.m2, mark: "max", cell: p => `${p.m2} m²` },
  { title: "Ambientes", value: p => p.ambientes, mark: "max" },
  { title: "Dormitorios", value: p => p.dormitorios },
  { title: "Baños", value: p => p.banos },
  { title: "Expensas", value: p => monthly(p.expensas) },
  { title: "Cuota estimada", value: p => monthly(p.cuota) },
  { title: "Alquiler de referencia", value: p => monthly(p.alquiler) },
  { title: "Espacio exterior", value: p => p.exterior },
  { title: "Antigüedad", value: p => p.datos["Antigüedad"] },
  { title: "Estado general", value: () => undefined },
  { title: "Aspectos a considerar", value: p => p.imperfecciones.join(" "), cell: p => <Notes p={p} /> },
  { title: "Características", value: p => p.points.join(" "), cell: p => <ul>{p.points.map(point => <li key={point}>{point}</li>)}</ul> },
];
function Comparison({ list, close }: { list: Propiedad[]; close: () => void }) {
  const [different, setDifferent] = useState(false);
  const max = Math.max(...list.map(p => p.m2));
  const viewport = useRef<HTMLDivElement>(null);
  function moveColumn(direction: number) {
    const column = viewport.current?.querySelector("thead th:nth-child(2)");
    if (column) viewport.current?.scrollBy({ left: direction * column.getBoundingClientRect().width });
  }
  return <Modal title="Comparación de propiedades" kind="comparison-modal" close={close}>
    <div className="comparison-actions">
      <label><input type="checkbox" checked={different} onChange={e => setDifferent(e.target.checked)} /> Solo diferencias</label>
      <div className="column-arrows">
        <button className="circle" aria-label="Columnas anteriores" onClick={() => moveColumn(-1)}><Icon name="left" /></button>
        <button className="circle" aria-label="Columnas siguientes" onClick={() => moveColumn(1)}><Icon name="right" /></button>
      </div>
    </div>
    <p className="fine">El valor por m² usa la superficie publicada, sin desglose de área cubierta. En verde: menor precio y valor por m², mayor superficie y cantidad de ambientes.</p>
    <div ref={viewport} tabIndex={0} role="region" aria-label="Tabla de comparación desplazable" className="comparison-scroll">
      <table data-count={list.length}>
        <thead><tr><th scope="col">Propiedad</th>
          {list.map(p => <th scope="col" key={p.id}>
            <a href={appUrl(`/propiedades/${p.id}`)}>{p.title} <Icon name="up" size={13} /></a>
            <button className="circle" aria-label={`Quitar del comparador: ${p.title}`} onClick={() => compare(p.id)}><Icon name="close" size={16} /></button>
          </th>)}
        </tr></thead>
        <tbody>
          <tr><th scope="row">Fotografía</th>{list.map(p => <td key={p.id}><Photo id={p.fotos[0]} sizes="300px" /></td>)}</tr>
          {rows.map(({ title, value, mark, cell }) => {
            const values = list.map(value);
            const same = new Set(values).size === 1;
            if (different && same) return null;
            const highlight = mark && !same ? Math[mark](...values.map(Number)) : null;
            return <tr key={title}><th scope="row">{title}</th>
              {list.map((p, i) => <td key={p.id} data-highlight={values[i] === highlight}>
                {cell ? cell(p) : values[i] ?? "No informado"}
                {values[i] === highlight && <small>{mark === "min" ? "Menor" : "Mayor"}</small>}
              </td>)}
            </tr>;
          })}
          {list.map(p => p.m2).some(n => n !== max) || !different ? <tr className="diagram">
            <th scope="row">Comparación de superficies<small>Áreas proporcionales. Esquema sin distribución interior.</small></th>
            {list.map(p => {
              const side = areaSide(p.m2, max);
              return <td key={p.id}><svg viewBox="0 0 102 102" aria-label={`${p.m2} metros cuadrados`} role="img">
                <rect x="1" y={101 - side} width={side} height={side} fill="#bdd2b8" stroke="#315944" />
                <path d={`M1 ${101 - side}l${side} ${side}`} stroke="#527354" strokeDasharray="2 3" />
              </svg>{p.m2} m²</td>;
            })}
          </tr> : null}
          <tr><th scope="row">Visita simulada</th>{list.map(p => <td key={p.id}>
            <a className="action" href={appUrl(`/?prop=${p.id}#visita`)}>Agendar visita <Icon name="right" /></a>
          </td>)}</tr>
        </tbody>
      </table>
    </div>
  </Modal>;
}

function useVisitDock() {
  const [dock, setDock] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const agenda = document.getElementById("visita");
    const slot = document.getElementById("visit-selection");
    if (!agenda || !slot) return;
    // Keep the tray available without covering the next step or the pass.
    const observer = new IntersectionObserver(([entry]) => setDock(entry.isIntersecting ? slot : null));
    observer.observe(agenda);
    return () => observer.disconnect();
  }, []);
  return dock;
}

export default function Selection() {
  const { compare: keys, note, undo } = useSelection();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const list = keys.map(id => findProperty(id)!);
  const dock = useVisitDock();
  useEffect(() => {
    if (keys.length < 2) setOpen(false);
    if (!keys.length) setCompact(false);
  }, [keys]);
  const tray = list.length > 0 && <aside className="tray" aria-label="Selección para comparar" data-compact={compact}>
      <button className="tray-toggle" aria-expanded={!compact} aria-label={compact ? "Ampliar selección" : "Minimizar selección"}
        onClick={() => setCompact(!compact)}><Icon name="down" size={16} />{list.length}/3</button>
      {!compact && <>
        <div>{list.map(p => <button key={p.id} title={`Quitar ${p.title}`} onClick={() => compare(p.id)}
          aria-label={`Quitar de la selección: ${p.title}`}>
          <Photo id={p.fotos[0]} sizes="48px" decorative /><span>{p.tipo}<small>{p.zona}</small></span>
          <Icon name="close" size={16} />
        </button>)}</div>
        {list.length < 2 ? <a href={appUrl("/propiedades")} className="btn">Agregar otra <Icon name="add" size={16} /></a>
          : <button className="btn" onClick={() => setOpen(true)} aria-haspopup="dialog">Comparar <Icon name="compare" size={17} /></button>}
      </>}
    </aside>;
  return <>
    <div className="feedback" role="status">{note}{undo && <button onClick={() => save(undo)}>Deshacer</button>}</div>
    {dock ? createPortal(tray, dock) : tray}
    {open && list.length >= 2 && <Comparison list={list} close={() => setOpen(false)} />}
  </>;
}
