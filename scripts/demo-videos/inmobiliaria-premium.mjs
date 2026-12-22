/**
 * INMOBILIARIA PREMIUM (ESTUDIO REAL STATE) — recorrido S13: tour
 * fotográfico → asoleamiento 3D → simuladores/tasación → favoritos.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida (nada de estados fabricados) y todo queda dentro de
 * la ficha de Casa Laguna (`/propiedades/casa-laguna-nordelta/`), la única
 * propiedad con las cuatro experiencias premium: el recorrido fotográfico de
 * cinco paradas, el lote solar con maqueta 3D WebGL, los tres simuladores
 * locales y el corazón de favoritos. No hay envíos: la reserva es la
 * simulación local de la propia demo ("Listo: tu visita simulada quedó para
 * el Sábado a las 11:00. No agendamos nada real ni pedimos tus datos.") y
 * el favorito queda en localStorage del navegador de la sesión. Nunca se
 * toca WhatsApp ni ningún envío.
 *
 * MOVIMIENTO REDUCIDO, DE PUNTA A PUNTA (regla del piloto: "Grabá con
 * reducedMotion: reduce"): todo el film se graba con `reducedMotion:
 * reduce`. Bajo esa preferencia la propia demo deshabilita el "Modo guiado"
 * del recorrido ("No disponible con movimiento reducido.") y suprime las
 * transiciones de foto y canvas (`@media (prefers-reduced-motion: reduce)`,
 * verificado en la demo servida): el film muestra exactamente esa experiencia
 * pública — paradas elegidas a mano, sin autoplay — y la maqueta 3D real de
 * WebGL, que bajo movimiento reducido pinta sus frames a demanda (un frame
 * por interacción) en lugar de animar.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo (relativa a su
 *                               raíz: "" es el home, "propiedades/<slug>" una
 *                               ficha)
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
 * Calentamiento pre-film (gratis, antes de begin): las fotos del recorrido
 * (1600w del visor y 480w del storyboard), la maqueta 3D (módulo dinámico +
 * primer frame renderizado) y las islas React de la ficha entran al cache del
 * navegador con una pasada espejo que clickea las cinco paradas y vuelve a
 * Llegada, espera el "Maqueta 3D" habilitado y deja el plano 2D a la vista
 * (el film prende la maqueta con su tap real). La película arranca en la
 * sección Recorrido con la foto de Llegada pintada: nada de swap tipográfico
 * ni de canvas negro en el frame 0.
 */

const FICHA = "propiedades/casa-laguna-nordelta/";
const ROOM_ISLAND = 'astro-island[component-url*="RoomTour"]:not([ssr])';
const SOLAR_ISLAND = 'astro-island[component-url*="SolarLot"]:not([ssr])';
const SIM_ISLAND = 'astro-island[component-url*="Simulators"]:not([ssr])';

