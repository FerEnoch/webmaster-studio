import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type SubmitEvent } from "react";
import { precio } from "../content/lavadero-premium";
import { bookingSelection, canSelectAddon, decodeQuote, quoteSelection, toggleQuoteAddon, type QuoteSelection } from "../lib/cotizacion";
import { markIslandCommitted } from "../lib/hydration";
import studioStill from "../assets/studio/gt-still.webp";
import type { CatalogItem, Slot } from "@lib/types";

export interface LavadoBookingProps {
  brand: string;
  steps: string[];
  options: CatalogItem[];
  servicios: CatalogItem[];
  addons: CatalogItem[];
  precios: Record<string, Record<string, number>>;
  preciosAddons: Record<string, number>;
  slots: Slot[];
  sena: number;
  demoNotice: string;
  /** The reservation route accepts configurator IDs; the home embed does not. */
  acceptQuote?: boolean;
}

function subscribeToLocation(notify: () => void) {
  window.addEventListener("popstate", notify);
  document.addEventListener("astro:page-load", notify);
  return () => {
    window.removeEventListener("popstate", notify);
    document.removeEventListener("astro:page-load", notify);
  };
}

const getSearch = () => window.location.search;
const getServerSearch = () => "";
const selectionFromSearch = (search: string) => search ? decodeQuote(new URLSearchParams(search)) : bookingSelection;

const fields = [
  { key: "name", label: "Nombre y apellido", type: "text", example: "Cliente de prueba", missing: "El nombre y apellido son obligatorios." },
  { key: "phone", label: "Teléfono", type: "tel", example: "00 0000 0000", missing: "El teléfono es obligatorio." },
  { key: "plate", label: "Patente del auto", type: "text", example: "MUESTRA", missing: "La patente es obligatoria." },
  { key: "email", label: "Email (opcional)", type: "email", example: "cliente@example.invalid", missing: "" },
] as const;

type Field = (typeof fields)[number];
type FieldKey = Field["key"];
type Step = 1 | 2 | 3 | 4;
type Row = readonly [label: string, value: string];
const emptyForm = { name: "", phone: "", email: "", plate: "" };
const slotMessage = "Falta seleccionar un horario.";

function fieldError(field: Field, input: HTMLInputElement) {
  if (!input.value.trim()) return field.missing;
  return input.validity.typeMismatch ? "El email debe tener un formato válido." : "";
}

function makeCode(brand: string, seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 100000;
  const prefix =
    brand
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.replace(/[^A-Za-z]/g, "").charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase() || "WM";
  return `${prefix}-${String(hash).padStart(5, "0")}`;
}

function DetailRows({ rows }: { rows: readonly Row[] }) {
  return rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>);
}

