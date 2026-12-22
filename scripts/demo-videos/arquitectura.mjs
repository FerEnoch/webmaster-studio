/**
 * ARQUITECTURA (ESTUDIO TRAZO) — recorrido S10: proyectos →
 * antes/después → presupuesto.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida (nada de estados fabricados), con datos de prueba
 * dummy que nunca salen de la sesión local: el submit de la cotización lo
 * simula la propia app (ticket en pantalla, "Demo: no se envían datos.") y
 * no se toca WhatsApp.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo (relativa a su
 *                               raíz: "" es el home, "obras/" el listado,
 *                               "#cotizacion" el ancla del paso a paso)
 *   ctx.begin()               — arranca la película (llamar una sola vez,
 *                               cuando la primera escena está lista en cámara)
 *   ctx.mark(label[, {wow}])  — límite de beat (rótulo 01/02/03...);
 *                               {wow: true} marca el beat estrella (S7)
 *   ctx.tap(locator)          — mueve, posa, registra el cue del ripple y clickea
 *   ctx.poster()              — screenshot del frame representativo (una vez)
 *   ctx.smoothScroll(px[,o])  — vuelo de rueda real proporcional a px, con
 *                               easing, deltas chicos y settle de 600 ms al
 *                               llegar; o = { settle: 0 } en transiciones
 *   ctx.scrollOffsetOf(el,n)  — scrollY destino para dejar a `el` a n px del top
 *   ctx.hold(s) / ctx.expect  — pausa y aserciones de Playwright
 *
 * Los medios de esta demo son remotos (la banda de video de Obras y las
 * seis fotos lazy de las fichas, con los dos pares antes/después): antes
 * de begin() el recorrido hace una pasada de calentamiento por Obras
 * completa para llevar las fotos al cache del navegador y espera la isla
 * de cotización del home hidratada, así el film pinta frames reales al
 * cruzarlos. No fabrica ningún estado: solo visita.
 */

const COTIZACION_ISLAND = 'astro-island[component-url*="Cotizacion"]:not([ssr])';