export default {
  id: "inmobiliaria-premium",
  basename: "inmobiliaria-premium-recorrido",
  compositionId: "inmobiliaria-premium-recorrido",
  filmTitle: "ESTUDIO REAL STATE · Recorrido",
  pill: "realstate.demo",
  deviceAria: "Demo de la inmobiliaria premium Estudio Real State en un navegador",
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // Portada WebGL/foto densa: q60 la lleva de ~180 KB a ~100 KB y el par
  // entra en 2 MB; en la card se muestra reducida, sin pérdida visible.
  posterQuality: 55,
  // S10: sello bajo la fila de simuladores, en el hueco inferior derecho;
  // las tres tarjetas y su aviso de demo quedan intactos.
  motion: {
    confirm: { x: 980, y: 620, diameter: 100, hold: 2.6 },
  },
  // Linaje del piloto (browser-device-stage) con la paleta editorial de la
  // demo: marfil/arena con tinta y acento latón de Estudio Real State
  // (patrón claro del linaje, como locales catálogo).
  palette: {
    ground: "#e7e1d5",
    panel: "#faf8f2",
    bar: "#f0ede3",
    screen: "#f4f1ea",
    fg: "#14130f",
    dim: "#7a7466",
    accent: "#a8834b",
    accentInk: "#ffffff",
  },

  /**
   * Cuatro beats de S13, todos sobre la web real. La película arranca en la
   * sección Recorrido de la ficha de Casa Laguna (la pasada de calentamiento
   * dejó hidratada la isla y pintada la foto de Llegada): 01 el tour
   * fotográfico avanzando parada por parada con taps reales en "Siguiente"
   * — Llegada → Living → Cocina → Galería y pileta, la foto de pileta queda
   * de poster — 02 el asoleamiento 3D: el plano 2D con su norte a la vista
   * cede el paso a la maqueta WebGL con un tap en "Maqueta 3D" y el sol
   * cambia de estación con un tap en "Verano" → 03 los simuladores: las
   * tres tarjetas locales (valuación "Estimación sintética: USD 906.240
   * para 320 m²", cuota "USD 3.981/mes") y el tap en "Simular reserva" que
   * completa el flujo de visita hasta "Listo:" → 04 el corazón de favoritos
   * al vuelo a la ficha: "Guardar Casa Laguna en favoritos" queda lleno de
   * latón junto a "Guardado solo en este navegador", el estado final que
   * descansa hasta el cierre.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;
    const tour = page.locator(ROOM_ISLAND);
    const solar = page.locator(SOLAR_ISLAND);
    const simulators = page.locator(SIM_ISLAND);
    const tourHeading = page.getByRole("heading", { name: "Recorrido fotográfico", exact: true });
    const solarSheet = page.locator(".solar-lot__sheet");
    const simHeading = page.getByRole("heading", { name: "Información económica", exact: true });
    const heart = page.locator("#ficha").getByRole("button", { name: "Guardar Casa Laguna en favoritos" });
    // Distancia firmada (rueda) para dejar a `locator` a `top` px del viewport.
    const framingDelta = async (locator, top) => {
      const target = await scrollOffsetOf(locator, top);
      const current = await page.evaluate(() => window.scrollY);
      return target - current;
    };
    const tourPhotoPainted = (room) => page.waitForFunction(
      (id) => {
        const img = document.querySelector("[data-tour-photo]");
        return Boolean(img && img.dataset.tourPhoto === id && img.complete && img.naturalWidth > 0);
      }, room, { timeout: 15_000 });
    const threeDReady = () => page.waitForFunction(() => {
      const button = [...document.querySelectorAll("[data-solar-scene] button")]
        .find((b) => b.textContent.trim() === "Maqueta 3D");
      return Boolean(button && !button.disabled);
    }, undefined, { timeout: 20_000 });

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // Una sola ficha concentra las cuatro experiencias premium; el espejo
    // pre-film deja listas sus superficies: islas hidratadas, las cinco
    // fotos del recorrido (visor 1600w + thumbnails del storyboard), la
    // maqueta 3D compilada con su primer frame renderizado y el plano 2D
    // quedando a la vista (el film prende la maqueta en cámara).
    await goto(FICHA);
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await tour.waitFor({ state: "attached" });
    await solar.waitFor({ state: "attached" });
    await simulators.waitFor({ state: "attached" });
    await smoothScroll(await framingDelta(tourHeading, 138));
    await tourPhotoPainted("llegada");
    // Barrido del storyboard: las cinco paradas clickeadas y vuelta a
    // Llegada cargan todas las fotos del visor y los thumbnails lazy.
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".room-tour__stop img")]
        .every((img) => img.complete && img.naturalWidth > 0), undefined, { timeout: 15_000 });
    for (const stop of ["living", "cocina", "galeria", "atardecer", "llegada"]) {
      await page.locator(`[data-tour-room="${stop}"]`).click();
      await tourPhotoPainted(stop);
    }
    // Maqueta 3D: el módulo dinámico se carga al intersectar; esperamos el
    // botón habilitado (onReady: primer render WebGL exitoso) y dejamos el
    // plano 2D cubriendo la maqueta.
    await smoothScroll(await framingDelta(solarSheet, 138));
    await threeDReady();
    await page.getByRole("button", { name: "Plano 2D", exact: true }).click();
    await expect(page.locator(".solar-lot__viewport canvas")).toBeHidden();
    // Simuladores: hidratados desde la carga (client:load); pasada espejo.
    await smoothScroll(await framingDelta(simHeading, 138));
    await expect(page.getByText("Estimación sintética: USD 906.240 para 320 m²")).toBeVisible();
    // Vuelta al encuadre de apertura del film: la sección Recorrido.
    await smoothScroll(await framingDelta(tourHeading, 138));
    await tourPhotoPainted("llegada");
    await page.waitForFunction(() => document.fonts.status === "loaded");
    // S11: el corazón vive arriba de la ficha; el film lo toma primero
    // (encuadre gratis antes de begin) y después solo baja: tour → 3D →
    // simuladores. Nunca vuelve arriba en cámara.
    await smoothScroll(await framingDelta(page.locator("#ficha"), 100));

    // ── Beat 01 · Guardá tus favoritos ───────────────────────────
    begin();
    mark("Guardá tus favoritos");
    await hold(0.8);
    await tap(heart);
    // El corazón cambia de nombre al togglear ("Quitar Casa Laguna de
    // favoritos"): el assert usa el slug estable, no el nombre accesible.
    await expect(page.locator('#ficha [data-favorite-slug="casa-laguna-nordelta"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Guardado solo en este navegador")).toBeVisible();
    await hold(1.3);

    // ── Beat 02 · Recorré el tour fotográfico ───────────────────────
    mark("Recorré el tour fotográfico");
    await smoothScroll(await framingDelta(tourHeading, 138));
    await hold(0.4);
    const caption = page.locator("[data-tour-counter]");
    // Tres taps reales en "Siguiente": Llegada → Living → Cocina → la
    // galería con pileta, el stop más editorial de la casa.
    await tap(page.getByRole("button", { name: "Siguiente: Living", exact: true }));
    await expect(caption).toContainText("Living");
    await hold(0.4);
    await tap(page.getByRole("button", { name: "Siguiente: Cocina", exact: true }));
    await expect(caption).toContainText("Cocina");
    await hold(0.4);
    await tap(page.getByRole("button", { name: "Siguiente: Galería y pileta", exact: true }));
    await expect(caption).toContainText("Galería y pileta");
    await hold(0.5);
    // Poster: el visor con la foto de la pileta, el caption y el storyboard
    // asomando abajo, nunca frame negro.
    await poster();
    await hold(0.8);

    // ── Beat 03 · Mirá el asoleamiento en 3D (wow S7) ───────────
    // Beat estrella del premium: el plano cede paso a la maqueta WebGL.
    mark("Mirá el asoleamiento en 3D", { wow: true });
    await smoothScroll(await framingDelta(solarSheet, 138));
    await hold(0.5);
    // El plano 2D (norte arriba, medidas y sol) cede el paso a la maqueta
    // WebGL con el tap real en "Maqueta 3D": canvas visible y renderizando.
    await tap(page.getByRole("button", { name: "Maqueta 3D", exact: true }));
    await expect(page.locator(".solar-lot__viewport canvas")).toBeVisible();
    await hold(0.5);
    // El sol cambia de estación en la maqueta: sombra de invierno → verano.
    const verano = page.getByRole("button", { name: "Verano", exact: true });
    await tap(verano);
    await expect(verano).toHaveAttribute("aria-pressed", "true");
    await hold(0.5);

    // ── Beat 04 · Probá los simuladores ───────────────────────────
    mark("Probá los simuladores");
    await smoothScroll(await framingDelta(simHeading, 138));
    await hold(0.4);
    // Encuadre de los dos simuladores y del resumen de visita, ahora independiente.
    await smoothScroll(await framingDelta(page.locator("[data-simulator-visita]"), 148));
    await tap(page.getByRole("button", { name: "Simular reserva", exact: true }));
    await expect(page.locator("[data-visita-resultado]")).toContainText("Listo:");
    await expect(page.getByText("No agendamos nada real ni pedimos tus datos.")).toBeVisible();
    await hold(1.2);
    // S10: el sello cierra con el resultado de la visita y su aviso de demo.
    await motion("confirm");
    // El resultado descansa legible hasta que el cierre lo tape.
    // 19,6 s de reloj real: el screencast de Playwright comprime el tiempo
    // bajo carga WebGL (~5%), así el film probeado cae ~18,7 s (gate 18–20)
    // y el sello conserva ventana; la cola estática comprime mejor que el
    // metraje 3D y deja margen real bajo 2 MB con CRF 26 y portada q55.
    await holdUntil(19.6);
  },
};
