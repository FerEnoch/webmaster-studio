/**
 * LOCALES CATÁLOGO (TELAR) — recorrido S11: filtros categoría/talle/color →
 * variante en stock → colecciones + guía de talles.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida (nada de estados fabricados): los tres selects del
 * catálogo (categoría, talle, color) se eligen de verdad, la ficha abre por
 * su link "Ver ficha completa →" y el stock de la variante (color crudo,
 * talle M: "Disponible en el local: 8 unidades.") lo pinta la propia demo al
 * marcar el talle. La guía de talles entra por el link "ver guía" de la
 * propia ficha y las colecciones cierran por la navegación del header. Nunca
 * se toca WhatsApp ni ningún envío: el catálogo no tiene checkout y la
 * variante solo se consulta.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo (relativa a su
 *                               raíz: "" es el home, "catalogo/" el listado,
 *                               "producto/camisa-lino" la ficha,
 *                               "colecciones/" y "guia-de-talles" las otras
 *                               superficies de S11)
 *   ctx.begin()               — arranca la película (llamar una sola vez,
 *                               cuando la primera escena está lista en cámara)
 *   ctx.mark(label[, {wow}])  — límite de beat (rótulo 01/02/03...);
 *                               {wow: true} marca el beat estrella (S7)
 *   ctx.tap(locator)          — mueve, posa, registra el cue del ripple y clickea
 *   ctx.poster()              — screenshot del frame representativo (una vez)
 *   ctx.smoothScroll(px[,o])  — vuelo de rueda real proporcional a px, con
 *                               easing, deltas chicos y settle de 600 ms al
 *                               llegar; o = { settle: 0 } en transiciones
 *   ctx.hold(s) / ctx.expect  — pausa y aserciones de Playwright
 *
 * Los medios de esta demo son locales y lazy (las fotos de las ocho prendas
 * del catálogo y de las colecciones): antes de begin() el recorrido hace una
 * pasada de calentamiento por las cuatro superficies del film para llevar
 * las fotos al cache del navegador, así el film pinta frames reales al
 * cruzarlas. No fabrica ningún estado: solo visita.
 */

