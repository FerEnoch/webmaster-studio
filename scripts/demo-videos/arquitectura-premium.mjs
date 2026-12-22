/**
 * ARQUITECTURA PREMIUM (ESTUDIO VETA) — recorrido S14: 3D interactivo →
 * cotización dinámica → visita simulada.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida con las preferencias de la maqueta, sin solicitar
 * datos personales: el cotizador es la simulación de la propia
 * demo (pase "RESERVADO" en pantalla, "Demo: no se envían datos ni se cobra
 * nada.") y jamás se toca un CTA de WhatsApp ni ningún envío externo.
 *
 * MOVIMIENTO REDUCIDO, DE PUNTA A PUNTA (regla del piloto: "Grabá con
 * reducedMotion: reduce"): todo el film se graba con `reducedMotion:
 * reduce`. Bajo esa preferencia el héroe 3D de la demo (Three.js diferido en
 * un solo canvas) pinta por demanda en lugar de animar: cada cambio de etapa
 * es un snap instantáneo (`setThreeStage(id, instant)`) y la cámara solo se
 * mueve cuando la mano la mueve — el drag real del film orbita el modelo y
 * cada pointermove repinta el WebGL, la única motion del film y 100%
 * controlada por el usuario, sin rAF perpetuo. Nada de emulación de
 * preferencia ni de estados forzados: la cámara del film muestra esa
 * experiencia pública exacta.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo (relativa a su
 *                               raíz: "" es el home, "cotizar/" el paso a
 *                               paso)
 *   ctx.begin()               — arranca la película (llamar una sola vez,
 *                               cuando la primera escena está lista en cámara)
 *   ctx.mark(label[, {wow}])  — límite de beat (rótulo 01/02/03...);
 *                               {wow: true} marca el beat estrella (S7)
 *   ctx.tap(locator)          — mueve, posa, registra el cue del ripple y clickea
 *   ctx.poster()              — screenshot del frame representativo (una vez)
 *   ctx.hold(s) / ctx.expect  — pausa y aserciones de Playwright
 *
 * Calentamiento pre-film (gratis, antes de begin): el héroe 3D monta por
 * IntersectionObserver al cargar; esperamos su señal propia (`data-veta-ready`,
 * tras el primer render WebGL exitoso) con el canvas visible y los controles
 * hidratados a la vista ("Scroll: cambiá de etapa · Arrastrá hacia los lados
 * para girar."), y las fuentes listas. La película arranca entonces en la
 * etapa Plano ya pintada: nada de swap tipográfico ni de poster SVG en el
 * frame 0. El cotizador (`/cotizar/`) se visita en el propio film con el CTA
 * real del héroe y su isla React (`client:visible`) hidrata al llegar, así
 * que no hay nada que pre-calentar ahí.
 */

const HERO_READY = '[data-veta-hero][data-veta-ready="true"]';
const COTIZAR_ISLAND = 'astro-island[component-url*="Cotizador"]:not([ssr])';