export default function LavadoBooking({
  brand, steps, options, servicios, addons, precios, preciosAddons, slots, sena, demoNotice,
  acceptQuote = false,
}: LavadoBookingProps) {
  const [step, setStep] = useState<Step>(1);
  const [editedSelection, setEditedSelection] = useState<QuoteSelection | null>(null);
  const [slotId, setSlotId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [slotError, setSlotError] = useState(false);
  const id = useId();
  const progress = useRef<HTMLOListElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const ticket = useRef<HTMLElement>(null);
  const slotGroup = useRef<HTMLFieldSetElement>(null);
  const inputs = useRef<Partial<Record<FieldKey, HTMLInputElement>>>({});
  const nextFocus = useRef<FieldKey | "slot" | "step" | null>(null);
  const search = useSyncExternalStore(subscribeToLocation, acceptQuote ? getSearch : getServerSearch, getServerSearch);

  // Static HTML and first hydration agree; explicit edits belong to this wizard.
  const { selection, size, service, base, extras, total, deposit, balance } =
    quoteSelection(editedSelection ?? selectionFromSearch(search));
  const { sizeId, serviceId, addonIds } = selection;
  const slot = slots.find((item) => item.id === slotId);
  const days = [...new Set(slots.map(({ day }) => day))];
  const extrasLabel = extras.map(({ item }) => item.title).join(", ") || "Ninguno";
  const slotLabel = slot ? `${slot.day} ${slot.time}` : "-";
  const stepLabels = steps.length === 4 ? steps : ["Vehículo", "Tratamiento y extras", "Turno y seña", "Pase"];
  const depositLabel = `Seña (${Math.round(sena * 100)}%)`;
  const draft = (
    <details className="gg-booking-draft">
      <summary className="gg-booking-contact">Ver borrador de consulta</summary>
      <p>Hola, quisiera consultar por {service.title}. Vehículo: {size.title}.{slot && ` Turno: ${slotLabel}.`}</p>
      <p>Sin destinatario. El mensaje no se envía.</p>
    </details>
  );

  useLayoutEffect(() => {
    const target = nextFocus.current;
    if (!target) return;
    nextFocus.current = null;
    if (target === "step") {
      heading.current?.focus({ preventScroll: true });
      (step === 4 ? ticket.current : progress.current)?.scrollIntoView({ block: "start" });
    } else {
      const control = target === "slot" ? slotGroup.current?.querySelector("button") : inputs.current[target];
      control?.focus({ preventScroll: true });
      control?.scrollIntoView({ block: "nearest" });
    }
  });

  function updateSelection(update: (previous: QuoteSelection) => QuoteSelection) {
    const incoming = selectionFromSearch(acceptQuote ? getSearch() : "");
    setEditedSelection((previous) => quoteSelection(update(previous ?? incoming)).selection);
  }

  function moveTo(next: Step) {
    nextFocus.current = "step";
    setStep(next);
  }

  function showFieldError(field: Field, input: HTMLInputElement) {
    const message = fieldError(field, input);
    setErrors((previous) => ({ ...previous, [field.key]: message }));
  }

  function confirm(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const messages: Partial<Record<FieldKey, string>> = {};
    for (const field of fields) {
      const input = inputs.current[field.key];
      if (input) messages[field.key] = fieldError(field, input);
    }
    const firstInvalid = fields.find(({ key }) => messages[key]);
    setErrors(messages);
    if (firstInvalid) {
      nextFocus.current = firstInvalid.key;
    } else if (!slot) {
      setSlotError(true);
      nextFocus.current = "slot";
    } else {
      moveTo(4);
    }
  }

  function reset() {
    setSlotId("");
    setSlotError(false);
    updateSelection((previous) => ({ ...previous, addonIds: [] }));
    setForm(emptyForm);
    setErrors({});
    moveTo(1);
  }

  const treatmentRows: Row[] = [["Auto", size.title], ["Lavado", service.title], ["Extras", extrasLabel], ["Turno", slotLabel]];
  const costs: Row[] = [["Total", precio(total)], ["Seña", precio(deposit)]];
  const contactRows: Row[] = [["Nombre", form.name.trim()], ["Teléfono", form.phone.trim()], ["Patente", form.plate.trim()]];
  const recapRows: Row[] = [
    ["Estado", `Paso ${step} de 4`], ...treatmentRows,
    ...(extras.length ? [["Tratamiento base", precio(base)] as const] : []), ...costs, ["Código", "-"],
  ];

  return (
    <div ref={markIslandCommitted} className="gg-booking" data-gg-hydration-root data-step={step}>
      <ol ref={progress} className="gg-booking-progress gg-tabular" aria-label="Pasos de la reserva">
        {stepLabels.map((name, index) => (
          <li key={name} aria-current={index + 1 === step ? "step" : undefined} data-complete={index + 1 < step || undefined}>
            <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><span>{name}</span>
            {index + 1 < step && <span className="sr-only">, completado</span>}
          </li>
        ))}
      </ol>

      {step < 4 ? (
        <>
          <section className="gg-booking-stage" aria-labelledby={`${id}-stage`}>
            <h3 ref={heading} tabIndex={-1} id={`${id}-stage`} className="gg-display">{stepLabels[step - 1]}</h3>
            {step === 1 && (
              <fieldset>
                <legend className="sr-only">Tamaño del vehículo</legend>
                <div className="gg-booking-options">
                  {options.map((item) => (
                    <label key={item.id} className="gg-booking-choice">
                      <input type="radio" name={`${id}-size`} value={item.id} checked={sizeId === item.id}
                        onChange={() => updateSelection((previous) => ({ ...previous, sizeId: item.id }))} />
                      <span><span className="gg-booking-option-name">{item.title}</span><small>{item.kicker}</small></span>
                      {item.price && <span className="gg-booking-option-price gg-tabular"><small>desde</small> {item.price.amount}</span>}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {step === 2 && (
              <>
                <fieldset>
                  <legend className="gg-label">Nivel de lavado</legend>
                  <div className="gg-booking-options">
                    {servicios.map((item) => (
                      <label key={item.id} className="gg-booking-choice">
                        <input type="radio" name={`${id}-service`} value={item.id} checked={serviceId === item.id}
                          onChange={() => updateSelection((previous) => ({ ...previous, serviceId: item.id }))} />
                        <span><span className="gg-booking-option-name">{item.title}</span><small>{item.body}</small></span>
                        <span className="gg-booking-option-price gg-tabular">{precio(precios[item.id][sizeId])}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="gg-label">Extras (opcionales)</legend>
                  <div className="gg-booking-options gg-booking-extras">
                    {addons.map((item) => {
                      const enabled = canSelectAddon(item.id, serviceId);
                      return (
                        <label key={item.id} className="gg-booking-choice">
                          <input type="checkbox" value={item.id} checked={addonIds.includes(item.id)} disabled={!enabled}
                            onChange={() => updateSelection((previous) => toggleQuoteAddon(previous, item.id))} />
                          <span><span className="gg-booking-extra-name">{item.title}</span>
                            <small>{enabled ? item.body : "Disponible con Gloss Cerámica."}</small>
                          </span>
                          <span className="gg-booking-option-price gg-tabular">{precio(preciosAddons[item.id])}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <dl className="gg-booking-step-total gg-tabular"><DetailRows rows={[["Total del lavado", precio(total)]]} /></dl>
              </>
            )}

            {step === 3 ? (
              <form onSubmit={confirm} noValidate autoComplete="off">
                <fieldset ref={slotGroup} aria-describedby={slotError ? `${id}-slot-error` : undefined}>
                  <legend className="gg-label">Horarios disponibles</legend>
                  {days.length ? days.map((day) => (
                    <div key={day} className="gg-booking-day">
                      <p className="gg-tabular">{day}</p>
                      <ul className="gg-booking-slots gg-tabular">
                        {slots.filter((item) => item.day === day).map((item) => {
                          const availability = item.places <= 3 ? `Quedan ${item.places}` : `${item.places} libres`;
                          return (
                            <li key={item.id}>
                              <button type="button" aria-pressed={slotId === item.id} aria-label={`${day} ${item.time}, ${availability}`}
                                onClick={() => { setSlotId(item.id); setSlotError(false); }}>
                                <strong>{item.time}</strong><small>{availability}</small>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )) : <p>No hay horarios disponibles para simular.</p>}
                  {slotError && <p className="gg-booking-error" id={`${id}-slot-error`} role="alert">{slotMessage}</p>}
                </fieldset>
                <fieldset>
                  <legend className="gg-label">Datos de prueba</legend>
                  <p className="gg-booking-hint">No hace falta ingresar datos personales reales.</p>
                  <div className="gg-booking-fields">
                    {fields.map((field) => {
                      const { key, label, type, example, missing } = field;
                      return (
                        <div key={key}>
                          <label htmlFor={`${id}-${key}`}>{label}</label>
                          <input id={`${id}-${key}`} type={type} placeholder={example} value={form[key]} required={Boolean(missing)}
                            aria-invalid={errors[key] ? true : undefined} aria-describedby={errors[key] ? `${id}-${key}-error` : undefined}
                            ref={(node) => { if (node) inputs.current[key] = node; else delete inputs.current[key]; }}
                            onBlur={(event) => showFieldError(field, event.currentTarget)}
                            onChange={(event) => {
                              const { value } = event.currentTarget;
                              setForm((previous) => ({ ...previous, [key]: value }));
                              if (errors[key]) showFieldError(field, event.currentTarget);
                            }} />
                          <p className="gg-booking-error" id={`${id}-${key}-error`} aria-live="polite">{errors[key]}</p>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
                <dl className="gg-booking-money gg-tabular">
                  <DetailRows rows={[["Total", precio(total)], [depositLabel, precio(deposit)], ["A pagar al retirar", precio(balance)]]} />
                </dl>
                <p className="gg-booking-hint">Importes de muestra. La demo no realiza cobros.</p>
                <div className="gg-booking-actions">
                  <button type="submit" className="gg-btn" disabled={!slots.length}>Confirmar y ver mi pase <span aria-hidden="true">→</span></button>
                  <button type="button" onClick={() => moveTo(2)} className="gg-booking-back"><span aria-hidden="true">←</span> Volver</button>
                </div>
              </form>
            ) : (
              <div className="gg-booking-actions">
                <button type="button" className="gg-btn" onClick={() => moveTo(step === 1 ? 2 : 3)}>
                  {step === 1 ? "Elegir el lavado" : "Elegir el turno"} <span aria-hidden="true">→</span>
                </button>
                {step === 2 && <button type="button" onClick={() => moveTo(1)} className="gg-booking-back"><span aria-hidden="true">←</span> Volver</button>}
              </div>
            )}
          </section>
          <aside className="gg-booking-recap" aria-labelledby={`${id}-recap`}>
            <img src={studioStill.src} alt="" width={studioStill.width} height={studioStill.height} loading="lazy" decoding="async" />
            <div className="gg-booking-recap-inner">
              <h3 id={`${id}-recap`} className="gg-label">Resumen de la simulación</h3>
              <dl className="gg-tabular"><DetailRows rows={recapRows} /></dl>
              {draft}
            </div>
          </aside>
        </>
      ) : (
        <div className="gg-care-result">
          <article ref={ticket} className="wm-ticket gg-care-pass" aria-labelledby={`${id}-pass`}>
            <header className="gg-care-head">
              <div>
                <p className="gg-care-mark">{brand}</p>
                <h3 ref={heading} tabIndex={-1} id={`${id}-pass`} className="gg-display" aria-describedby={`${id}-pass-note`}>Care <em className="gg-secondary">Pass</em></h3>
              </div>
              <div className="gg-care-serial gg-tabular">
                <p>Código de muestra</p>
                <strong>{makeCode(brand, `${sizeId}|${serviceId}|${slotId}|${form.plate}`)}</strong>
              </div>
            </header>
            <p className="gg-care-status">Reservado (demo)</p>
            <dl className="gg-care-treatment gg-tabular"><DetailRows rows={treatmentRows} /></dl>
            <dl className="gg-care-client"><DetailRows rows={contactRows} /></dl>
            <dl className="gg-care-totals gg-tabular"><DetailRows rows={costs} /></dl>
            <p className="gg-care-duration">Duración orientativa del servicio: {service.meta?.find(({ label }) => label === "Duración")?.value ?? "45 min"}.</p>
            <p id={`${id}-pass-note`} className="gg-care-note">{demoNotice} No se reservó un turno real ni se hizo ningún cobro.</p>
          </article>
          <div className="gg-booking-actions">
            <button type="button" onClick={reset} className="gg-btn gg-btn--ghost">Reservar otro lavado</button>
            {draft}
          </div>
        </div>
      )}
    </div>
  );
}
