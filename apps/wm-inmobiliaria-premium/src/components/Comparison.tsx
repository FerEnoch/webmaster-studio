import { useRef } from "react";
import { type Property, area, formatPrice } from "../lib/properties";
import { imagePath, propertyHref } from "../lib/paths";
import { Tools } from "./PropertyCard";
import Icon from "./Icon";

const na = "No corresponde";
const unknown = "Sin información";
const money = (n: number) => Math.round(n).toLocaleString("es-AR");
const fields: [string, (p: Property, base: Property) => string | number][] = [
  ["Localidad", p => `${p.barrio} · ${p.ciudad}`],
  ["Operación", p => `${p.type} · ${p.op}`],
  ["Precio publicado", formatPrice],
  ["Diferencia de precio¹", (p,b) => {
    if (p === b) return "Referencia";
    if (p.op !== b.op || p.currency !== b.currency || p.type !== b.type) return na;
    return `${p.currency} ${p.price > b.price ? "+" : ""}${money(p.price - b.price)}${p.op === "Alquiler" ? " /mes" : ""}`;
  }],
  ["Expensas", p => p.expensas == null ? unknown : `ARS ${money(p.expensas)}`],
  ["Superficie construida", p => p.type === "Terreno" ? na : area(p.m2)],
  ["Terreno", p => p.m2Lote ? area(p.m2Lote) : unknown],
  ["Diferencia de superficie¹", (p,b) => p === b ? "Referencia" : p.type === b.type ? `${p.m2 > b.m2 ? "+" : ""}${area(p.m2-b.m2)}` : na],
  ["Venta / m² construido", p => p.op === "Venta" && p.type !== "Terreno" && p.m2 > 0 ? `${p.currency} ${money(p.price/p.m2)}` : na],
  ["Venta / m² de lote libre", p => p.op === "Venta" && p.type === "Terreno" && p.m2Lote ? `${p.currency} ${money(p.price/p.m2Lote)}` : na],
  ["Construido / terreno²", p => p.type === "Terreno" ? na : p.m2Lote ? `${(100*p.m2/p.m2Lote).toLocaleString("es-AR",{maximumFractionDigits:1})} %` : unknown],
  ["Ambientes", p => p.amb ?? na],
  ["Dormitorios", p => p.dorm ?? na],
  ["Baños", p => p.banos ?? na],
  ["Cocheras", p => p.type === "Terreno" ? na : p.cochera ?? unknown],
  ["Estado o antigüedad", p => p.antiguedad ?? (p.type === "Terreno" ? na : unknown)],
  ["Características y exteriores", p => p.features.join(" · ")],
];

export default function Comparison({ items, clear }: { items: Property[]; clear: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <div className="compare-tray">
    <div><span aria-live="polite">{items.length} de 3</span>
      {items.map((p) => <img key={p.slug} src={imagePath(p.cover,480)} width="54" height="36" alt={p.title} />)}
    </div>
    <button className="button light" disabled={items.length < 2} onClick={() => dialog.current?.showModal()}>Comparar <Icon name="compare" /></button>
    <button aria-label="Vaciar comparación" onClick={clear}><Icon name="close" /></button>
    <dialog className="compare" ref={dialog} aria-labelledby="comparison-title">
      <div className="compare-head">
        <h2 id="comparison-title">Comparación</h2>
        <button className="circle" aria-label="Cerrar comparación" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
      </div>
      <table>
        <thead><tr><th scope="col">Información</th>{items.map((p) =>
          <th key={p.slug} scope="col"><a href={propertyHref(p.slug)}><img src={imagePath(p.cover,480)} alt="" />{p.title}</a></th>)}</tr></thead>
        <tbody>
          {fields.map(([label,value]) => <tr key={label}>
            <th scope="row">{label}</th>
            {items.map((p) => <td key={p.slug} data-name={p.title}>{value(p,items[0])}</td>)}
          </tr>)}
          <tr><th scope="row">Experiencias</th>{items.map((p) => <td data-name={p.title} key={p.slug}><Tools property={p} finance /></td>)}</tr>
        </tbody>
      </table>
      <p>¹ Diferencias respecto de la primera propiedad, solo entre inmuebles del mismo tipo. Para los precios también deben coincidir la operación y la moneda.</p>
      <p>² Relación entre superficies publicadas. No indica ocupación del suelo ni capacidad constructiva.</p>
    </dialog>
  </div>;
}
