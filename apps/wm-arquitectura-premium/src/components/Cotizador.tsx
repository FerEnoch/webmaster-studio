import { useEffect, useRef, useState } from "react";
import {
  alcances, ambientes, conversion, obras, precio, PRECIOS, SENA, serviciosItems, visitas,
} from "../content/arquitectura-premium";
import { daylight, families, finishes, readReference, remember, sample, type Reference } from "@lib/project";
import { appUrl } from "@lib/urls";

const steps = conversion.steps;
const percentage = `${Math.round(SENA * 100)}%`;
const format = (amount: number) => amount ? precio(amount) : "A definir";

function makeCode(seed: string) {
  let code = 0;
  for (const letter of seed) code = (code * 31 + letter.charCodeAt(0)) % 100000;
  return `EV-${String(code).padStart(5, "0")}`;
}

function DesignReference({ reference, clear }: { reference: Reference; clear: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const room = ambientes.find(item => item.id === reference.room)!;
  return (
    <div className="reference">
      <button aria-expanded={expanded} aria-controls="finish-list" onClick={() => setExpanded(!expanded)}>
        <span>Casa Patio · {room.nombre} · {room.m2} m²</span>
        <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <div hidden={!expanded} id="finish-list">
        <dl>
          {families.map(family => {
            const finish = sample(family, reference.palette);
            return <div key={family}><dt>{finishes[family].label}</dt>
              <dd><i style={{backgroundColor:finish.hex}}/>{finish.name}</dd></div>;
          })}
          <div><dt>Luz</dt><dd>{daylight[reference.light]}</dd></div>
        </dl>
        <a href={appUrl("/#veta-modelo")}>Editar en la maqueta</a>
        <button onClick={clear}>Quitar referencia</button>
      </div>
      <p className="tag">Referencia visual. La superficie del encargo se elige por separado y los acabados no modifican el precio.</p>
    </div>
  );
}

export default function Cotizador() {
  const [step, setStep] = useState(1);
  const [service, setService] = useState(serviciosItems[0]);
  const [size, setSize] = useState(alcances[0]);
  const [visit, setVisit] = useState<typeof visitas[number]>();
  const [reference, setReference] = useState<Reference | null>(null);
  const [project, setProject] = useState("");
  const [error, setError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusStep = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const preset = serviciosItems.find(item => item.id === params.get("tipo"));
    if (preset) setService(preset);
    setProject(obras.find(item => item.id === params.get("obra"))?.title ?? "");
    setReference(readReference(ambientes.map(room => room.id)));
  }, []);
  useEffect(() => {
    if (!focusStep.current) return;
    heading.current?.focus({preventScroll:true});
    if ((heading.current?.getBoundingClientRect().top ?? 0) < 0) {
      heading.current?.scrollIntoView({block:"start", behavior:"instant"});
    }
  }, [step]);

  function go(next: number) {
    if (next === 4 && !visit) {
      setError(true);
      return;
    }
    setError(false);
    focusStep.current = true;
    setStep(next);
  }
  function restart() {
    setVisit(undefined);
    setService(serviciosItems[0]);
    setSize(alcances[0]);
    setProject("");
    go(1);
  }

  const prices = PRECIOS[service.id];
  const total = prices[size.id];
  const deposit = Math.round(total * SENA);
  const date = visit ? `${visit.day} · ${visit.time} h` : "Por elegir";
  const confirmed = step === 4;
  const code = visit ? makeCode(`${service.id}|${size.id}|${visit.id}`) : "";
  return (
    <div className="vt-quote">
      <header className="quote-head">
        <h1>{conversion.title}</h1>
        <ol aria-label="Progreso de la consulta">
          {steps.map((label,i) => <li key={label} aria-current={step === i+1 ? "step" : undefined}>
            <span>0{i+1}</span> {label}
          </li>)}
        </ol>
      </header>
      <div className="quote-body">
        <section aria-labelledby="step-title">
          <h2 id="step-title" ref={heading} tabIndex={-1}>{confirmed ? "Listo" : `${step} · ${steps[step-1]}`}</h2>
          {step === 1 && <>
            <p className="tag">Honorarios de referencia por servicio, en pesos argentinos.</p>
            {serviciosItems.map(item =>
              <button key={item.id} className="vt-quote__option" aria-pressed={service === item} onClick={() => setService(item)}>
                <span><b>{item.title}</b><small>{item.kicker} · {item.meta?.[0].value}</small></span>
                <span>{item.price?.amount}</span>
              </button>
            )}
          </>}
          {step === 2 && <>
            <p className="tag">Superficie del encargo y plazo orientativo para {service.title.toLowerCase()}.</p>
            {alcances.map(item =>
              <button key={item.id} className="vt-quote__option" aria-pressed={size === item} onClick={() => setSize(item)}>
                <span><b>{item.title}</b><small>{item.semanas}</small></span>
                <span>{prices[item.id] ? `desde ${precio(prices[item.id])}` : "A definir"}</span>
              </button>
            )}
          </>}
          {step === 3 && <>
            <p className="tag">Visita simulada · Horarios de Buenos Aires. La selección no ocupa un turno real.</p>
            {visitas.map(item =>
              <button key={item.id} className="vt-quote__option" aria-pressed={visit === item} onClick={() => { setVisit(item); setError(false); }}>
                <b>{item.day} · {item.time} h</b><span>{item.places} {item.places === 1 ? "lugar" : "lugares"}</span>
              </button>
            )}
            {error && <p className="visit-error" role="alert">Falta elegir un horario para la visita simulada.</p>}
          </>}
          {confirmed && visit && <article className="visit-pass">
            <div className="pass-title"><h3>Pase de visita</h3><strong className="wm-ticket-stamp">RESERVADO</strong></div>
            <p className="pass-date">{date}</p>
            <p>{service.title} · {size.title}</p>
            <div className="pass-code"><span className="eyebrow">Estudio Veta · Demo</span><b>{code}</b></div>
            <p className="tag">Comprobante de ejemplo, sin validez para ingresar a una obra.</p>
          </article>}
          <div className="quote-actions">
            {confirmed ? <>
              <button className="primary" onClick={restart}>Nueva consulta</button>
              <a className="text-link" href={appUrl("/contacto#consulta")}>Simular un mensaje</a>
            </> : <>
              {step > 1 && <button className="back" onClick={() => go(step-1)}>Volver</button>}
              <button className="primary" onClick={() => go(step+1)}>{steps[step]}</button>
            </>}
          </div>
        </section>
        <aside className="vt-quote__summary" aria-label="Resumen de la consulta">
          <div aria-live="polite" aria-atomic="true">
            <div className="summary-title"><h2>Resumen</h2><span>{confirmed ? "Reservado (demo)" : `Paso ${step} de 4`}</span></div>
            <dl>
              {project && <div><dt>Obra de referencia</dt><dd>{project}</dd></div>}
              <div><dt>Encargo</dt><dd>{service.title}</dd></div>
              <div><dt>Escala</dt><dd>{size.title}</dd></div>
              {step >= 3 && <div><dt>Visita</dt><dd>{date}</dd></div>}
              <div className="sum-total"><dt>Honorario estimado</dt><dd>{format(total)}</dd></div>
              <div><dt>Seña {percentage}</dt><dd>{format(deposit)}</dd></div>
            </dl>
          </div>
          <p className="tag">IVA incluido · La seña se descuenta del honorario final.</p>
          {service.id === "direccion" && size.id === "a1" && <p className="tag">Se aplica la tarifa específica de hasta 80 m².</p>}
          {reference && <DesignReference reference={reference} clear={() => { remember(null); setReference(null); }}/>}
          <p className="notice">{conversion.demoNotice}</p>
        </aside>
      </div>
    </div>
  );
}
