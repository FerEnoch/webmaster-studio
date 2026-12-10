/**
 * LAVADERO PREMIUM (GLOSS & GLASS) — recorrido S12: cotización por tamaño →
 * entrada con desplazamiento → reserva.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida (nada de estados fabricados): la cotización se
 * arma de verdad en el configurador de /servicios/ (tamaño Camioneta o SUV,
 * el resumen pegado recalcula total y seña en vivo), la entrada se recorre
 * con scroll real por las tres escenas del home (`#tour`: "Entrás, se
 * transforma, descontracturás") y la reserva completa los cuatro pasos de
 * /reservar/ hasta el pase "RESERVADO" con su código GG, con datos de
 * prueba dummy que nunca salen de la sesión local: no se toca WhatsApp ni
 * ningún envío.
 *
 * MOVIMIENTO REDUCIDO, DE PUNTA A PUNTA (regla del piloto: "Grabá con
 * reducedMotion: reduce"): todo el film se graba con `reducedMotion:
 * reduce`, sin emulación de preferencia en ningún beat. Bajo esa
 * preferencia la propia demo publica la entrada como tríptico escalonado
 * de tarjetas `relative` — su CSS suprime el pinneo sticky
 * (`@media (prefers-reduced-motion: reduce){ .gg-tour-card{ position:
 * relative; top: auto } }`, verificado en la demo servida) — y su fondo
 * WebGL pinta un solo frame estático. El beat de la entrada filma
 * exactamente esa entrada pública de movimiento reducido: un descenso
 * legible con rueda real por las tres escenas (Llegás / Se transforma /
 * Descontracturás) mientras el tríptico escalonado cruza la cámara. Nada
 * de estados forzados ni de claims de movimiento sticky o WebGL.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo (relativa a su
 *                               raíz: "" es el home, "servicios/" el
 *                               configurador, "reservar/" la reserva)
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
 */

