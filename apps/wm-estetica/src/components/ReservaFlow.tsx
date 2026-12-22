import { useEffect, useRef, useState } from "react";
import { cancellation, clases, money, sena, taxes, tratamientos, yogaCare, type Service } from "../content/estetica";
import { available, bookingPath, category, preselection, reservation } from "../lib/agenda";
import { appUrl } from "../lib/urls";
import Arrow from "./Arrow";

type Step = 1 | 2 | 3 | 4;
const steps = ["Actividad", "Turno", "Resumen", "Pase"];
const methods = ["Transferencia", "Efectivo en el estudio"];

function Prices({ service }: { service: Service }) {
  return <dl className="costs">
    <div><dt>Precio final</dt><dd>{money(service.price)}</dd></div>
    <div><dt>Seña ilustrativa</dt><dd>{money(sena)}</dd></div>
    <div><dt>Saldo de referencia</dt><dd>{money(service.price - sena)}</dd></div>
  </dl>;
}

function Pass({ booking, method }: { booking: NonNullable<ReturnType<typeof reservation>>; method: string }) {
  const { service, slot, code } = booking;
  return <article className="pass" aria-label="Lumen Pass" data-yoga={"teacher" in service}>
    <div className="pass-head">
      <p className="label">Lumen Pass</p><span>Simulación</span>
    </div>
    <img src={appUrl("/lumen/orbita.webp")} alt="" width="160" height="160" />
    <p className="label">{category(service)}</p>
    <h3>{service.title}</h3>
    <p className="pass-date">{slot.day} · {slot.time} h</p>
    <p>{service.minutes} min{"teacher" in service ? ` · ${service.teacher} (docente ficticio)` : ""}</p>
    <Prices service={service} />
    <p className="fine">Modalidad ilustrativa: {method}. Sin cargo real.</p>
    <div className="reference"><span>Referencia</span><strong>{code}</strong></div>
    <p className="fine">Comprobante de demostración sin validez comercial.</p>
  </article>;
}

