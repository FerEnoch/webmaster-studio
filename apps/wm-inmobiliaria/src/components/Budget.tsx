import { useState } from "react";
import { propiedades } from "../content/inmobiliaria";
import { budget, findProperty, usd } from "../lib/catalog";

export default function Budget() {
  const [id, setId] = useState(propiedades[0].id);
  const [amount, setAmount] = useState("100000");
  const selected = findProperty(id)!;
  const data = /^\d+$/.test(amount) ? budget(selected.precioUsd, Number(amount)) : undefined;
  return <div className="budget">
    <h3>Distribución del presupuesto</h3>
    <p>Ejemplo en dólares sobre el precio publicado. Usa un importe ficticio.</p>
    <label>Propiedad<select value={id} onChange={e => setId(e.target.value)}>
      {propiedades.map(p => <option value={p.id} key={p.id}>{p.title}</option>)}
    </select></label>
    <label>Capital de ejemplo (USD)<input inputMode="numeric" autoComplete="off" maxLength={12} value={amount}
      aria-invalid={!data} onChange={e => setAmount(e.target.value)} /></label>
    <p>Precio publicado <strong>{usd(selected.precioUsd)}</strong></p>
    <output>{data ? <>
      <meter min="0" max="100" value={data.percent} aria-label="Porcentaje cubierto" />
      <span>{(Math.floor(data.percent * 10) / 10).toLocaleString("es-AR")}% cubierto</span>
      <span>Por cubrir <strong>{usd(data.missing)}</strong></span>
    </> : "Usa un importe entero de cero o más, sin separadores."}</output>
  </div>;
}
