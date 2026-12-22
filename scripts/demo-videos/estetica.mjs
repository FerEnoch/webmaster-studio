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
 * Antes de begin() se comprueban la escultura o su render estático
 * y las dos capas de la fotografía local durante una visita real.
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
   * 01 el catálogo de seis tratamientos con precio final → 02 las cuatro clases
   * de yoga con horarios → 03 la comparativa antes/después del home,
   * arrastrada en cámara (con su aviso de simulación siempre visible).
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;
    const ad = page.locator("#antes-despues .wm-ad__frame");
    const sculptureReady = async () => {
      const art = page.locator("[data-wm-hero] .sculpture");
      await expect(art).toBeInViewport();
      await page.waitForFunction(() => {
        const sculpture = document.querySelector("[data-wm-hero] .sculpture");
        const poster = sculpture?.querySelector("img");
        const canvas = sculpture?.querySelector("canvas");
        if (!poster?.complete || !poster.naturalWidth || !poster.getBoundingClientRect().width) return false;
        if (sculpture.dataset.render === "poster") return getComputedStyle(poster).opacity === "1";
        return sculpture.dataset.render === "glass" && canvas?.width > 0 && canvas.height > 0 &&
          getComputedStyle(canvas).opacity === "1" && canvas.getContext("webgl2")?.isContextLost() === false;
      }, undefined, { timeout: 10_000 });
    };
    const comparisonLoaded = () => page.waitForFunction(() => {
      const photos = [...document.querySelectorAll(".wm-ad__img")];
      return photos.length === 2 && photos.every(img => img.complete && img.naturalWidth > 0);
    }, undefined, { timeout: 10_000 });

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // Los medios de portada y la isla React entran al cache del navegador
    // en una pasada espejo de la del film. El tiempo antes de begin() no
    // cuenta para la película.
    await goto("");
    await sculptureReady();
    const adAt = await scrollOffsetOf(ad, 140);
    await smoothScroll(adAt);
    await page.locator(AD_ISLAND).waitFor({ state: "attached" });
    await comparisonLoaded();

    // ── Beat 01 · Conocé los tratamientos y precios ──────────────────
    await goto("estetica/");
    await expect(page.getByRole("heading", { level: 1, name: "Tratamientos de estética" })).toBeVisible();
    begin();
    mark("Conocé los tratamientos y precios");
    await hold(0.8);

    const limpieza = page.getByRole("heading", { name: "Limpieza facial profunda" });
    const gridAt = await scrollOffsetOf(limpieza, 150);
    await smoothScroll(gridAt);
    await expect(limpieza).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 }).filter({ has: page.getByRole("button") })).toHaveCount(6);
    await expect(page.getByText("$ 62.000", { exact: true })).toBeVisible();
    // Poster: la grilla de tratamientos con los precios a la vista.
    await poster();
    // S9: la grilla con precios se sostiene legible; S11: corte de ruta al
    // yoga desde el reposo, sin volver al header.
    await hold(1.6);
    await goto("yoga/");

    // ── Beat 02 · Explorá las clases de yoga ───────────────────────
    await expect(page.getByRole("heading", { level: 1, name: "Clases de yoga" })).toBeVisible();
    mark("Explorá las clases de yoga");
    await hold(0.4);

    const descanso = page.getByRole("heading", { name: "Descanso" });
    const clasesAt = await scrollOffsetOf(descanso, 150);
    await smoothScroll(clasesAt);
    await expect(descanso).toBeVisible();
    await expect(page.locator("#horarios").getByRole("article")).toHaveCount(4);
    await hold(1.65);

    // ── Beat 03 · Compará el antes y el después ───────────────────
    // S11: corte de ruta a la home desde el reposo de las clases.
    await goto("");
    await expect(page.locator("[data-wm-hero]")).toBeVisible();
    await sculptureReady();
    mark("Compará el antes y el después");

    // Vuelo real por la home hasta la comparativa (isla incluida).
    const filmAdAt = await scrollOffsetOf(ad, 140);
    await smoothScroll(filmAdAt);
    await page.locator(AD_ISLAND).waitFor({ state: "attached" });
    await comparisonLoaded();
    await expect(page.getByText(/La comparación es ilustrativa/).first()).toBeInViewport();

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
    await expect(page.getByRole("slider")).toHaveAttribute("aria-valuenow", "16");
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