export default function ReservaFlow() {
  const [step, setStep] = useState<Step>(1);
  const [yoga, setYoga] = useState(false);
  const [selection, setSelection] = useState<Service>();
  const [day, setDay] = useState("");
  const [slotId, setSlotId] = useState("");
  const [method, setMethod] = useState(methods[0]);
  const [notice, setNotice] = useState("");
  const current = useRef<HTMLHeadingElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const jump = useRef(false);
  const times = selection ? available(selection.id) : [];
  const days = [...new Set(times.map(t => t.day))];
  const booking = selection && reservation(selection.id, slotId);

  useEffect(() => {
    const initial = preselection(window.location.search);
    if (!initial) {
      if (location.search) history.replaceState(history.state, "", appUrl("/reservar") + location.hash);
      return;
    }
    setSelection(initial.service);
    setYoga("teacher" in initial.service);
    setDay(initial.slot?.day ?? available(initial.service.id)[0]?.day ?? "");
    setSlotId(initial.slot?.id ?? "");
    setStep(2);
  }, []);

  useEffect(() => {
    if (!jump.current) return;
    jump.current = false;
    current.current?.focus({ preventScroll: true });
    pane.current?.scrollIntoView({ block: "start" });
  }, [step]);

  function go(to: Step) {
    jump.current = true;
    setStep(to);
  }
  function select(service?: Service) {
    if (selection?.id !== service?.id) {
      setSelection(service);
      setDay(service ? available(service.id)[0]?.day ?? "" : "");
      setSlotId("");
    }
    setNotice("");
    history.replaceState(history.state, "", appUrl(service ? bookingPath(service) : "/reservar"));
  }
  function reset(cancel: boolean) {
    select();
    setMethod(methods[0]);
    if (cancel) setNotice("La reserva de ejemplo se canceló y el pase se eliminó de esta vista.");
    go(1);
  }
  function confirm() {
    if (selection && reservation(selection.id, slotId)) go(4);
  }
  return <div className="flow" ref={pane} data-step={step}>
    <ol className="steps" aria-label="Progreso de reserva">
      {steps.map((name,i) => <li key={name} aria-current={step === i+1 ? "step" : undefined} data-complete={step > i+1}>
        <span>0{i+1}</span>{name}
      </li>)}
    </ol>
    <div className="flow-grid">
      <div className="step-content" key={step}>
        <h2 tabIndex={-1} ref={current}>{["Elegir actividad", "Elegir día y hora", "Revisar la reserva", "Reserva simulada"][step-1]}</h2>
        {notice && <p role="status">{notice}</p>}
        {step === 1 && <>
          <div className="branches" role="group" aria-label="Tipo de actividad">
            {["Estética", "Yoga"].map((label, i) => <button key={label} aria-pressed={yoga === !!i}
              onClick={() => { if (yoga !== !!i) { select(); setYoga(!!i); } }}>{label}</button>)}
          </div>
          <div className="services" role="group" aria-label="Actividades">
            {(yoga ? clases : tratamientos).map(item => <button key={item.id} aria-pressed={selection?.id === item.id} onClick={() => select(item)}>
              <i aria-hidden="true"></i>
              <span>{item.title}<small>{category(item)} · {item.minutes} min{"teacher" in item && ` · ${item.teacher}`}</small></span>
              <span className="price">{money(item.price)}</span>
            </button>)}
          </div>
          <p className="fine">{taxes} {yoga && "Los nombres de docentes son ficticios."}</p>
          <div className="actions">
            <button className="button" disabled={!selection} onClick={() => go(2)}>Continuar <Arrow /></button>
          </div>
        </>}
        {step === 2 && selection && <>
          <div className="chosen">
            <div><strong>{selection.title}</strong><p>{selection.minutes} min · {money(selection.price)}{"teacher" in selection && ` · ${selection.teacher} (docente ficticio)`}</p></div>
            <button className="text-link" onClick={() => go(1)}>Cambiar</button>
          </div>
          <p className="label">Semana de ejemplo · 20 al 25</p>
          <div className="days" role="group" aria-label="Días disponibles">
            {days.map(d => <button key={d} aria-label={d} aria-pressed={d === day} onClick={() => {
              if (day !== d) {
                setDay(d);
                setSlotId("");
                history.replaceState(history.state, "", appUrl(bookingPath(selection)));
              }
            }}>{d.slice(0,3)}<span>{d.split(" ")[1]}</span></button>)}
          </div>
          <p className="label">{day} · Cupos simulados</p>
          <div className="times" role="group" aria-label="Horarios disponibles">
            {times.filter(t => t.day === day).map(t => <button key={t.id} aria-pressed={slotId === t.id} onClick={() => {
              setSlotId(t.id);
              history.replaceState(history.state, "", appUrl(bookingPath(selection,t.id)));
            }}><b>{t.time} h</b><span>{t.places} {t.places === 1 ? "cupo" : "cupos"}</span></button>)}
          </div>
          <p className="fine">Seña ilustrativa de {money(sena)} incluida en el precio final. No se realiza ningún cobro.</p>
          <div className="actions">
            <button className="button" disabled={!booking} onClick={() => go(3)}>Continuar <Arrow /></button>
            <button className="text-link" onClick={() => go(1)}>Volver</button>
          </div>
        </>}
        {step === 3 && booking && <>
          <p className="guest">Visitante de demostración</p>
          <p className="note">La confirmación genera un pase de ejemplo en este navegador. No se envían datos ni se realiza un pago.</p>
          <fieldset className="methods">
            <legend>Modalidad ilustrativa de la seña</legend>
            {methods.map(m => <label key={m}><input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} />{m}</label>)}
          </fieldset>
          <p className="fine">{cancellation}</p>
          <div className="care">
            <p>{booking.service.description}</p>
            {booking.service.notes.map(n => <p key={n}>{n}</p>)}
            {yoga && <p>{yogaCare}</p>}
          </div>
        </>}
        {step === 4 && booking && <>
          <p className="note">El pase se creó en este navegador. La simulación no ocupa un turno real ni genera cargos.</p>
          <div className="pass-stage"><Pass booking={booking} method={method} /></div>
          <div className="actions">
            <button className="button" onClick={() => reset(false)}>Nueva reserva <Arrow /></button>
            <button className="text-link" onClick={() => reset(true)}>Cancelar reserva simulada</button>
          </div>
        </>}
      </div>
      {step !== 4 && <aside className="recap" aria-label="Resumen económico">
        <img src={appUrl("/lumen.svg")} alt="" width="56" height="56" />
        <p className="label">Detalle del turno</p>
        <div aria-live="polite">
          {selection ? <>
            <h3>{selection.title}</h3>
            <p>{category(selection)} · {selection.minutes} min{selection.id === "laser" ? " por sesión" : ""}</p>
            {"teacher" in selection && <p>Docente ficticio: {selection.teacher}</p>}
            {booking && <p className="chosen-time">{booking.slot.day} · {booking.slot.time} h</p>}
            <Prices service={selection} />
            <p className="fine">{taxes}</p>
          </> : <>
            <h3>Reserva de ejemplo</h3>
            <p>El precio y la duración se actualizan al elegir una actividad.</p>
            <p className="fine">La seña ilustrativa de {money(sena)} se descuenta del precio final.</p>
          </>}
        </div>
        <a className="text-link" href="#condiciones">Condiciones de reserva</a>
        {step === 3 && <div className="actions">
          <button className="button" disabled={!booking} onClick={confirm}>Confirmar simulación <Arrow /></button>
          <button className="text-link" onClick={() => go(2)}>Volver</button>
        </div>}
      </aside>}
    </div>
  </div>;
}