export default {
  id: "arquitectura",
  basename: "arquitectura-recorrido",
  compositionId: "arquitectura-recorrido",
  filmTitle: "ESTUDIO TRAZO · Recorrido",
  pill: "estudiotrazo.demo",
  deviceAria: "Demo del estudio de arquitectura ESTUDIO TRAZO en un navegador",
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // S10: sello abajo a la derecha, bajo el resumen de la simulación; el
  // ticket de la izquierda queda intacto.
  motion: {
    confirm: { x: 980, y: 600, diameter: 100, hold: 2.6 },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la demo:
  // fondo casi negro azulado de TRAZO y acento azul acero.
  palette: {
    ground: "#0a0d10",
    panel: "#1a222a",
    bar: "#151c23",
    screen: "#10151a",
    fg: "#f0efea",
    dim: "#9aa4ad",
    accent: "#7fa8c9",
    accentInk: "#0d141a",
  },

  /**
   * Tres beats sobre la web real. La película arranca en Obras, con el
   * encabezado y la banda de obra rodando: 01 la ficha de la Casa Duna
   * (2024, 186 m², Terminada, San Isidro) con su par Antes/Después →
   * 02 el mismo par del Colectivo Azcuénaga, que muestra que el antes y
   * el después viven en cada ficha → 03 el presupuesto que arranca desde
   * la propia ficha ("Cotizar un proyecto así"): el paso a paso del home
   * con "Proyecto completo" ya preseleccionado (honorario de referencia a
   * la vista), escala "80 a 150 m²", datos dummy tipeados en cámara y el
   * ticket "Consulta de proyecto" con sello COTIZACIÓN y código ET-xxxxx,
   * con el aviso de demo siempre a la vista.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;
    const cotizacion = page.locator(COTIZACION_ISLAND);
    // Distancia firmada (rueda) para dejar a `locator` a `top` px del viewport.
    const rel = (locator, top) => locator.evaluate(
      (node, offset) => node.getBoundingClientRect().top - offset, top);
    const obrasPainted = () => page.waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      undefined, { timeout: 15_000 });
    const bandRolling = () => page.waitForFunction(() => {
      const video = document.querySelector("video");
      return Boolean(video && video.readyState >= 2 && video.currentTime > 0.4);
    }, undefined, { timeout: 15_000 });

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // Los medios remotos del recorrido (la banda de video de Obras y las
    // seis fotos lazy de las fichas: los pares antes/después que abre el
    // film y las fotos de Galería Curva y Casa Pórtico) entran al cache
    // del navegador en un barrido por la página entera; la isla de
    // cotización del home (beat 03) se visita hidratada una vez para que
    // la navegación del film ya la encuentre caliente. El tiempo antes
    // de begin() no cuenta para la película.
    await goto("obras/");
    await smoothScroll(3200);
    await smoothScroll(3200);
    await obrasPainted();
    await goto("#cotizacion");
    await cotizacion.waitFor({ state: "attached" });
    await expect(page.getByText("Resumen de la simulación")).toBeVisible();

    // ── Beat 01 · Explorá las obras y sus fichas ──────────────────
    // Primera escena lista en cámara: Obras con las fuentes pintadas y la
    // banda de la obra terminada rodando con frames reales.
    await goto("obras/");
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await bandRolling();
    begin();
    mark("Explorá las obras y sus fichas");
    await hold(0.8);

    const duna = page.locator("article").filter({ hasText: "Casa Duna" });
    await smoothScroll(await scrollOffsetOf(duna, 120));
    await expect(page.getByRole("heading", { name: "Casa Duna", exact: true })).toBeVisible();
    await expect(duna.getByText("San Isidro")).toBeVisible();
    await expect(duna.getByText("Antes", { exact: true })).toBeVisible();
    await expect(duna.getByText("Después", { exact: true })).toBeVisible();
    await hold(1.9);

    // ── Beat 02 · Compará el antes y el después ───────────────────
    // Poster: la ficha de la Casa Duna con su par Antes/Después y los
    // rótulos de estado a la vista, nunca frame negro.
    mark("Compará el antes y el después");
    await poster();
    await hold(0.4);

    const azcuenaga = page.locator("article").filter({ hasText: "Colectivo Azcuénaga" });
    await smoothScroll(await rel(azcuenaga, 130));
    await expect(page.getByRole("heading", { name: "Colectivo Azcuénaga", exact: true })).toBeVisible();
    await expect(azcuenaga.getByText("Antes", { exact: true })).toBeVisible();
    await expect(azcuenaga.getByText("Después", { exact: true })).toBeVisible();
    await hold(2.0);

    // ── Beat 03 · Probá el presupuesto simulado ────────────────────
    // El CTA de la propia ficha lleva al paso a paso del home: escala,
    // datos dummy y ticket simulado ("Demo: no se envían datos.").
    mark("Probá el presupuesto simulado");
    await tap(azcuenaga.getByRole("link", { name: "Cotizar un proyecto así", exact: true }));
    await expect(page.locator("#cotizacion").getByRole("heading", { name: "Consulta de presupuesto", exact: true })).toBeVisible();
    await cotizacion.waitFor({ state: "attached" });
    await expect(page.getByText("Resumen de la simulación")).toBeVisible();
    // El paso 1 ya trae preseleccionado el servicio más pedido, con su
    // honorario de referencia a la vista: el primer click avanza.
    const proyecto = cotizacion.locator("label").filter({ hasText: "Proyecto completo" });
    await expect(proyecto).toContainText("Más pedido");
    await expect(proyecto).toContainText("desde $ 1.850.000");
    await hold(0.5);

    await tap(cotizacion.getByRole("button", { name: "Superficie y alcance", exact: true }));
    await expect(cotizacion.getByText("2 · Superficie y alcance")).toBeVisible();
    await hold(0.5);

    await tap(cotizacion.getByRole("button", { name: "80 a 150 m²" }));
    await expect(cotizacion.getByText("Qué incluye en esta escala")).toBeVisible();
    await hold(0.35);

    await tap(cotizacion.getByRole("button", { name: "Tus datos", exact: true }));
    await hold(0.5);
    await cotizacion.getByLabel("Nombre de demostración").pressSequentially("Visita Demo", { delay: 22 });
    await cotizacion.getByLabel("Correo de demostración").pressSequentially("visita@example.com", { delay: 22 });

    // Paso 4: la consulta simulada ("Demo: no se envían datos."). El
    // cierre tapa la cola (modelo del piloto): hold final adaptativo
    // para cerrar en el largo objetivo con el ticket COTIZACIÓN a la vista.
    await tap(cotizacion.getByRole("button", { name: "Confirmación", exact: true }));
    await expect(cotizacion.getByText("Listo", { exact: true })).toBeVisible();
    await expect(cotizacion.getByText("Consulta de proyecto", { exact: true })).toBeVisible();
    await expect(cotizacion.locator(".wm-ticket-stamp")).toContainText("COTIZACIÓN");
    await expect(cotizacion.getByText(/^ET-\d{5}$/).first()).toBeVisible();
    await expect(cotizacion.getByText("Demo: no se envían datos.", { exact: true }).first()).toBeVisible();
    await expect(cotizacion.getByText("Consultado (demo)")).toBeVisible();
    await hold(0.5);
    // S10: el sello entra con el ticket de cotización ya a la vista.
    await motion("confirm");
    await holdUntil(19.7);
  },
};
