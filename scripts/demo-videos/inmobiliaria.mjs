/**
 * INMOBILIARIA (CLAVE) — recorrido S9: filtros zona/tipo/precio/ambientes →
 * ficha → visita simulada.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida (nada de estados fabricados), con datos de prueba
 * dummy que nunca salen de la sesión local: el submit de la visita lo simula
 * la propia app (pase en pantalla, "Demo: no se envían datos.") y no se toca
 * WhatsApp.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo (relativa a su
 *                               raíz: "" es el home, "propiedades/" el
 *                               buscador, "propiedades/<id>" una ficha)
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
 * Los medios de esta demo son remotos (fotos de la grilla del buscador,
 * galería de la ficha y video del hero, que puede asomar al aterrizar en
 * #visita): antes de begin() el recorrido hace una pasada de calentamiento
 * por las tres superficies para llevarlas al cache del navegador, así el
 * film pinta frames reales al cruzarlas. No fabrica ningún estado: solo
 * visita.
 */

const FINDER_ISLAND = 'astro-island[component-url*="PropertyFinder"]:not([ssr])';
const VISITA_ISLAND = 'astro-island[component-url*="VisitaBooking"]:not([ssr])';

export default {
  id: "inmobiliaria",
  basename: "inmobiliaria-recorrido",
  compositionId: "inmobiliaria-recorrido",
  filmTitle: "CLAVE · Recorrido",
  pill: "clave.demo",
  deviceAria: "Demo de la inmobiliaria CLAVE en un navegador",
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // S10: sello en el callejón entre el pase (izquierda) y el resumen de la
  // simulación (derecha): a plena resolución el sello anterior pisaba las
  // filas del resumen (feedback humano).
  motion: {
    confirm: { x: 608, y: 430, diameter: 80, hold: 2.6 },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la demo:
  // fondo verde noche de CLAVE y acento salvia.
  palette: {
    ground: "#0a110e",
    panel: "#19261f",
    bar: "#14201a",
    screen: "#111b16",
    fg: "#e9f0eb",
    dim: "#9cb0a4",
    accent: "#8fc1a9",
    accentInk: "#0d1611",
  },

  /**
   * Tres beats sobre la web real. La película arranca ya en el buscador (la
   * pasada de calentamiento dejó hidratada la isla y pintada la grilla):
   * 01 los cuatro filtros reales — zona Palermo, tipo Casa, precio
   * "USD 250k - 400k" y ambientes "4 o más" — estrechan las seis
   * propiedades a una, con el contador y los chips activos a la vista →
   * 02 la ficha de la casa sobreviviente: precio final "USD 385.000",
   * galería y la ficha técnica de números → 03 la visita simulada que
   * arranca desde la ficha (?prop= preselecciona la casa): turno con
   * "Quedan 2", datos dummy tipeados en cámara y pase "AGENDADA" con el
   * aviso de demo siempre a la vista.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;
    const finder = page.locator(FINDER_ISLAND);
    const visita = page.locator(VISITA_ISLAND);
    // Distancia firmada (rueda) para dejar a `locator` a `top` px del viewport.
    const rel = (locator, top) => locator.evaluate(
      (node, offset) => node.getBoundingClientRect().top - offset, top);
    const gridPainted = () => page.waitForFunction(() => {
      const imgs = [...document.querySelectorAll("#buscador img")];
      return imgs.length >= 6 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    }, undefined, { timeout: 15_000 });
    const fichaPainted = () => page.waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      undefined, { timeout: 15_000 });
    const heroRolling = () => page.waitForFunction(() => {
      const video = document.querySelector("[data-wm-hero] video");
      return Boolean(video && video.readyState >= 2 && video.currentTime > 0.4);
    }, undefined, { timeout: 15_000 });

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // Los medios remotos del recorrido (las seis fotos de la grilla, la
    // galería de la ficha que va a abrir el film y el video del hero, que
    // puede asomar al aterrizar en #visita) entran al cache del navegador
    // en una pasada espejo. El tiempo antes de begin() no cuenta para la
    // película.
    await goto("propiedades/");
    await smoothScroll(await scrollOffsetOf(page.locator("#buscador"), 130));
    await finder.waitFor({ state: "attached" });
    await expect(page.getByText("6 propiedades coinciden")).toBeVisible();
    // Barrido por la grilla entera para que carguen también las fotos lazy.
    await smoothScroll(3200);
    await gridPainted();
    await goto("propiedades/casa-palermo-hernando");
    await fichaPainted();
    await goto("");
    await heroRolling();

    // ── Beat 01 · Los cuatro filtros, sobre la cartera real ──────────
    await goto("propiedades/");
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await smoothScroll(await scrollOffsetOf(page.locator("#buscador"), 130));
    await finder.waitFor({ state: "attached" });
    await expect(page.getByText("6 propiedades coinciden")).toBeVisible();
    // Primera escena lista en cámara: el buscador hidratado y pintado.
    await page.waitForFunction(() => {
      const [first, second] = document.querySelectorAll("#buscador img");
      return Boolean(first && second && first.complete && second.complete &&
        first.naturalWidth > 0 && second.naturalWidth > 0);
    }, undefined, { timeout: 10_000 });
    begin();
    mark("Filtrá por zona, tipo, precio y ambientes");
    await hold(0.8);

    // Los cuatro filtros de S9, en ese orden: la cuenta cae 6 → 2 → 1 y
    // queda una sola propiedad que cumple todo (nunca a cero).
    const filtros = page.locator("#buscador aside");
    const chip = (name) => filtros.getByRole("button", { name, exact: true });
    await tap(chip("Palermo"));
    await expect(page.getByText("2 propiedades coinciden")).toBeVisible();
    await tap(chip("Casa"));
    await expect(page.getByText("1 propiedad coincide")).toBeVisible();
    await tap(chip("USD 250k - 400k"));
    await tap(chip("4 o más"));
    await expect(filtros.getByText("4 activo(s)")).toBeVisible();
    await expect(page.getByText("1 propiedad coincide")).toBeVisible();

    const casa = page.locator("#buscador article").filter({ hasText: "Casa de los años 30 con patio" });
    // Poster: la grilla filtrada con los chips activos y la única
    // propiedad que los pasa, nunca frame negro.
    // S11: descenso explícito a la única propiedad que pasa los filtros.
    await smoothScroll(await scrollOffsetOf(casa, 150));
    await poster();
    await hold(1.6);

    // ── Beat 02 · Abrí la ficha con sus números ────────────────
    await tap(casa.getByRole("link", { name: "Ver la ficha", exact: true }));
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Casa de los años 30 con patio");
    await expect(page.getByText("USD 385.000")).toBeVisible();
    mark("Abrí la ficha con sus números");
    await hold(0.4);

    const numeros = page.getByRole("heading", { name: "Los números", exact: true });
    await smoothScroll(await rel(numeros, 150));
    await expect(numeros).toBeVisible();
    await hold(1.65);

    // ── Beat 03 · Probá la visita simulada ──────────────────────
    // El CTA de la ficha lleva ?prop=: la casa queda preseleccionada en el
    // paso a paso del home.
    await tap(page.getByRole("link", { name: "Agendar una visita", exact: true }));
    await expect(page.getByRole("heading", { name: "Agendá tu visita en cuatro pasos", level: 2 })).toBeVisible();
    await visita.waitFor({ state: "attached" });
    await expect(page.locator('input[name="propiedad"][value="casa-palermo-hernando"]')).toBeChecked();
    // El panel del paso 1 publica las imperfecciones de la casa elegida:
    // la firma de CLAVE, ya a la vista antes de agendar.
    await expect(visita.getByText("Imperfecciones publicadas").first()).toBeVisible();
    mark("Probá la visita simulada");
    await hold(0.6);

    // Paso 1 → 2: la casa ya elegida; los horarios con urgencia real.
    await tap(page.getByRole("button", { name: "Ver horarios", exact: true }));
    // Martes 21 · 12:30 es el turno con "Quedan 2".
    const turno = page.getByRole("button", { name: /12:30/ });
    await expect(turno).toBeVisible();
    await hold(0.35);
    await tap(turno);
    await hold(0.35);

    // Paso 2 → 3 → 4: datos dummy tipeados en cámara y el pase simulado
    // ("Demo: no se envían datos."). El cierre tapa la cola (modelo del
    // piloto): hold final adaptativo para cerrar en el largo objetivo con
    // el pase "AGENDADA" a la vista.
    await tap(page.getByRole("button", { name: "Cargar mis datos", exact: true }));
    await hold(0.5);
    await page.getByPlaceholder("Ana Gomez").pressSequentially("Ana Gomez", { delay: 22 });
    await page.getByPlaceholder("11 1234 5678").pressSequentially("11 1234 5678", { delay: 22 });
    await tap(page.getByRole("button", { name: "Confirmar mi visita", exact: true }));
    await expect(page.getByText("Listo", { exact: true })).toBeVisible();
    await expect(page.getByText("Pase de visita", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Confirmado (demo)")).toBeVisible();
    await expect(page.getByText("Demo: no se envían datos.").first()).toBeVisible();
    await hold(0.5);
    // S10: el sello confirma la visita con el aviso de demo a la vista.
    await motion("confirm");
    await holdUntil(19.7);
  },
};
