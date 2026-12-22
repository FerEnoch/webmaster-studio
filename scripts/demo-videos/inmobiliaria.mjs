/**
 * INMOBILIARIA (CLAVE) — recorrido S9: filtros zona/tipo/precio/ambientes →
 * ficha → visita simulada.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida. La visita usa un perfil de ejemplo y genera
 * un pase en pantalla sin enviar datos ni abrir WhatsApp.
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
 * Antes de begin() se comprueban las imágenes de la grilla, la ficha y
 * las ventanas fotográficas de la portada.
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
  // En el borde de la foto del pase, fuera del día, el horario y el código.
  motion: {
    confirm: { x: 432, y: 450, diameter: 80, hold: 2.6 },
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
   * 02 la ficha de la casa seleccionada: precio publicado "USD 385.000",
   * galería y la ficha técnica de números → 03 la visita simulada que
   * arranca desde la ficha (?prop= preselecciona la casa): turno con
   * "Quedan 2", perfil de ejemplo y pase "AGENDADA" con el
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
    const heroPainted = () => page.waitForFunction(() => {
      const photos = [...document.querySelectorAll("[data-wm-hero] .plane img")];
      return photos.length >= 3 && photos.every(img => img.complete && img.naturalWidth > 0);
    }, undefined, { timeout: 15_000 });

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // La pasada incluye las fotos diferidas de las propiedades relacionadas.
    await goto("propiedades/");
    await smoothScroll(await scrollOffsetOf(page.locator("#buscador"), 130));
    await finder.waitFor({ state: "attached" });
    await expect(page.getByText("6 propiedades coinciden")).toBeVisible();
    // Barrido por la grilla entera para que carguen también las fotos lazy.
    await smoothScroll(3200);
    await gridPainted();
    await goto("propiedades/casa-palermo-hernando");
    await smoothScroll(3200);
    await fichaPainted();
    await goto("");
    await heroPainted();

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
    mark("Cuatro filtros");
    await hold(0.8);

    // Los cuatro filtros de S9, en ese orden: la cuenta cae 6 → 2 → 1 y
    // queda una sola propiedad que cumple todo (nunca a cero).
    const filtros = page.locator("#buscador aside");
    const select = async (name, label) => {
      const field = filtros.getByRole("combobox", { name });
      await tap(field);
      await page.keyboard.press("Escape");
      await field.selectOption({ label });
      await expect(field.locator("option:checked")).toHaveText(label);
      await expect(page.getByRole("button", { name: `Quitar filtro: ${label}`, exact: true })).toBeVisible();
    };
    await select("Barrio", "Palermo");
    await expect(page.getByText("2 propiedades coinciden")).toBeVisible();
    await select("Tipo de propiedad", "Casa");
    await expect(page.getByText("1 propiedad coincide")).toBeVisible();
    await select("Precio en USD", "USD 250k - 400k");
    await select("Ambientes", "4 o más");
    await expect(finder.getByText("4 filtros activos")).toBeVisible();
    await expect(page.getByText("1 propiedad coincide")).toBeVisible();

    const casa = page.locator("#buscador article").filter({ hasText: "Casa de los años 30 con patio" });
    await expect(casa).toHaveAttribute("data-property", "casa-palermo-hernando");
    // Poster: la grilla filtrada con los chips activos y la única
    // propiedad que los pasa, nunca frame negro.
    // S11: descenso explícito a la única propiedad que pasa los filtros.
    await smoothScroll(await rel(casa, 220));
    await expect(casa.locator("img")).toHaveJSProperty("complete", true);
    await expect.poll(() => casa.locator("img").evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await casa.locator("img").evaluate(img => img.decode());
    await poster();
    await hold(1.6);

    // ── Beat 02 · Abrí la ficha con sus números ────────────────
    await tap(casa.getByRole("link", { name: "Ver ficha", exact: true }));
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Casa de los años 30 con patio");
    await expect(page.locator(".detail-heading").getByText("USD 385.000")).toBeVisible();
    await expect(page.getByRole("button", { name: "Ampliar fotografía" })).toBeVisible();
    await expect(page.locator(".thumbnails button")).toHaveCount(2);
    await expect(page.locator(".detail-heading")).toContainText("148 m²");
    await expect(page.locator(".detail-heading")).toContainText("4 ambientes");
    mark("Ficha y gastos");
    await hold(0.4);

    const numeros = page.getByRole("heading", { name: "Precio y gastos", exact: true });
    await smoothScroll(await rel(numeros, 150));
    await expect(numeros).toBeVisible();
    await expect(page.locator(".economy")).toContainText("USD 385.000");
    await expect(page.locator("#observaciones li")).toHaveCount(3);
    await hold(1.05);

    // ── Beat 03 · Probá la visita simulada ──────────────────────
    // El CTA de la ficha lleva ?prop=: la casa queda preseleccionada en el
    // paso a paso del home.
    const availability = page.getByRole("link", { name: "Consultar disponibilidad", exact: true });
    // La columna de gastos es sticky hasta el final del informe. Usar ese
    // límite para dejar el botón por encima del rótulo de la composición.
    const reportEnd = await page.locator(".reports").evaluate(el => el.getBoundingClientRect().bottom);
    await smoothScroll(reportEnd - 510, { settle: 0.28 });
    await expect.poll(() => availability.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThan(550);
    await tap(availability);
    await expect(page).toHaveURL(/\?prop=casa-palermo-hernando#visita$/);
    await expect(page.getByRole("heading", { name: "Agendar una visita", level: 2 })).toBeVisible();
    await visita.waitFor({ state: "attached" });
    await expect(page.locator('input[name="propiedad"][value="casa-palermo-hernando"]')).toBeChecked();
    // El panel del paso 1 publica las imperfecciones de la casa elegida:
    // la firma de CLAVE, ya a la vista antes de agendar.
    await expect(visita.getByText("Aspectos a considerar", { exact: true })).toBeVisible();
    await expect(visita.locator(".notes li")).toHaveCount(3);
    mark("Agenda");
    await smoothScroll(await rel(visita.locator(".booking-title"), 44), { settle: 0.3 });

    // Paso 1 → 2: disponibilidad de ejemplo.
    await tap(page.getByRole("button", { name: "Ver horarios", exact: true }));
    // Martes 21 · 12:30 es el turno con "Quedan 2".
    const turno = visita.getByRole("group", { name: "Martes 21" }).getByRole("button", { name: /12:30/ });
    await expect(turno).toBeVisible();
    await expect(turno).toContainText("Quedan 2");
    await hold(0.35);
    await tap(turno);
    await hold(0.35);

    // Paso 2 → 3 → 4: perfil cerrado de ejemplo y pase simulado
    // ("Demo: no se envían datos."). El cierre tapa la cola (modelo del
    // piloto): hold final adaptativo para cerrar en el largo objetivo con
    // el pase "AGENDADA" a la vista.
    await tap(visita.getByRole("button", { name: "Continuar", exact: true }));
    await hold(0.5);
    const profile = visita.getByRole("radio", { name: /visita@example\.com/ });
    await tap(profile);
    await expect(profile).toBeChecked();
    await tap(visita.getByRole("button", { name: "Confirmar visita", exact: true }));
    await expect(visita.getByText("AGENDADA", { exact: true })).toBeVisible();
    await expect(visita.getByText(/CLA-\d{5}/)).toBeVisible();
    await expect(visita.locator(".pass")).toContainText("Martes 21");
    await expect(visita.locator(".pass")).toContainText("12:30");
    await expect(visita.locator(".pass")).toContainText("Casa de los años 30 con patio");
    await expect(visita.locator(".pass img")).toBeVisible();
    await expect(page.getByText("Pase de visita", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Confirmado (demo)")).toBeVisible();
    await expect(page.getByText("Demo: no se envían datos.").first()).toBeVisible();
    await hold(0.5);
    // S10: el sello confirma la visita con el aviso de demo a la vista.
    await motion("confirm");
    await holdUntil(19.7);
  },
};
