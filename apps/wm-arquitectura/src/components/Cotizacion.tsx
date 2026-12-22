import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import type { Alcance, ConversionArq, Referencia } from "../content/arquitectura";
import Ticket from "./ui/Ticket";

export interface CotizacionProps {
  brand: string;
  conversion: ConversionArq;
  referencias: Referencia[];
}

const sample = { alias: "Visita Demo", email: "visita@example.com" };
const empty = { alias: "", email: "" };
const errors = {
  alias: "Usa un nombre de demostración con letras y espacios, por ejemplo, Visita Demo.",
  email: "Usa un correo de demostración que termine en @example.com.",
};
const fees = "Importes en pesos argentinos con IVA incluido. La construcción se cotiza aparte.";

function Scale({ range }: { range: Alcance }) {
  const size = { a1: 36, a2: 54, a3: 77, a4: 108, a5: 0 }[range.id];
  return (
    <svg className="scale-plan" viewBox="0 0 260 112" role="img" aria-label={`Esquema de superficie sin escala: ${range.title}`}>
      <g transform="translate(130 56) scale(1.35 .63) rotate(45)" fill="none" stroke="currentColor">
        {Array.from({ length: 11 }, (_,i) =>
          <path key={i} d={`M-60 ${i*12-60}h120M${i*12-60} -60v120`} opacity=".28" strokeWidth=".65"/>
        )}
        <rect x="-60" y="-60" width="120" height="120" strokeDasharray="4 2"/>
        {size > 0 && <g className="footprint" style={{ transform: `scale(${size / 120})` }}>
          <rect x="-60" y="-60" width="120" height="120" fill="currentColor" fillOpacity=".2" strokeWidth="2"/>
          <path d="M-68-60h16M-60-68v16M68 60H52M60 68V52M-68 60h16M-60 68V52M68-60H52M60-68v16" strokeWidth="2"/>
        </g>}
      </g>
      {!size && <text x="130" y="65" textAnchor="middle" fontSize="28" fill="currentColor">?</text>}
    </svg>
  );
}

