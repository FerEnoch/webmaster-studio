import { useEffect, useState } from "react";
import { appUrl } from "@lib/urls";
import { ars, byId, detailPath, fromQuery, nameOf, stock } from "../content/inventory";
import Icon from "./Icon";

const questions = ["¿Qué incluye el precio?", "¿Qué opciones de pago hay?", "¿Dónde puedo probarlo?"];

export default function Inquiry() {
  const [id, select] = useState(stock[1].id);
  const [topic, ask] = useState<number | null>(null);
  const car = byId(id);
  useEffect(() => {
    if (new URLSearchParams(location.search).has("auto")) select(fromQuery(location.search)?.id ?? "");
  }, []);
  const answers = car && [
    {
      text: `El precio de ${ars(car.precio)} incluye IVA. La ficha detalla el equipamiento y las condiciones de esta versión.`,
      action: "Ver la ficha",
      href: detailPath(car),
    },
    {
      text:
        car.estado === "Usado"
          ? "Puedes comparar un crédito prendario de hasta el 70% del precio con un plan directo de 3, 6 o 9 cuotas."
          : "El catálogo no especifica una tasa ni un plazo para esta versión. Puedes calcular la diferencia al entregar un usado.",
      action: car.estado === "Usado" ? "Calcular cuota" : "Simular entrega",
      href: `/financiacion?auto=${car.id}`,
    },
    {
      text: `La zona de referencia es ${car.sucursal}. La agenda de ejemplo muestra turnos de 45 minutos para esta unidad.`,
      action: "Ver turnos",
      href: `${detailPath(car)}#testdrive`,
    },
  ];
  const reply = topic !== null && answers ? answers[topic] : null;
  return (
    <div className="inquiry">
      <label className="field">
        Vehículo de la consulta
        <select
          value={id}
          onChange={(event) => {
            select(event.target.value);
            ask(null);
          }}
        >
          <option value="" disabled>
            Elegir un vehículo
          </option>
          {stock.map((a) => (
            <option key={a.id} value={a.id}>
              {nameOf(a)} {a.version} · {a.anio}
            </option>
          ))}
        </select>
      </label>
      {!car && (
        <p role="alert">
          El enlace no identifica una unidad del catálogo. Selecciona un vehículo para hacer la consulta.
        </p>
      )}
      <div className="prompts">
        {questions.map((q, index) => (
          <button key={q} disabled={!car} aria-pressed={topic === index} onClick={() => ask(index)}>
            {q}
            <Icon name="arrow" size={18} />
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {reply && car && (
          <div className="response dark">
            <p className="eyebrow">Respuesta de ejemplo</p>
            <strong>
              {nameOf(car)} · {car.version}
            </strong>
            <p>{reply.text}</p>
            <div className="split">
              <a href={appUrl(reply.href)} className="btn primary">
                {reply.action} ↗
              </a>
              <button className="text-link" onClick={() => ask(null)}>
                Borrar consulta
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
