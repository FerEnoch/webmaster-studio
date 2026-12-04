/**
 * Worker del formulario de contacto de Webmaster Studio.
 *
 * - `POST /api/contacto` valida el cuerpo y lo reenvía por Resend al email
 *   del emprendimiento. Nunca expone destinatarios configurables: el `to`
 *   sale siempre de las vars del Worker.
 * - `GET /api/salud` para comprobar que el Worker responde.
 *
 * Vars (dashboard de Cloudflare, nunca en git):
 * - `RESEND_API_KEY`: clave de Resend.
 * - `CONTACT_FROM`: remitente verificado en Resend, ej `Contacto <hola@tudominio.com>`.
 * - `CONTACT_TO`: casilla donde querés recibir, ej `ferenoch.dev@gmail.com`.
 * - `ALLOWED_ORIGINS` (opcional): orígenes separados por coma, ej
 *   `https://webmaster-studio.pages.dev`. Por defecto acepta el origen del
 *   deploy de producción.
 */

import { MAX_BODY_BYTES, byteLength, validateContact } from "./validate.mjs";

interface Env {
  RESEND_API_KEY?: string;
  CONTACT_FROM?: string;
  CONTACT_TO?: string;
  ALLOWED_ORIGINS?: string;
}

const CORS_HEADERS = {
  "access-control-allow-methods": "POST, GET, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
};

function allowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const allowList = (env.ALLOWED_ORIGINS ?? "https://webmaster-studio.pages.dev")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return allowList.includes(origin) ? origin : null;
}

function cors(request: Request, env: Env, extra: Record<string, string> = {}): Headers {
  const headers = new Headers({ ...CORS_HEADERS, ...extra });
  const origin = allowedOrigin(request, env);
  if (origin) headers.set("access-control-allow-origin", origin);
  return headers;
}

function json(request: Request, env: Env, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: cors(request, env, { "content-type": "application/json; charset=utf-8" }),
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors(request, env) });
    }

    if (request.method === "GET" && url.pathname === "/api/salud") {
      return json(request, env, 200, { ok: true });
    }

    if (url.pathname !== "/api/contacto") {
      return json(request, env, 404, { error: "no_encontrado" });
    }

    if (request.method !== "POST") {
      return json(request, env, 405, { error: "metodo_no_permitido" });
    }

    if (!env.RESEND_API_KEY || !env.CONTACT_FROM || !env.CONTACT_TO) {
      return json(request, env, 503, { error: "correo_no_configurado" });
    }

    let raw: string;
    try {
      raw = await request.text();
    } catch {
      return json(request, env, 400, { error: "cuerpo_invalido" });
    }
    if (byteLength(raw) > MAX_BODY_BYTES) {
      return json(request, env, 413, { error: "consulta_demasiado_larga" });
    }

    let parsed: unknown;
    try {
      parsed = raw ? JSON.parse(raw) : {};
    } catch {
      return json(request, env, 400, { error: "cuerpo_invalido" });
    }

    const result = validateContact(parsed);
    if (!result.ok) {
      // Al honeypot se le responde igual que a un éxito para no orientar bots.
      if (result.errors.includes("spam")) return json(request, env, 200, { ok: true });
      return json(request, env, 422, { error: "datos_invalidos", fields: result.errors });
    }

    const { nombre, telefono, email, industria, detalle } = result.data!;
    const subject = `Nueva consulta — ${nombre}`;
    const text = [
      `Nombre u organización: ${nombre}`,
      `Teléfono: ${telefono || "—"}`,
      `Email: ${email || "—"}`,
      `Industria: ${industria || "Por definir"}`,
      "",
      detalle || "Sin detalle adicional.",
    ].join("\n");

    let resend: Response;
    try {
      resend = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.RESEND_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: env.CONTACT_FROM,
          to: [env.CONTACT_TO],
          ...(email ? { reply_to: email } : {}),
          subject,
          text,
        }),
      });
    } catch {
      return json(request, env, 502, { error: "no_se_pudo_enviar" });
    }

    if (!resend.ok) {
      return json(request, env, 502, { error: "no_se_pudo_enviar" });
    }

    return json(request, env, 200, { ok: true });
  },
};