export default function Cotizacion({ brand, conversion, referencias }: CotizacionProps) {
  const [step, setStep] = useState(1);
  const [source, setSource] = useState<Referencia>();
  const [optionId, setOptionId] = useState(conversion.options[0].id);
  const [rangeId, setRangeId] = useState<Alcance["id"]>();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<keyof typeof errors | "">("");
  const [code, setCode] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const alias = useRef<HTMLInputElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const focusStep = useRef(false);

  function reset() {
    setSource(undefined);
    setOptionId(conversion.options[0].id);
    setRangeId(undefined);
    setForm(empty);
    setError("");
    setCode("");
    setStep(1);
    if (location.search) history.replaceState(history.state, "", location.pathname + location.hash);
  }

  useEffect(() => {
    const ids = new URLSearchParams(location.search).getAll("obra");
    const ref = ids.length === 1 && referencias.find(item => item.id === ids[0]);
    if (ref) {
      setSource(ref);
      setOptionId(ref.servicio);
      setRangeId(ref.escala);
    }
    document.addEventListener("trazo:reset", reset);
    return () => document.removeEventListener("trazo:reset", reset);
  }, [referencias]);

  useEffect(() => {
    if (!focusStep.current) return;
    focusStep.current = false;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step]);

  const option = conversion.options.find(item => item.id === optionId)!;
  const range = conversion.alcances.find(item => item.id === rangeId) ?? conversion.alcances[0];
  const full = option.id === "proyecto";
  const duration = range.semanas;
  const serviceDuration = option.meta?.[0]?.value;
  const includes = full && step > 1 ? range.incluye : option.points;
  const referencePrice = option.price?.amount ?? "A definir";

  function go(next: number) {
    focusStep.current = true;
    if (next === 2 && !rangeId) setRangeId(range.id);
    setError("");
    setStep(next);
  }
  function confirm(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\p{L}[\p{L}\p{M} ]*$/u.test(form.alias.trim())) {
      setError("alias");
      alias.current?.focus();
      return;
    }
    if (!/^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*@example\.com$/i.test(form.email.trim())) {
      setError("email");
      email.current?.focus();
      return;
    }
    setCode(`ET-${String(Math.floor(Math.random() * 100000)).padStart(5, "0")}`);
    setForm(empty);
    go(4);
  }

  return (
    <div className="quote-form">
      <ol className="progress-steps" aria-label="Progreso de la consulta">
        {conversion.steps.map((title,i) =>
          <li key={title} aria-current={step === i+1 ? "step" : undefined} className={i < step ? "reached" : ""}>
            <span className="meta">0{i+1}</span><span>{title}</span>
          </li>
        )}
      </ol>
      <div className="quote-columns">
        <div className="step-content" key={step}>
          <h3 ref={heading} tabIndex={-1} className="step-heading">{step} · {conversion.steps[step - 1]}</h3>
          {step === 1 && <>
            <fieldset className="service-grid" aria-label="Tipo de proyecto">
              {conversion.options.map(item =>
                <label key={item.id} className="service-option">
                  <input type="radio" name="tipo" value={item.id} checked={item.id === optionId} onChange={() => setOptionId(item.id)} />
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                  <span className="price">{item.price?.amount}{item.badge && <small>{item.badge}</small>}</span>
                </label>
              )}
            </fieldset>
            <div className="step-actions">
              <button type="button" className="action" onClick={() => go(2)}>{conversion.steps[1]} <span aria-hidden="true">→</span></button>
            </div>
          </>}
          {step === 2 && <>
            <div className="ranges" role="group" aria-label="Superficie estimada">
              {conversion.alcances.map(item =>
                <button key={item.id} type="button" aria-pressed={item.id === rangeId} onClick={() => setRangeId(item.id)}>
                  <strong>{item.title}</strong><span>{item.body}</span>
                </button>
              )}
            </div>
            <div className="scale-info" aria-live="polite">
              <Scale range={range}/>
              <div><strong>Qué incluye en esta escala</strong>
                <ul>{includes?.map(point => <li key={point}>{point}</li>)}</ul>
                <small>Superficie ilustrativa, sin escala. Plazo de referencia para esta superficie: {duration}.</small>
              </div>
            </div>
            <div className="step-actions">
              <button type="button" className="line-link" onClick={() => go(1)}>Volver</button>
              <button type="button" className="action" onClick={() => go(3)}>{conversion.steps[2]} <span aria-hidden="true">→</span></button>
            </div>
          </>}
          {step === 3 && <form noValidate autoComplete="off" onSubmit={confirm} className="demo-fields">
            <p>Esta consulta es una simulación local. Usa un alias y un correo de ejemplo. Evita incluir datos personales.</p>
            <button type="button" className="line-link" onClick={() => { setForm(sample); setError(""); }}>Usar datos de ejemplo</button>
            <label>Nombre de demostración
              <input ref={alias} required autoComplete="off" maxLength={40} value={form.alias} placeholder={sample.alias}
                aria-invalid={error === "alias"} aria-describedby={error === "alias" ? "quote-error" : undefined}
                onChange={e => { setForm({ ...form, alias: e.target.value }); setError(""); }} />
            </label>
            <label>Correo de demostración
              <input ref={email} type="email" required autoComplete="off" maxLength={75} value={form.email} placeholder={sample.email}
                aria-invalid={error === "email"} aria-describedby={error === "email" ? "quote-error" : "demo-domain"}
                onChange={e => { setForm({ ...form, email: e.target.value }); setError(""); }} />
            </label>
            <small id="demo-domain">Solo se admite el dominio example.com.</small>
            {error && <p role="alert" id="quote-error">{errors[error]}</p>}
            <div className="step-actions">
              <button className="line-link" type="button" onClick={() => go(2)}>Volver</button>
              <button className="action" type="submit">{conversion.steps[3]} <span aria-hidden="true">→</span></button>
            </div>
          </form>}
          {step === 4 && <>
            <Ticket brand={brand} code={code} title="Consulta de proyecto" stamp="COTIZACIÓN"
              rows={[
                ...(source ? [{ label: "Referencia", value: source.title }] : []),
                { label: "Tipo", value: option.title },
                { label: "Superficie", value: range.title },
                { label: "Alcance", value: includes?.join(" · ") ?? option.body },
                { label: "Plazo por superficie", value: duration },
                ...(!full && serviceDuration ? [{ label: "Plazo del servicio", value: serviceDuration }] : []),
                { label: "Honorarios con IVA", value: referencePrice },
              ]} demoNotice={conversion.demoNotice}/>
            <div className="step-actions">
              <button className="line-link" type="button" onClick={() => { focusStep.current = true; reset(); }}>Cotizar otro proyecto</button>
            </div>
          </>}
        </div>
        <aside className="quote-summary">
          <h3>Resumen de la simulación</h3>
          {source ? (
            <div className="quote-context source-work">
              <img src={source.src} alt="" width="108" height="72"/>
              <div><small>Obra de referencia</small><strong>{source.title}</strong></div>
            </div>
          ) : step === 1 && <p className="quote-context note">{fees}</p>}
          <dl className="quote-list" aria-live="polite">
            <div><dt>Estado</dt><dd>{step === 4 ? "Consultado (demo)" : `Paso ${step} de 4`}</dd></div>
            <div><dt>Servicio</dt><dd>{option.title}</dd></div>
            <div><dt>Superficie</dt><dd>{rangeId ? range.title : "Por definir"}</dd></div>
            {rangeId && <div><dt>Plazo por superficie</dt><dd>{duration}</dd></div>}
            {(!rangeId || !full) && <div><dt>Plazo del servicio</dt><dd>{serviceDuration}</dd></div>}
            <div><dt>Honorarios</dt><dd>{referencePrice}</dd></div>
          </dl>
          {step === 1 && <div className="included"><strong>Qué incluye</strong><ul>{option.points?.map(point => <li key={point}>{point}</li>)}</ul></div>}
          {step === 4 && <p className="next-action"><strong>Listo</strong> En un encargo real, el estudio revisaría la documentación existente antes de definir el presupuesto.</p>}
          {(source || step !== 1) && <p className="note">{fees}</p>}
          <p className="notice">{conversion.demoNotice}</p>
        </aside>
      </div>
    </div>
  );
}