export default {
  id: "lavadero-premium",
  basename: "lavadero-premium-recorrido",
  compositionId: "lavadero-premium-recorrido",
  filmTitle: "Gloss & Glass · Recorrido",
  pill: "glossglass.demo",
  deviceAria: "Demo del lavadero premium GLOSS & GLASS en un navegador",
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // S10: sello abajo a la derecha, fuera de la columna del ticket y del
  // flotante de WhatsApp; sin línea para no salir de la franja visible.
  motion: {
    confirm: { x: 1000, y: 620, diameter: 100, hold: 2.6 },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la demo: el
  // showroom de GLOSS & GLASS es noche cálida (#101114) con acento cobre.
  palette: {
    ground: "#0a0b0e",
    panel: "#16171c",
    bar: "#101114",
    screen: "#101114",
    fg: "#f2ede5",
    dim: "#9c9488",
    accent: "#d08a3e",
    accentInk: "#14100a",
  },

  /**
   * Tres beats sobre la web real: 01 la cotización por tamaño en el
   * configurador de /servicios/ (tap real en "Camioneta o SUV": el resumen
   * pegado recalcula total y seña en vivo) → 02 la entrada con
   * desplazamiento: corte al home y descenso legible con rueda real por
   * las tres escenas del recorrido, tal como la demo las publica bajo
   * movimiento reducido (ver arriba) → 03 la reserva simulada de
   * /reservar/ en sus cuatro pasos reales hasta el pase "RESERVADO", sin
   * tocar WhatsApp.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;
    const fontsLoaded = () => page.waitForFunction(() => document.fonts.status === "loaded",
      undefined, { timeout: 15_000 });

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // Fuentes remotas (Bodoni/Archivo) e islas: una pasada por servicios
    // (isla Configurador) y reservar (isla LavadoBooking) deja el JS de las
    // islas en cache; en el home, un barrido entero lleva las fotos del
    // recorrido (túnel, técnico, brindis) al cache del navegador para que
    // la entrada pinte frames reales al cruzarla. El tiempo antes de
    // begin() no cuenta para la película.
    await goto("servicios/");
    await fontsLoaded();
    await smoothScroll(1200);
    await page.locator('astro-island[component-url*="Configurador"]:not([ssr])')
      .waitFor({ state: "attached" });
    await goto("reservar/");
    await page.locator('astro-island[component-url*="LavadoBooking"]:not([ssr])')
      .waitFor({ state: "attached" });
    await goto("");
    await fontsLoaded();
    const bottom = await page.evaluate(() =>
      document.documentElement.scrollHeight - window.innerHeight);
    await smoothScroll(Math.round(bottom / 12) * 12);
    await page.waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      undefined, { timeout: 15_000 });

    // ── Beat 01 · Cotizá en vivo por tamaño ────────────────────────
    // Primera escena lista en cámara: el configurador de /servicios/ con
    // las fuentes pintadas, "Armá tu tratamiento" y el paso "01 · Tu
    // vehículo" a la vista, con el resumen "Tu tratamiento" pegado a la
    // derecha. La isla se hidrata al entrar en viewport: posicionarse ya
    // es calentarla.
    await goto("servicios/");
    await fontsLoaded();
    const configurador = page.locator(".gg-configurator");
    const fieldsetAt = Math.round((await scrollOffsetOf(page.locator(".gg-fieldset").first(), 120)) / 4) * 4;
    await smoothScroll(fieldsetAt);
    await page.locator('astro-island[component-url*="Configurador"]:not([ssr])')
      .waitFor({ state: "attached" });
    await expect(configurador.locator(".gg-fieldset legend").first()).toContainText("Tu vehículo");
    begin();
    mark("Cotizá en vivo por tamaño");
    await hold(0.8);

    // Tamaño real "Camioneta o SUV": el resumen pegado recalcula en vivo el
    // precio base, el total y la seña del 20%, y los niveles del paso 02
    // vuelven a publicar sus precios para el tamaño elegido.
    await tap(configurador.locator('label:has(input[value="camioneta"])'));
    const summary = configurador.locator(".gg-summary");
    await expect(summary.locator(".gg-breakdown dt").first()).toContainText("Camioneta o SUV");
    await expect(summary.locator(".gg-total dd")).toContainText("$ 44.900");
    await expect(summary.locator(".gg-deposit dd")).toContainText("$ 9.000");
    await hold(0.5);
    // Poster: el configurador cotizando — "01 · Tu vehículo" con la
    // Camioneta elegida, los tres niveles con sus precios por tamaño y el
    // resumen con total y seña, nunca frame negro.
    await poster();
    await hold(1.3);

    // ── Beat 02 · Recorré la entrada interactiva (wow S7) ───────
    // Corte a la portada (el header del kit queda escondido por el scroll
    // del configurador: es fijo y se repliega al bajar, así que el film
    // corta directo, como las otras demos del linaje): el home abre con
    // "El auto impecable. Vos, en la barra." y la luz de showroom en su
    // frame estático de movimiento reducido.
    await goto("");
    await fontsLoaded();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Vos, en la barra.");
    // Beat estrella del premium: la entrada que se recorre con scroll.
    mark("Recorré la entrada interactiva", { wow: true });
    await hold(0.6);

    // Todo el film es `reducedMotion: reduce` (regla del piloto): bajo esa
    // preferencia la propia demo publica la entrada como tríptico
    // escalonado de tarjetas relative (sin pinneo) y su fondo WebGL pinta
    // un solo frame estático. Burst real de rueda hasta el encabezado del
    // recorrido y descenso legible: las tres escenas (Llegás / Se
    // transforma / Descontracturás) cruzan la cámara a ritmo de lectura.
    const tour = page.getByRole("heading", { name: "Entrás, se transforma, descontracturás" });
    const tourAt = Math.round((await scrollOffsetOf(tour, 480)) / 8) * 8;
    await smoothScroll(tourAt);
    await hold(0.5);
    await smoothScroll(240, { settle: 0 });
    await hold(0.3);
    await smoothScroll(240, { settle: 0 });
    await hold(0.3);
    await smoothScroll(240, { settle: 0 });
    await hold(0.3);
    await smoothScroll(180, { settle: 0 });
    await hold(0.6);

    // ── Beat 03 · Probá la reserva simulada ──────────────────────
    await goto("reservar/");
    const island = page.locator('astro-island[component-url*="LavadoBooking"]:not([ssr])');
    await island.waitFor({ state: "attached" });
    const booking = page.locator("#reserva");
    await booking.locator(".gg-booking-shell").scrollIntoViewIfNeeded();
    mark("Probá la reserva simulada");
    await hold(0.4);

    // Paso 1 → 2: la misma camioneta del configurador; el total se
    // recalcula con el nivel Gloss Integral por defecto.
    await tap(booking.locator('label:has(input[value="camioneta"])'));
    await tap(booking.getByRole("button", { name: "Elegir el lavado", exact: true }));
    await expect(booking.getByText("Total del lavado", { exact: true })).toBeVisible();
    await hold(0.5);

    // Paso 2 → 3: turno (datos de prueba dummy, locales a esta sesión).
    await tap(booking.getByRole("button", { name: "Elegir el turno", exact: true }));
    await tap(booking.getByRole("button", { name: /Jueves 20 11:30/ }));
    await hold(0.5);
    await smoothScroll(320, { settle: 0 });
    await booking.getByPlaceholder("Ana Gomez").pressSequentially("Ana Gomez", { delay: 15 });
    await booking.getByPlaceholder("11 1234 5678").pressSequentially("11 1234 5678", { delay: 15 });
    await booking.getByPlaceholder("AB 123 CD").pressSequentially("AB 123 CD", { delay: 15 });
    await expect(booking.getByText("Seña (20%)", { exact: true })).toBeVisible();
    await hold(0.5);

    // Paso 4: el pase simulado, sin tocar WhatsApp. El cierre tapa la cola
    // de la captura (modelo del piloto): hold final adaptativo para cerrar
    // en el largo objetivo con el pase a la vista.
    await tap(booking.getByRole("button", { name: "Confirmar y ver mi pase", exact: true }));
    await expect(booking.getByText("Reservado (demo)", { exact: true })).toBeVisible();
    await expect(booking.locator(".wm-ticket")).toContainText(/GG-\d{5}/);
    // S10: el sello entra apenas confirma el pase (la carga real de la
    // sesión no debe empujarlo contra el cierre); el reposo lo acompaña.
    await motion("confirm");
    await hold(0.6);
    await holdUntil(19.7);
  },
};