export default {
  id: "arquitectura-premium",
  basename: "arquitectura-premium-recorrido",
  compositionId: "arquitectura-premium-recorrido",
  filmTitle: "ESTUDIO VETA · Recorrido",
  pill: "estudioveta.demo",
  deviceAria: "Demo de la edición premium de arquitectura ESTUDIO VETA en un navegador",
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // S10: sello en el callejón entre el pase (izquierda) y el resumen
  // (derecha); sin línea para no salir de la franja visible.
  motion: {
    confirm: { x: 675, y: 600, diameter: 100, hold: 2.6 },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la demo: el
  // cálido casi negro de VETA (#14110d) con tinta marfil (#efe9dc) y acento
  // latón (#d9a441), los mismos valores que publica el catálogo.
  palette: {
    ground: "#14110d",
    panel: "#241f16",
    bar: "#1d1912",
    screen: "#1a1510",
    fg: "#efe9dc",
    dim: "#a99f8d",
    accent: "#d9a441",
    accentInk: "#14110d",
  },

  /**
   * Tres beats de S14, todos sobre la web real. La película arranca en el
   * héroe del home con la maqueta 3D WebGL de la casa patio en etapa Plano
   * ya pintada (calentamiento previo): 01 el 3D interactivo — taps reales en
   * las etapas "Volumen" y "Entrega" (el muro se levanta, la casa se termina
   * con su ventanal cálido) y un drag real que orbita la cámara, la única
   * motion del film, repintando WebGL frame a frame; el chip "Patio" marca
   * su huella en la maqueta con el filete de latón y su precio orientativo
   * ("US$ 52.920") en la ficha — el poster se toma acá: la casa terminada
   * orbitada con el patio marcado, nunca frame negro — 02 la cotización
   * dinámica: el CTA real del héroe ("Cotizar mi proyecto") navega al paso a
   * paso, "Proyecto completo" preseleccionado ("desde $ 2.150.000"),
   * preferencias de la maqueta y las bandas de escala con
   * el honorario en vivo: "80 a 150 m²" → Resumen "$ 2.850.000", "150 a 300
   * m²" → "$ 4.200.000" + seña "$ 840.000", el número se mueve con cada tap
   * — 03 la visita simulada: la franja "Miércoles 25" de la agenda y "Tu
   * pase" completan el flujo local: "Listo", ticket "Pase de visita" con
   * sello RESERVADO y código EV-xxxxx, "Reservado (demo)" en el Resumen y el
   * aviso "Demo: no se envían datos ni se cobra nada." a la vista, el estado
   * final que descansa hasta el cierre.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, motion } = ctx;
    const status = page.locator("[data-veta-status]");
    const canvas = page.locator("[data-veta-canvas]");
    const controls = page.locator("[data-veta-controls]");

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // El film no scrollea: el héroe (etapas, controles, chips y ficha)
    // entra entero en el viewport 1152x720 y la isla del cotizador hidrata
    // al llegar. Solo hay que esperar la señal de la propia demo: 3D
    // montado con su primer render WebGL (data-veta-ready) y controles a la
    // vista, con las fuentes pintadas.
    await goto("");
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await page.waitForFunction(() => Boolean(document.querySelector('[data-veta-hero][data-veta-ready="true"]')),
      undefined, { timeout: 20_000 });
    await expect(canvas).toBeVisible();
    await expect(controls).toBeVisible();
    await expect(status).toHaveText("Etapa 1 de 4 · Plano");

    // ── Beat 01 · Navegá el modelo 3D interactivo (wow S7) ──────
    // Beat estrella del premium: la maqueta WebGL que se navega y orbita.
    begin();
    mark("Navegá el modelo 3D interactivo", { wow: true });
    await hold(0.8);
    // Taps reales en las etapas: la maqueta se levanta y se termina. Bajo
    // movimiento reducido cada etapa es un snap instantáneo que repinta.
    await tap(page.getByRole("button", { name: "Volumen", exact: true }));
    await expect(status).toHaveText("Etapa 2 de 4 · Volumen");
    await hold(0.6);
    await tap(page.getByRole("button", { name: "Entrega", exact: true }));
    await expect(status).toHaveText("Etapa 4 de 4 · Entrega");
    await hold(0.9);
    // Drag real sobre el canvas: la cámara orbita la casa terminada y cada
    // pointermove repinta el WebGL. Motion manual, no animación de la demo.
    const shot = await canvas.boundingBox();
    const startX = shot.x + shot.width * 0.62;
    const startY = shot.y + shot.height * 0.55;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    for (let i = 1; i <= 5; i += 1) {
      await page.mouse.move(startX + i * 36, startY, { steps: 2 });
      await hold(0.09);
    }
    await page.mouse.up();
    await hold(0.4);
    // El chip del ambiente marca su huella en la maqueta (filete de latón
    // en el 3D) y su precio orientativo en la ficha, la otra vista de la
    // misma selección.
    const patio = page.locator('[data-veta-room-btn="patio"]');
    await tap(patio);
    await expect(patio).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-veta-room-info="patio"]')).toContainText("US$ 52.920 orientativo");
    await expect(page.locator('[data-vt-plan="patio"]')).toHaveAttribute("aria-current", "true");
    // Poster: la casa terminada, orbitada, con el patio marcado y su precio
    // a la vista, nunca frame negro.
    await poster();
    await hold(1.3);

    // ── Beat 02 · Probá la cotización dinámica ────────────────────
    mark("Probá la cotización dinámica");
    // El CTA del propio héroe navega al paso a paso; la isla React hidrata
    // al llegar (client:visible) sin scroll.
    await tap(page.getByRole("link", { name: "Cotizar mi proyecto", exact: true }));
    await page.waitForURL(/\/cotizar\/$/);
    await page.waitForFunction(() => document.fonts.status === "loaded");
    const quote = page.locator(COTIZAR_ISLAND);
    await quote.waitFor({ state: "attached" });
    await expect(quote.getByText("1 · Tipo de trabajo")).toBeVisible();
    // Paso 1: el encargo más pedido ya preseleccionado, con su honorario de
    // referencia a la vista. Comprobar el traspaso local sin pedir datos.
    const proyecto = quote.locator("button.vt-quote__option").filter({ hasText: "Proyecto completo" });
    await expect(proyecto).toHaveAttribute("aria-pressed", "true");
    await expect(proyecto).toContainText("desde $ 2.150.000");
    await hold(0.5);
    await expect(quote.locator("input, textarea")).toHaveCount(0);
    const referencia = quote.getByRole("button", { name: /Casa Patio · Patio/ });
    await tap(referencia);
    await expect(referencia).toHaveAttribute("aria-expanded", "true");
    await expect(quote.getByText("Revoque mineral")).toBeVisible();
    await tap(quote.getByRole("button", { name: "Escala", exact: true }));
    await expect(quote.getByText("2 · Escala")).toBeVisible();
    await hold(0.5);
    // Paso 2: cada banda de escala publica su honorario en vivo y el tap
    // mueve el Resumen al instante — la cotización es dinámica, no fija.
    const bandaA2 = quote.locator("button.vt-quote__option").filter({ hasText: "80 a 150 m²" });
    const bandaA3 = quote.locator("button.vt-quote__option").filter({ hasText: "150 a 300 m²" });
    await expect(bandaA2).toContainText("desde $ 2.850.000");
    await expect(bandaA3).toContainText("desde $ 4.200.000");
    await tap(bandaA2);
    await expect(quote.locator(".vt-quote__summary")).toContainText("$ 2.850.000");
    await hold(0.6);
    await tap(bandaA3);
    await expect(quote.locator(".vt-quote__summary")).toContainText("$ 4.200.000");
    await expect(quote.locator(".vt-quote__summary")).toContainText("$ 840.000");
    await hold(0.9);

    // ── Beat 03 · Agendá la visita simulada ───────────────────────
    mark("Agendá la visita simulada");
    // Paso 3: la agenda de visitas al sitio; una franja elegida con tap real.
    await tap(quote.getByRole("button", { name: "Visita", exact: true }));
    await expect(quote.getByText("3 · Visita")).toBeVisible();
    await hold(0.4);
    const miercoles = quote.locator("button.vt-quote__option").filter({ hasText: "Miércoles 25" });
    await tap(miercoles);
    await expect(miercoles).toHaveAttribute("aria-pressed", "true");
    await hold(0.4);
    // Paso 4: la simulación local de la propia demo — "Listo", el pase
    // "RESERVADO" con su código y el aviso de demo. Nada se envía: los CTAs
    // de WhatsApp quedan intactos.
    await tap(quote.getByRole("button", { name: "Tu pase", exact: true }));
    await expect(quote.getByText("Listo", { exact: true })).toBeVisible();
    await expect(quote.getByText("Pase de visita", { exact: true })).toBeVisible();
    await expect(quote.locator(".wm-ticket-stamp")).toContainText("RESERVADO");
    await expect(quote.getByText(/^EV-\d{5}$/).first()).toBeVisible();
    await expect(quote.locator(".vt-quote__summary")).toContainText("Reservado (demo)");
    await expect(page.getByText("Demo: no se envían datos ni se cobra nada.").first()).toBeVisible();
    // S10: el sello entra apenas confirma el pase; el reposo lo acompaña
    // hasta el cierre (la carga real no debe empujarlo contra el cierre).
    await motion("confirm");
    await hold(0.6);
    // El pase descansando a la vista hasta que el cierre lo tape (modelo
    // del piloto): hold final adaptativo para cerrar en el largo objetivo.
    await holdUntil(19.7);
  },
};