export default {
  id: "locales-catalogo",
  basename: "locales-catalogo-recorrido",
  compositionId: "locales-catalogo-recorrido",
  filmTitle: "TELAR · Recorrido",
  pill: "telar.demo",
  deviceAria: "Demo del catálogo de ropa TELAR en un navegador",
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // S10: sello en el beige vacío bajo la nav de TELAR (y=120 lo pisaba);
  // arriba a la derecha de la fila de looks, que vive más abajo.
  motion: {
    confirm: { x: 1000, y: 210, diameter: 100, hold: 2.6, line: { length: 160, gap: 14 } },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la demo: TELAR
  // es clara (papel crema, tinta casi negra), así que el estudio es arena
  // cálida y el acento es el terracota del local.
  palette: {
    ground: "#e8dcbf",
    panel: "#faf6ee",
    bar: "#f1e9d8",
    screen: "#faf6ee",
    fg: "#1e1b16",
    dim: "#776e61",
    accent: "#a34a24",
    accentInk: "#faf6ee",
  },

  /**
   * Tres beats sobre la web real. La película arranca en el catálogo con las
   * ocho prendas y la cuenta "8 de 8 prendas": 01 los tres filtros reales —
   * categoría Camisas, talle M, color Crudo — dejan una sola prenda ("1 de 8
   * prendas", insignia "En stock") → 02 la ficha de la Camisa de lino desde
   * su propio link: el talle M marcado en cámara pinta "Disponible en el
   * local: 8 unidades.", el stock por variante de verdad → 03 la guía de
   * talles entra por el link "ver guía" de la ficha (mesas en centímetros) y
   * las colecciones cierran por la navegación: "Tres formas de vestirse" con
   * sus tres grids, hasta el cierre.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, motion } = ctx;
    // Distancia firmada (rueda) para dejar a `locator` a `top` px del viewport.
    const rel = (locator, top) => locator.evaluate(
      (node, offset) => node.getBoundingClientRect().top - offset, top);
    const painted = () => page.waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      undefined, { timeout: 15_000 });
    const fontsLoaded = () => page.waitForFunction(() => document.fonts.status === "loaded",
      undefined, { timeout: 15_000 });

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // Las fotos de las ocho prendas son locales y lazy: un barrido por el
    // catálogo entero las lleva al cache; la ficha de la camisa (foto
    // priority) y las colecciones (los mismos archivos) se visitan espejo, y
    // la guía se abre una vez para dejarla caliente. El tiempo antes de
    // begin() no cuenta para la película.
    await goto("catalogo/");
    await smoothScroll(1600);
    await painted();
    await goto("producto/camisa-lino");
    await painted();
    await goto("colecciones/");
    await smoothScroll(2400);
    await painted();
    await goto("guia-de-talles");
    await fontsLoaded();

    // ── Beat 01 · Los filtros, sobre las ocho prendas ─────────────────
    // Primera escena lista en cámara: el catálogo con las fuentes pintadas,
    // la fila de filtros y la primera fila de la grilla cargada.
    await goto("catalogo/");
    await fontsLoaded();
    await page.waitForFunction(() => {
      const [first, second] = document.querySelectorAll("[data-producto] img");
      return Boolean(first && second && first.complete && second.complete &&
        first.naturalWidth > 0 && second.naturalWidth > 0);
    }, undefined, { timeout: 10_000 });
    begin();
    mark("Combiná categoría, talle y color");
    await hold(0.8);

    const cuenta = page.locator("[data-filtro-cuenta]");
    await expect(cuenta).toContainText("8 de 8 prendas");
    const filtros = page.locator("#filtros");
    // Los tres filtros de S11, en ese orden: la cuenta cae 8 → 1 y queda la
    // única prenda que los pasa, con su insignia de disponibilidad.
    await tap(filtros.locator('[data-filtro="categoria"]'));
    await filtros.locator('[data-filtro="categoria"]').selectOption("Camisas");
    await expect(cuenta).toContainText("1 de 8 prendas");
    await hold(0.5);
    await tap(filtros.locator('[data-filtro="talle"]'));
    await filtros.locator('[data-filtro="talle"]').selectOption("M");
    await hold(0.35);
    await tap(filtros.locator('[data-filtro="color"]'));
    await filtros.locator('[data-filtro="color"]').selectOption("crudo");
    const camisa = page.locator('article[data-producto="camisa-lino"]');
    await expect(cuenta).toContainText("1 de 8 prendas");
    await expect(camisa).toBeVisible();
    await expect(camisa.locator("[data-insignia]")).toContainText("En stock");
    await hold(0.35);

    const fichaLink = camisa.getByRole("link", { name: "Ver ficha completa →", exact: true });
    await smoothScroll(await rel(fichaLink, 665));
    await expect(camisa.getByRole("heading", { name: "Camisa de lino" })).toBeVisible();
    await expect(camisa.getByText("$ 58.000")).toBeVisible();
    // Poster: la grilla filtrada con la cuenta "1 de 8 prendas", los tres
    // selects elegidos y la camisa con su insignia "En stock", nunca frame
    // negro.
    await poster();
    await hold(1.6);

    // ── Beat 02 · Consultá el stock por variante ────────────────
    await tap(fichaLink);
    await expect(page.getByRole("heading", { name: "Camisa de lino", exact: true })).toBeVisible();
    await expect(page.locator(".wm-price").first()).toContainText("$ 58.000");
    mark("Consultá el stock por variante");

    const variantes = page.getByRole("heading", { name: "Variantes y disponibilidad", exact: true });
    await smoothScroll(await rel(variantes, 150));
    // El color Crudo viene elegido y el talle por defecto es XS: la ficha ya
    // publica "Disponible en el local: 4 unidades." sin tocar nada.
    await expect(page.getByText("Disponible en el local: 4 unidades.", { exact: true })).toBeVisible();
    await hold(1.6);
    await tap(page.locator('#variante label:has(input[value="M"])'));
    await expect(page.getByText("Disponible en el local: 8 unidades.", { exact: true })).toBeVisible();
    await hold(0.5);

    // ── Beat 03 · Recorré colecciones y guía de talles ───────────
    // La guía entra por el link "ver guía" de la propia ficha (al lado de los
    // talles); las colecciones cierran por corte de ruta (S11), con el film
    // descansando en "Tres formas de vestirse".
    await tap(page.getByRole("link", { name: "ver guía", exact: true }));
    await expect(page.getByRole("heading", { name: "El talle que te queda bien", exact: true })).toBeVisible();
    mark("Recorré colecciones y guía de talles");
    await expect(page.getByRole("heading", { name: "Partes de arriba", exact: true })).toBeVisible();
    await hold(0.8);

    await goto("colecciones/");
    await expect(page.getByRole("heading", { name: "Tres formas de vestirse", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Lino de verano", exact: true })).toBeVisible();
    await hold(0.6);
    const noche = page.getByRole("heading", { name: "Noche simple", exact: true });
    await smoothScroll(await rel(noche, 170));
    await expect(noche).toBeVisible();
    await hold(1.6);
    // S10: el sello cierra el recorrido con las colecciones a la vista.
    await motion("confirm");
    // El cierre tapa la cola de la captura (modelo del piloto): hold final
    // adaptativo para cerrar en el largo objetivo con las colecciones a la
    // vista.
    await holdUntil(19.7);
  },
};
