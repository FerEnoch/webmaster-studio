/**
 * ESTÉTICA (LUMEN) — recorrido S7: tratamientos → yoga → antes/después.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida (nada de estados fabricados) y no se toca WhatsApp.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo (relativa a su
 *                               raíz: "" es el home, "estetica/" la página
 *                               de tratamientos; ojo, "/" iría al estudio)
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
 * Los medios de esta demo son remotos (hero de Mixkit, comparativa de
 * Unsplash): antes de begin() el recorrido hace una pasada de calentamiento
 * por el home para llevarlos al cache del navegador, así el film pinta
 * frames reales al cruzarlos. No fabrica ningún estado: solo visita.
 */

const AD_ISLAND = 'astro-island[component-url*="AntesDespues"]:not([ssr])';

export default {
  id: "estetica",
  basename: "estetica-recorrido",
  compositionId: "estetica-recorrido",
  filmTitle: "LUMEN · Recorrido",
  pill: "lumen.demo",
  deviceAria: "Demo del estudio de estética y yoga LUMEN en un navegador",
  closeSeconds: 2.5,
  // S8: el rango del piloto aprobado; el +4 s vive en los holds de contenido.
  filmRange: [18, 20],
  // S10: sello sobre la banda oscura encima de la comparativa, a la
  // izquierda del rótulo "DESPUÉS" (el lugar anterior lo pisaba).
  motion: {
    confirm: { x: 830, y: 135, diameter: 80, hold: 2.6 },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de LUMEN:
  // fondo noche cálido y acento rosa.
  palette: {
    ground: "#1C1518",
    panel: "#2B2426",
    bar: "#231C1F",
    screen: "#261E21",
    fg: "#F3EAE6",
    dim: "#AEA5A4",
    accent: "#E4A0AE",
    accentInk: "#170F12",
  },

  /**
   * Tres beats sobre la web real, con cortes de ruta entre escenas (S11):
   * 01 la grilla de seis tratamientos con precio final → 02 las cuatro clases
   * de yoga por resultado → 03 la comparativa antes/después del home,
   * arrastrada en cámara (con su aviso de simulación siempre visible).
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;
    const ad = page.locator("#antes-despues .wm-ad__frame");
    // El hero de la home es video real: no entra a cámara hasta que rueda.
    const heroRolling = () => page.waitForFunction(() => {
      const video = document.querySelector("[data-wm-hero] video");
      return Boolean(video && video.readyState >= 2 && video.currentTime > 0.25);
    }, undefined, { timeout: 10_000 });
    const comparisonLoaded = () => page.waitForFunction(() => {
      const img = document.querySelector(".wm-ad__img");
      return Boolean(img && img.complete && img.naturalWidth > 0);
    }, undefined, { timeout: 10_000 });

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // Los medios remotos de la home (video del hero, foto de la promesa y
    // foto de la comparativa) y la isla React entran al cache del navegador
    // en una pasada espejo de la del film. El tiempo antes de begin() no
    // cuenta para la película.
    await goto("");
    await heroRolling();
    const adAt = await scrollOffsetOf(ad, 140);
    await smoothScroll(adAt);
    await page.locator(AD_ISLAND).waitFor({ state: "attached" });
    await comparisonLoaded();

    // ── Beat 01 · Conocé los tratamientos y precios ──────────────────
    await goto("estetica/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Seis tratamientos, precios a la vista");
    begin();
    mark("Conocé los tratamientos y precios");
    await hold(0.8);

    const limpieza = page.getByRole("heading", { name: "Limpieza facial profunda" });
    const gridAt = await scrollOffsetOf(limpieza, 150);
    await smoothScroll(gridAt);
    await expect(limpieza).toBeVisible();
    await expect(page.getByText("$ 62.000", { exact: true })).toBeVisible();
    // Poster: la grilla de tratamientos con los precios a la vista.
    await poster();
    // S9: la grilla con precios se sostiene legible; S11: corte de ruta al
    // yoga desde el reposo, sin volver al header.
    await hold(1.6);
    await goto("yoga/");

    // ── Beat 02 · Explorá las clases de yoga ───────────────────────
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Clases por resultado, no por estilo");
    mark("Explorá las clases de yoga");
    await hold(0.4);

    const descanso = page.getByRole("heading", { name: "Descanso" });
    const clasesAt = await scrollOffsetOf(descanso, 150);
    await smoothScroll(clasesAt);
    await expect(descanso).toBeVisible();
    await hold(1.65);

    // ── Beat 03 · Compará el antes y el después ───────────────────
    // S11: corte de ruta a la home desde el reposo de las clases.
    await goto("");
    await expect(page.locator("[data-wm-hero]")).toBeVisible();
    await heroRolling();
    mark("Compará el antes y el después");

    // Vuelo real por la home hasta la comparativa pinned (isla incluida).
    const filmAdAt = await scrollOffsetOf(ad, 140);
    await smoothScroll(filmAdAt);
    await page.locator(AD_ISLAND).waitFor({ state: "attached" });
    await comparisonLoaded();

    // Press real sobre el tirador (registra el cue del ripple) y arrastre
    // continuo: revelar el "antes", sostenerlo y limpiar hacia el
    // "después", con el aviso de simulación siempre en cámara.
    await tap(page.locator("#antes-despues .wm-ad__btn"));
    await hold(0.5);
    const box = await ad.boundingBox();
    const y = box.y + box.height / 2;
    const at = (fraction) => box.x + box.width * fraction;
    await page.mouse.move(at(0.42), y, { steps: 4 });
    await page.mouse.down();
    for (let step = 1; step <= 6; step += 1) {
      await page.mouse.move(at(0.42 + (0.86 - 0.42) * (step / 6)), y);
      await hold(0.15);
    }
    await hold(0.9);
    for (let step = 1; step <= 7; step += 1) {
      await page.mouse.move(at(0.86 - (0.86 - 0.16) * (step / 7)), y);
      await hold(0.15);
    }
    await page.mouse.up();
    await hold(1.2);
    // S10: el sello confirma la comparativa ya descansada en el "después"
    // (los dwells del arrastre corren el cue al final del beat, sin cola
    // congelada detrás).
    await motion("confirm");
    // El cierre tapa la cola de la captura (modelo del piloto): hold final
    // adaptativo para cerrar en el largo objetivo con la comparativa
    // descansada en el "después".
    await holdUntil(19.7);
  },
};
