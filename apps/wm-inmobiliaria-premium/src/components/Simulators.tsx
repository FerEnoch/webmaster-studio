import { useState } from "react";
import { ARS_PER_USD, RENT_FACTOR, valuationTerms } from "../lib/experiences";
import { formatPrice, type Property } from "../lib/properties";
import { calculate, defaults, fields, number, usd, valid, type Field, type Inputs, type Scenario } from "../lib/scenarios";
import Visit from "./Visit";
import Icon from "./Icon";
import "../styles/finance.css";

type Props = { property: Property };
type Entry = { field: Field; values: Inputs; change: (next: Inputs) => void };

function Amount({ field, values, change }: Entry) {
  const { label, min, max, step, key } = fields[field];
  const invalid = !valid(field, values[field]);
  return <label className="amount">
    {label}
    <input type="number" inputMode={step === 1 ? "numeric" : "decimal"} required {...{min,max,step}}
      {...{[`data-${key}`]:""}} value={values[field]} onChange={e => change({...values,[field]:e.target.value})}
      aria-invalid={invalid} aria-describedby={invalid ? `error-${key}` : undefined} />
    {invalid && <span id={`error-${key}`} role="alert">De {number(min)} a {number(max)}, en pasos de {number(step)}.</span>}
  </label>;
}

function Chart({ rows, currency = "USD" }: { rows: [string, number][]; currency?: string }) {
  const scale = Math.max(1, ...rows.map(([,value]) => value));
  return <figure className="ledger-chart">
    <svg role="img" aria-label={rows.map(([name,value]) => `${name}: ${currency} ${number(value)}`).join(". ")}
      viewBox="0 0 400 36" preserveAspectRatio="none">
      {rows.map(([label,value],i) => <g key={label}>
        <rect width="400" height="12" y={i*22} fill="currentColor" opacity=".09" />
        <rect className="ledger-bar" width={400*value/scale} height="12" y={i*22} />
      </g>)}
    </svg>
    <figcaption>{rows.map(([label,value]) => <div key={label}><span>{label}</span><b>{currency} {number(value)}</b></div>)}</figcaption>
  </figure>;
}

function Scenarios({ a, b, property, clear }: Props & { a: Scenario; b: Scenario; clear: () => void }) {
  const sale = property.op === "Venta";
  const rows: [string, keyof Scenario, string][] = [
    ["Superficie (m²)", "size", ""], ["Tasación", "estimate", "USD"],
    ...(sale ? [
      ["Entrada (%)","deposit",""], ["Entrada","advance","USD"], ["Capital financiado","principal","USD"],
      ["Tasa anual (%)","rate",""], ["Plazo (años)","years",""], ["Intereses aprox.","interest","USD"],
    ] : [["Base del alquiler","basis","USD"]]) as [string,keyof Scenario,string][],
    [sale ? "Cuota mensual" : "Referencia mensual","monthly",property.currency],
  ];
  return <section className="scenarios" aria-labelledby="scenario-heading">
    <div className="split"><h3 id="scenario-heading">Comparación de escenarios</h3>
      <button type="button" className="text-link" onClick={clear}>Quitar referencia <Icon name="close" /></button>
    </div>
    {b.estimate === null || b.monthly === null ? <p role="status">Para comparar, hay que corregir los campos marcados.</p> :
      <table>
        <caption>El escenario B se actualiza con los campos de arriba. La diferencia es B menos A.</caption>
        <thead><tr><th scope="col">Concepto</th><th scope="col">A · Fijo</th><th scope="col">B · Actual</th><th scope="col">Diferencia</th></tr></thead>
        <tbody>{rows.map(([label,key,unit]) => {
          const delta = b[key]! - a[key]!;
          return <tr key={key}>
            <th scope="row">{label} {unit && <small>({unit})</small>}</th>
            <td>{number(a[key]!)}</td><td>{number(b[key]!)}</td><td>{delta > 0 ? "+" : ""}{number(delta)}</td>
          </tr>;
        })}</tbody>
      </table>}
  </section>;
}

