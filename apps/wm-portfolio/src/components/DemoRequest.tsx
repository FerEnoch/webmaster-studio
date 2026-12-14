/** Contacto y cotización del emprendimiento: POST al Worker o WhatsApp. */
import { useState, type ChangeEvent } from "react";
import { waLink } from "@lib/whatsapp";
import type { CatalogItem } from "@lib/types";

export interface DemoRequestProps {
  brand: string;
  title: string;
  kicker?: string;
  body?: string;
  options: CatalogItem[];
  demoNotice: string;
  studioWhatsapp: string;
  /** URL completa del Worker, ej `https://webmaster-contact.<sub>.workers.dev/api/contacto`. Sin esto, el formulario prepara el mensaje para enviarlo por WhatsApp. */
  endpoint?: string;
}

type Form = {
  rubro: string;
  negocio: string;
  detalle: string;
  telefono: string;
  email: string;
  sitio: string;
};

const EMPTY: Form = { rubro: "", negocio: "", detalle: "", telefono: "", email: "", sitio: "" };

export default function DemoRequest({
  brand, title, kicker, body, options, demoNotice, studioWhatsapp, endpoint,
}: DemoRequestProps) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [waReady, setWaReady] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof Form) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [key]: event.target.value }));
    };

  const rubro = options.find((o) => o.id === form.rubro);
  const whatsappHref = waLink(
    studioWhatsapp,
    `Hola, quisiera consultar por un proyecto y solicitar una cotización a ${brand}.` +
      (form.negocio.trim() ? ` Organización: ${form.negocio.trim()}.` : "") +
      (rubro ? ` Industria: ${rubro.kicker ?? rubro.title}.` : "") +
      (form.telefono.trim() ? ` Teléfono: ${form.telefono.trim()}.` : "") +
      (form.email.trim() ? ` Email: ${form.email.trim()}.` : "") +
      (form.detalle.trim() ? ` Proyecto: ${form.detalle.trim()}.` : "") +
      " También me interesa evaluar una demo rápida.",
  );

  const field = "mt-1 w-full rounded-wm border border-line bg-bg px-4 py-3 outline-none placeholder:text-muted focus:border-accent";

  async function onSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    if (!form.negocio.trim()) {
      setError("Ingresá tu nombre o el de tu organización.");
      return;
    }
    if (!form.telefono.trim() && !form.email.trim()) {
      setError("Ingresá un teléfono o un email de contacto.");
      return;
    }
    setError("");

    // Sin endpoint no hay backend: se muestra el resumen y se envía por WhatsApp.
    if (!endpoint) {
      setWaReady(true);
      return;
    }

    setSending(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          nombre: form.negocio.trim(),
          telefono: form.telefono.trim(),
          email: form.email.trim(),
          industria: rubro?.kicker ?? rubro?.title ?? "",
          detalle: form.detalle.trim(),
          sitio: form.sitio,
        }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setSent(true);
    } catch {
      setError("No se pudo enviar la consulta. Probá de nuevo o escribinos por WhatsApp.");
    } finally {
      setSending(false);
    }
  }

  const done = sent || waReady;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
      <div className="wm-card">
        {kicker ? <p className="wm-kicker">{kicker}</p> : null}
        <h3 className="wm-display mt-4 text-2xl leading-tight">{title}</h3>
        {body ? <p className="mt-3 text-sm text-muted">{body}</p> : null}
        <p className="mt-4 text-xs text-muted">{demoNotice}</p>

        {done ? (
          <div className="mt-8" role="status">
            <h4 className="wm-display text-2xl">
              {sent ? "Consulta enviada" : "Tu consulta está lista"}
            </h4>
            <p className="mt-4 text-muted">
              {sent
                ? "La recibimos correctamente. Te respondemos en 24-48 h hábiles. Usamos tus datos solo para preparar la cotización."
                : "Revisá el resumen y enviala por WhatsApp con el botón de abajo."}
            </p>
            {!sent ? (
              <a href={whatsappHref} className="wm-btn mt-6">
                Enviar por WhatsApp
              </a>
            ) : null}
            <button
              type="button"
              className="wm-btn wm-btn--ghost mt-6 block"
              onClick={() => {
                setWaReady(false);
                setError("");
              }}
            >
              Revisar datos
            </button>
          </div>
        ) : (
          <form className="mt-8 grid gap-4 sm:grid-cols-2" onSubmit={onSubmit}>
            <label className="block text-sm sm:col-span-2">
              <span className="text-muted">Tu nombre u organización</span>
              <input required value={form.negocio} onChange={set("negocio")} placeholder="Organización Sur" className={field} />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="text-muted">Industria (opcional)</span>
              <select value={form.rubro} onChange={set("rubro")} className={field}>
                <option value="">Otra industria / Por definir</option>
                {options.map((o) => <option key={o.id} value={o.id}>{o.kicker ?? o.title}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-muted">Teléfono</span>
              <input type="tel" value={form.telefono} onChange={set("telefono")} placeholder="342 517-7396" className={field} />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Email</span>
              <input type="email" value={form.email} onChange={set("email")} placeholder="nombre@ejemplo.com" className={field} />
            </label>
            <p className="text-xs text-muted sm:col-span-2">Completá al menos un medio de contacto.</p>
            <label className="block text-sm sm:col-span-2">
              <span className="text-muted">¿Qué necesitás desarrollar? (opcional)</span>
              <textarea rows={4} value={form.detalle} onChange={set("detalle")} placeholder="Objetivos, funcionalidades o integraciones que necesitás" className={field} />
            </label>
            {/* Honeypot anti-spam: las personas no lo ven. */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={form.sitio}
              onChange={set("sitio")}
              className="hidden"
            />
            {error ? <p role="alert" className="text-sm text-accent sm:col-span-2">{error}</p> : null}
            <button type="submit" disabled={sending} className="wm-btn mt-4 sm:col-span-2">
              {sending ? "Enviando…" : endpoint ? "Enviar consulta" : "Revisar y enviar por WhatsApp"}
            </button>
          </form>
        )}
      </div>

      <aside className="wm-card h-fit">
        <p className="wm-kicker">Resumen de tu consulta</p>
        <dl className="mt-5 grid gap-3 text-sm">
          {((endpoint
            ? ([["Estado", sent ? "Consulta enviada" : "Sin enviar"]] as [string, string][])
            : [])
          )
            .concat([
              ["Nombre u organización", form.negocio || "—"],
              ["Industria", rubro?.kicker ?? rubro?.title ?? "Por definir"],
              ["Teléfono", form.telefono || "—"],
              ["Email", form.email || "—"],
              ["Proyecto", form.detalle || "—"],
            ])
            .map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
                <dt className="text-xs uppercase tracking-[0.14em] text-muted">{label}</dt>
                <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
              </div>
            ))}
        </dl>
        <p className="mt-6 text-sm text-muted">
          Podemos preparar una demo rápida para explorar la propuesta. El alcance,
          el presupuesto y los plazos se acuerdan durante la consulta.
        </p>
        <a href={whatsappHref} className="wm-btn mt-6 w-full">Consultar por WhatsApp</a>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          {demoNotice} El enlace abre WhatsApp con un mensaje preparado; no lo envía automáticamente.
        </p>
      </aside>
    </div>
  );
}
