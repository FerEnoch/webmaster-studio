/**
 * Validación pura del formulario de contacto (sin runtime de Workers).
 * La importa el Worker y la cubren tests Node.
 */

const MAX_NOMBRE = 120;
const MAX_DETALLE = 2000;
const MAX_BODY_BYTES = 10 * 1024;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Valida el cuerpo ya parseado del POST /api/contacto.
 * `ip` solo se usa para el mensaje de error, no se guarda.
 * Devuelve `{ ok, errors, data }`; `data` viene saneada (trim).
 */
export function validateContact(input) {
  const errors = [];
  const raw = input && typeof input === "object" ? input : {};

  // Honeypot: los bots lo completan, las personas no lo ven.
  if (typeof raw.sitio === "string" && raw.sitio.trim() !== "") {
    return { ok: false, errors: ["spam"], data: null };
  }

  const nombre = String(raw.nombre ?? "").trim();
  const telefono = String(raw.telefono ?? "").trim();
  const email = String(raw.email ?? "").trim();
  const industria = String(raw.industria ?? "").trim().slice(0, 80);
  const detalle = String(raw.detalle ?? "").trim();

  if (!nombre) errors.push("nombre");
  else if (nombre.length > MAX_NOMBRE) errors.push("nombre");

  if (!telefono && !email) errors.push("contacto");
  if (email && !EMAIL_RE.test(email)) errors.push("email");
  if (telefono && telefono.replace(/\D/g, "").length < 6) errors.push("telefono");
  if (detalle.length > MAX_DETALLE) errors.push("detalle");

  if (errors.length > 0) return { ok: false, errors, data: null };
  return { ok: true, errors: [], data: { nombre, telefono, email, industria, detalle } };
}

export function byteLength(value) {
  return new TextEncoder().encode(value).length;
}

export { MAX_BODY_BYTES };