export default function Simulators({ property: p }: Props) {
  const [values,setValues] = useState(() => defaults(p));
  const [saved,setSaved] = useState<Scenario | null>(null);
  const { basePorM2, factorBarrio } = valuationTerms(p.type,p.barrio);
  const current = calculate(p,values);
  const { estimate, monthly, advance, principal, interest, size } = current;
  const sale = p.op === "Venta";
  const amount = (field: Field) => <Amount field={field} values={values} change={setValues} />;
  return <>
    <div className="finance">
      <form data-simulator-valuacion aria-label="Simulador de valuación" autoComplete="off" onSubmit={e => e.preventDefault()}>
        <p className="eyebrow">01 · {p.barrio}</p>
        <h3>Tasación orientativa</h3>
        <div className="entries">
          {amount("size")}
          <p>Base por m² <strong>{usd(basePorM2)}</strong></p>
          <p>Factor de zona <strong>× {number(factorBarrio)}</strong></p>
        </div>
        <p className="estimate" data-valuacion-resultado aria-live="polite">
          {estimate !== null ? <>Estimación sintética: <strong>{usd(estimate)}</strong> para {size} m²</> : "Superficie fuera del intervalo admitido."}
        </p>
        {estimate !== null && <Chart rows={[
          [sale ? "Precio publicado" : "Estimación inicial",sale ? p.price : calculate(p,defaults(p)).estimate!],
          ["Tasación orientativa",estimate],
        ]} />}
        <p className="caveat">Superficie × valor base por tipo × factor de zona. El cálculo se redondea al dólar más cercano. No reemplaza una tasación profesional.</p>
      </form>
      <form data-simulator-credito aria-label={sale ? "Simulador de crédito" : "Simulador de alquiler"} autoComplete="off" onSubmit={e => e.preventDefault()}>
        <p className="eyebrow">02 · {formatPrice(p)}</p>
        <h3>{sale ? "Crédito hipotecario" : "Alquiler de referencia"}</h3>
        <div className="entries">
          {sale ? <>{amount("deposit")}{amount("rate")}{amount("years")}</> :
            <>{amount("basis")}<p>Factor mensual<strong>{number(RENT_FACTOR*100)} %</strong></p></>}
        </div>
        <p className="estimate" data-credito-resultado aria-live="polite">
          {monthly !== null ? <>{sale ? "Cuota sintética" : "Alquiler sintético sugerido"}: <strong>{p.currency} {number(monthly)}</strong> /mes</> : "Hay valores fuera del intervalo admitido."}
        </p>
        {monthly !== null && (sale ? <>
          <Chart rows={[["Entrada",advance],["Capital financiado",principal]]} />
          <p className="caveat">Tasa fija sobre el saldo del precio publicado, en {current.years*12} cuotas. Intereses aproximados: {usd(interest)}. Sin gastos, seguros ni ofertas bancarias.</p>
        </> : <>
          <Chart currency={p.currency} rows={[["Alquiler publicado",p.price],["Referencia del ejercicio",monthly]]} />
          <p className="caveat">La base inicial es el alquiler mensual convertido a USD a una tasa ficticia de {number(ARS_PER_USD)} ARS por dólar. Se redondea en USD antes y después de aplicar el factor. El resultado en ARS puede ser muy bajo y carece de valor de mercado.</p>
        </>)}
      </form>
    </div>
    <div className="scenario-actions">
      <button className="button" disabled={estimate === null || monthly === null} onClick={() => setSaved(current)}>
        {saved ? "Reemplazar escenario A" : "Fijar escenario A"}<Icon name="compare" />
      </button>
      <p role="status">{saved ? "Escenario A fijado. Al editar los valores cambia el escenario B." : "Se pueden comparar dos escenarios mientras esta ficha esté abierta."}</p>
      <button className="text-link" onClick={() => { setValues(defaults(p)); setSaved(null); }}>Restablecer cálculos</button>
    </div>
    {saved && <Scenarios property={p} a={saved} b={current} clear={() => setSaved(null)} />}
    <Visit property={p} current={current} saved={saved} />
  </>;
}
