import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { appUrl } from "@lib/urls";
import { img } from "@lib/media";
import { amountFromText, contribution, directTerms, quote, terms, TNA, type Product } from "@lib/finance";
import {
  ars,
  byId,
  condition,
  detailPath,
  fromQuery,
  nameOf,
  stock,
  usados,
  type Auto,
} from "../content/inventory";
import Icon from "./Icon";
export { cuotaMensual } from "@lib/finance";

type Quote = ReturnType<typeof quote>;
function percentage(fraction: number) {
  if (fraction > 0 && fraction < 0.0001) return "<0,01%";
  if (fraction < 1 && fraction > 0.9999) return ">99,99%";
  return `${(fraction * 100).toLocaleString("es-AR", { maximumFractionDigits: 2 })}%`;
}
const delta = (a: number, b: number) => (a > b ? "+ " : a < b ? "− " : "") + ars(Math.abs(a - b));
function Capital({ price, parts }: { price: number; parts: ReturnType<typeof contribution> }) {
  const bar = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from("rect", {
        scaleX: 0.93,
        transformOrigin: "left center",
        ease: "power3.out",
        duration: 0.23,
        clearProps: "transform",
      });
    }, bar);
    return () => ctx.revert();
  }, [parts.total, parts.used, price]);
  return (
    <div className="capital">
      <svg viewBox="0 0 100 3" ref={bar} aria-hidden="true">
        <rect width={(100 * parts.used) / price} height="3" fill="#95bedf" />
        <rect
          x={(100 * parts.used) / price}
          width={(100 * parts.cash) / price}
          height="3"
          fill="var(--yellow)"
        />
        <rect
          x={(100 * parts.total) / price}
          width={(100 * parts.principal) / price}
          height="3"
          fill="#797f87"
        />
      </svg>
      <dl>
        {[
          ["Aporte del usado", parts.used],
          ["Dinero adicional", parts.cash],
          ["Capital restante", parts.principal],
        ].map(([title, value]) => (
          <div key={title}>
            <dt>
              {title} · {percentage(Number(value) / price)}
            </dt>
            <dd>{ars(Number(value))}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
function Schedule({ q }: { q: Quote }) {
  const [month, choose] = useState(1);
  if (!q.plan) return null;
  const { schedule } = q.plan;
  const point = schedule[month - 1];
  const curve = [q.principal, ...schedule.map((r) => r.remaining)]
    .map((r, i) => `${(i * 600) / q.count},${135 - (r / q.principal) * 130}`)
    .join(" ");
  return (
    <details className="schedule">
      <summary>Plan de pagos · {q.count} cuotas</summary>
      <div className="balance">
        <label className="field">
          Saldo después de la cuota {month}
          <b>{ars(point.remaining)}</b>
          <input
            aria-label="Consultar cuota"
            type="range"
            min={1}
            max={q.count}
            value={month}
            onChange={(e) => choose(e.target.valueAsNumber)}
          />
        </label>
        <svg viewBox="-8 -4 616 145" aria-hidden="true">
          <path d="M0 0v135h600" fill="none" stroke="#8f9499" />
          <polyline fill="none" stroke="currentColor" strokeWidth="3" points={curve} />
          <circle
            cx={(month * 600) / q.count}
            cy={135 - (point.remaining / q.principal) * 130}
            r="6"
            stroke="currentColor"
            strokeWidth="2"
            fill="var(--yellow)"
          />
        </svg>
      </div>
      <div className="schedule-table" tabIndex={0} role="region" aria-label="Amortización mensual">
        <table>
          <thead>
            <tr>
              {["N.º", "Cuota", "Capital", "Interés", "Saldo"].map((title) => (
                <th key={title} scope="col">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {schedule.map((row) => (
              <tr key={row.number} aria-current={row.number === month ? "true" : undefined}>
                <th scope="row">{row.number}</th>
                <td>{ars(row.payment)}</td>
                <td>{ars(row.postedCapital)}</td>
                <td>{ars(row.postedInterest)}</td>
                <td>{ars(row.remaining)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fine">
        Importes en pesos enteros. El capital de cada cuota es la diferencia entre los saldos redondeados. La
        última cuota ajusta el saldo pendiente.
      </p>
    </details>
  );
}
function Scenarios({
  first,
  other,
  setOther,
  choices,
}: {
  first: Quote;
  other: Quote;
  setOther: (value: number) => void;
  choices: number[];
}) {
  if (!first.plan) return null;
  const data: [string, number, number][] = other.plan
    ? [
        ["Cuota mensual", first.plan.payment, other.plan.payment],
        ["Capital", first.principal, other.principal],
        ["Suma de cuotas", first.plan.total, other.plan.total],
        ["Intereses", first.plan.interest, other.plan.interest],
        ["Total con aporte", first.cost!, other.cost!],
      ]
    : [];
  return (
    <details className="scenarios">
      <summary>Comparar plazos</summary>
      <div className="split">
        <p>Se mantienen el vehículo, los aportes y la tasa.</p>
        <label className="field">
          Segundo plazo
          <select value={other.count} onChange={(e) => setOther(Number(e.target.value))}>
            {choices
              .filter((n) => n !== first.count)
              .map((n) => (
                <option value={n} key={n}>
                  {n} cuotas
                </option>
              ))}
          </select>
        </label>
      </div>
      {other.roundingConflict ? (
        <p role="status">
          El saldo no permite calcular {other.count} cuotas en pesos enteros. Prueba otro plazo.
        </p>
      ) : (
        <>
          <table>
            <thead>
              <tr>
                <th>Concepto</th>
                <th>{first.count} cuotas</th>
                <th>{other.count} cuotas</th>
                <th>Diferencia</th>
              </tr>
            </thead>
            <tbody>
              {data.map(([label, a, b]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{ars(a)}</td>
                  <td>{ars(b)}</td>
                  <td>{delta(b, a)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="fine">Diferencia del segundo plazo respecto del primero.</p>
        </>
      )}
    </details>
  );
}

function Simulation({ a }: { a: Auto }) {
  const used = a.estado === "Usado";
  const [product, choose] = useState<Product>("credito");
  const [pct, setPct] = useState(30),
    [count, term] = useState(36),
    [other, compare] = useState(24);
  const [trade, change] = useState("0");
  const direct = product === "plan",
    choices = direct ? directTerms : terms;
  const value = amountFromText(trade);
  const down = direct ? 20 : pct;
  const parts = value === null ? null : contribution(a.precio, used ? down : 0, value);
  const q = used && value !== null ? quote(a.precio, product, down, value, count) : null;
  const second = other === count ? choices.find((n) => n !== count)! : other;
  function productChange(p: Product) {
    if (product === p) return;
    choose(p);
    term(p === "credito" ? 36 : 6);
    compare(p === "credito" ? 24 : 9);
  }
  return (
    <>
      <div className="sim-grid">
        <div className="parameters">
          {used && (
            <>
              <div className="choices">
                <button aria-pressed={!direct} onClick={() => productChange("credito")}>
                  Crédito prendario
                </button>
                <button aria-pressed={direct} onClick={() => productChange("plan")}>
                  Plan directo
                </button>
              </div>
              <label className="field">
                Plazo
                <select value={count} onChange={(e) => term(Number(e.target.value))}>
                  {choices.map((n) => (
                    <option key={n} value={n}>
                      {n} cuotas
                    </option>
                  ))}
                </select>
              </label>
              {direct ? (
                <p>
                  <b>Reserva del 20%</b> · {ars(a.precio * 0.2)}
                  <br />
                  Saldo en cuotas sin interés financiero.
                </p>
              ) : (
                <label className="field">
                  <span className="split">
                    Anticipo objetivo{" "}
                    <b>
                      {pct}% · {ars((a.precio * pct) / 100)}
                    </b>
                  </span>
                  <input
                    aria-label="Anticipo"
                    aria-valuetext={`${pct}%`}
                    type="range"
                    min={10}
                    max={60}
                    step={5}
                    value={pct}
                    onChange={(e) => setPct(e.target.valueAsNumber)}
                  />
                  <span className="fine">Aporte mínimo: 30%. Se financia hasta el 70% del precio.</span>
                </label>
              )}
            </>
          )}
          <div id="entrega">
            <h3>
              <Icon name="car" size={27} /> Entrega de usado
            </h3>
            <label className="field">
              Valor supuesto en ARS
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={17}
                value={trade}
                aria-invalid={value === null}
                aria-describedby={parts ? "trade-hint" : "trade-error trade-hint"}
                onFocus={(e) => e.target.select()}
                onChange={(e) => change(e.target.value)}
              />
            </label>
            <p className="fine" id="trade-hint">
              {used ? "El usado cubre primero el anticipo y luego reduce el saldo. " : ""}Solo es un ejemplo
              de parte de pago. No se realiza una tasación.
            </p>
            {parts ? (
              <div className="split">
                <span>Precio menos usado</span>
                <strong>{ars(parts.difference)}</strong>
              </div>
            ) : (
              <p role="alert" id="trade-error">
                {/^\d+$/.test(trade)
                  ? "El importe es demasiado alto. Prueba con un valor menor."
                  : "Escribe un importe entero desde 0, sin signos ni separadores."}
              </p>
            )}
            {value !== 0 && (
              <button className="text-link" onClick={() => change("0")}>
                Quitar entrega
              </button>
            )}
          </div>
        </div>
        <div className="totals dark">
          <div aria-live="polite">
            {!parts ? (
              <p>Corrige el valor de entrega para calcular la diferencia.</p>
            ) : !parts.principal ? (
              <>
                <h3>Precio cubierto</h3>
                <p>El saldo es de $ 0. No corresponde calcular cuotas.</p>
                {parts.excess > 0 && (
                  <p>
                    El valor supuesto supera el precio en {ars(parts.excess)}. La simulación no contempla una
                    devolución.
                  </p>
                )}
              </>
            ) : !q ? (
              <>
                <h3>Financiación sin configurar</h3>
                <p>
                  Para este 0 km no se publicaron condiciones suficientes para calcular cuotas. Es posible
                  simular la entrega o una consulta.
                </p>
              </>
            ) : q.missing ? (
              <div role="alert">
                <h3>Fuera del límite del crédito</h3>
                <p>Faltan {ars(q.missing)} para cubrir el 30% mínimo. El saldo excede el 70% financiable.</p>
                <button className="text-link" onClick={() => setPct(30)}>
                  Ajustar al 30%
                </button>
              </div>
            ) : q.roundingConflict ? (
              <div role="status">
                <h3>Saldo de {ars(q.principal)}</h3>
                <p>
                  El redondeo a pesos enteros impide amortizar este saldo en {count} cuotas. Prueba otro plazo
                  o reduce la entrega.
                </p>
              </div>
            ) : (
              q.plan && (
                <>
                  <p className="eyebrow">Cuota mensual estimada</p>
                  <strong className="display amount">{ars(q.plan.payment)}</strong>
                  <p>
                    {percentage(q.total / a.precio)} de anticipo · {count} cuotas ·{" "}
                    {direct ? "plan directo sin interés" : `tasa fija ${TNA}%`}
                  </p>
                  {q.plan.schedule.at(-1)?.payment !== q.plan.payment && (
                    <p className="fine">
                      Última cuota ajustada por redondeo: {ars(q.plan.schedule.at(-1)!.payment)}.
                    </p>
                  )}
                </>
              )
            )}
          </div>
          {parts && <Capital price={a.precio} parts={parts} />}
          {q?.plan && (
            <dl>
              <div>
                <dt>Aporte inicial total</dt>
                <dd>{ars(q.total)}</dd>
              </div>
              <div>
                <dt>Capital financiado</dt>
                <dd>{ars(q.principal)}</dd>
              </div>
              <div>
                <dt>Intereses</dt>
                <dd>{ars(q.plan.interest)}</dd>
              </div>
              <div>
                <dt>Suma de cuotas</dt>
                <dd>{ars(q.plan.total)}</dd>
              </div>
              <div className="sum">
                <dt>Total con aporte</dt>
                <dd>{ars(q.cost!)}</dd>
              </div>
            </dl>
          )}
          {!used && (
            <a className="btn primary" href={appUrl(`/contacto?auto=${a.id}#consulta`)}>
              Simular consulta ↗
            </a>
          )}
          <p className="fine">
            Referencia del catálogo: {ars(a.cuota)}/mes sin tasa ni plazo publicados. Es independiente de esta
            simulación.
          </p>
          <p className="fine">
            {used && !direct ? "Sistema francés. TNA fija del 42% (3,5% mensual). " : ""}Simulación
            ilustrativa en ARS. No incluye seguros, gastos administrativos ni impuestos del crédito. No
            representa una oferta ni un costo financiero total.
          </p>
        </div>
      </div>
      {q?.plan && value !== null && (
        <div className="analysis">
          <Scenarios
            first={q}
            other={quote(a.precio, product, down, value, second)}
            choices={choices}
            setOther={compare}
          />
          <Schedule key={count} q={q} />
        </div>
      )}
      {used && value === 0 && q?.plan && (
        <section className="other-quotes">
          <h2>Cuotas por unidad</h2>
          <p>Con el mismo anticipo y plazo sobre el precio publicado de cada usado.</p>
          <ul>
            {usados.map((car) => (
              <li key={car.id}>
                <a href={appUrl(detailPath(car))}>
                  <img src={img(car.foto, true)} width="180" height="120" loading="lazy" alt="" />
                  <span>{nameOf(car)} ↗</span>
                  <b>{ars(quote(car.precio, product, down, 0, count).plan!.payment)}</b>
                  <small>por mes, IVA incluido en el precio base</small>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default function CuotaCalculator() {
  const [vehicle, select] = useState(usados[1]);
  const [invalid, warn] = useState(false);
  useEffect(() => {
    const car = fromQuery(location.search);
    if (car) select(car);
    else warn(new URLSearchParams(location.search).has("auto"));
  }, []);
  return (
    <div className="finance">
      {invalid && (
        <p className="notice" role="alert">
          La selección del enlace no es válida. Se muestra la unidad de ejemplo.
        </p>
      )}
      <div className="finance-vehicle">
        <img src={img(vehicle.foto, true)} alt={vehicle.fotoAlt} />
        <label className="field">
          Vehículo
          <select
            value={vehicle.id}
            onChange={(e) => {
              const a = byId(e.target.value);
              if (a) {
                select(a);
                warn(false);
                history.replaceState(history.state, "", appUrl(`/financiacion?auto=${a.id}`));
              }
            }}
          >
            {stock.map((a) => (
              <option value={a.id} key={a.id}>
                {nameOf(a)} {a.version} · {a.anio}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span className="micro">{condition(vehicle)} · Precio con IVA</span>
          <p className="selected-model">
            {nameOf(vehicle)} {vehicle.version} · {vehicle.anio}
          </p>
          <strong>
            {ars(vehicle.precio)} <small>ARS</small>
          </strong>
          <a className="text-link" href={appUrl(detailPath(vehicle))}>
            Ver la ficha ↗
          </a>
        </div>
      </div>
      <Simulation key={vehicle.id} a={vehicle} />
    </div>
  );
}
