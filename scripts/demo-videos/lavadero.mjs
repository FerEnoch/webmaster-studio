/**
 * LAVADERO (ESQUINA BRILLO) — recorrido S8-S11: servicios+precios → bar →
 * reserva simulada. Piloto de ritmo del catálogo.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida (nada de estados fabricados), con datos de prueba
 * dummy que nunca salen de la sesión local: no se toca WhatsApp.
 *
 * Piloto S8-S11 (T7):
 *   - S8  filmRange [18, 20]: film de ~19,7 s (el +4-5 s se gana en el
 *         contenido: precios, café, beats de la reserva y el pase a plena
 *         vista). Las demás demos siguen en el gate compartido 10-18 s.
 *   - S9  ritmo más lento: holds legibles en cada beat y la reserva en
 *         cuatro acciones con aire propio, sin apretujar el flujo.
 *   - S10 un único acento de motion-graphics — el sello de confirmación
 *         (anillo + check + pulso + línea) — declarado en `motion` y
 *         renderizado por el host compartido; nada de garnish en el resto.
 *   - S11 cero rebote de scroll: cada página se recorre hacia abajo una
 *         sola vez y las escenas cambian por corte de ruta (`goto`), nunca
 *         volviendo arriba al header (que se auto-oculta al bajar). El
 *         click de confirmar usa el scroll mínimo nativo del click, siempre
 *         hacia abajo, y el reposo final encuadra el ticket.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — corte de ruta a una página de la demo
 *   ctx.begin()               — arranca la película (llamar una sola vez,
 *                               cuando la primera escena está lista en cámara)
 *   ctx.mark(label[, {wow}])  — límite de beat (rótulo 01/02/03...);
 *                               {wow: true} marca el beat estrella (S7)
 *   ctx.motion(kind)          — cue del acento de motion-graphics (S10); el
 *                               diseño vive en la config `motion` de la demo
 *   ctx.tap(locator)          — mueve, posa, registra el cue del ripple y clickea
 *   ctx.poster()              — screenshot del frame representativo (una vez)
 *   ctx.smoothScroll(px[,o])  — vuelo de rueda real proporcional a px, con
 *                               easing, deltas chicos y settle de 600 ms al
 *                               llegar; o = { settle: 0 } en transiciones
 *   ctx.scrollOffsetOf(el,n)  — scrollY destino para dejar a `el` a n px del top
 *   ctx.hold(s) / ctx.expect  — pausa y aserciones de Playwright
 */

export default {
  id: "lavadero",
  basename: "lavadero-recorrido",
  compositionId: "lavadero-recorrido",
  filmTitle: "Esquina Brillo · Recorrido",
  pill: "esquinabrillo.demo",
  deviceAria: "Demo del lavadero ESQUINA BRILLO en un navegador",
  closeSeconds: 2.5,
  // S8 (piloto): gate de film propio, 18-20 s estrictos, objetivo ~19,7 s.
  // Solo esta demo lo declara: el gate compartido de las demás queda en
  // 10-18 s exactamente como estaba.
  filmRange: [18, 20],
  // S10: el único acento de motion-graphics del film — la confirmación de
  // la reserva. Coordenadas de captura (el recorder las mapea al stage con
  // la misma matemática que los rips): a la derecha de la columna del
  // ticket, por debajo del resumen lateral, en zona muerta de la página;
  // nunca sobre el pase ni sobre los rótulos (el último rótulo le cede su
  // carril justo antes de que entre).
  motion: {
    confirm: {
      x: 890,
      y: 520,
      diameter: 132,
      // La línea del sello, debajo del círculo, sin tocar el ticket.
      line: { length: 190, gap: 18 },
      // El acento celebra (~2,6 s con su entrada) y se retira con fade
      // antes del cierre; el pase queda descansando en calma.
      hold: 2.6,
    },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la demo:
  // fondo azul noche de ESQUINA BRILLO y acento cian.
  palette: {
    ground: "#08131c",
    panel: "#10202e",
    bar: "#0d1a26",
    screen: "#0c1b26",
    fg: "#e4eef4",
    dim: "#9db4c2",
    accent: "#2fc2da",
    accentInk: "#06121a",
  },

  /**
   * Tres beats sobre la web real, unidos por cortes de ruta (S11: el
   * header de la demo se oculta al bajar y solo vuelve con un scroll hacia
   * arriba, así que el film nunca vuelve arriba — corta de escena):
   * 01 servicios (grilla con precios finales) → 02 bar (carta con Espresso
   * doble) → 03 reserva completa en 4 pasos hasta el pase "Reservado
   * (demo)", encuadrado de punta a punta antes del cierre.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;

    // ── Beat 01 · Consultá servicios y precios ─────────────────────
    await goto("servicios/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("precio a la vista");
    await expect(page.getByRole("heading", { name: "El precio depende del tamaño, no del humo" })).toBeVisible();
    begin();
    mark("Consultá servicios y precios");
    await hold(0.8);

    // S9: la grilla de niveles con los precios a la vista se sostiene
    // legible (el +4 s del film vive acá, no en el movement).
    const levels = page.getByRole("heading", { name: "Elegí el lavado según el estado del auto" });
    const levelsAt = await scrollOffsetOf(levels, 150);
    await smoothScroll(levelsAt);
    await expect(levels).toBeVisible();
    await expect(page.getByText("Brillo Premium", { exact: true })).toBeVisible();
    // Poster: la grilla de niveles con los precios a la vista.
    await poster();
    // T8 (feedback propio): el reposo de precios sube a 1,6 s — el tiempo
    // extra del film vive en el contenido, no en un ticket congelado.
    await hold(1.6);

    // S11: reposo en el contenido below-fold y corte de ruta directo al
    // bar — sin subir al header.
    await goto("bar/");

    // ── Beat 02 · Explorá la carta del bar ───────────────────────────
    await expect(page.getByRole("heading", { level: 1 })).toContainText("La carta que podés pedir");
    mark("Explorá la carta del bar");
    await hold(0.4);

    const espresso = page.getByText("Espresso doble", { exact: true });
    const cartaAt = await scrollOffsetOf(espresso, 200);
    await smoothScroll(cartaAt);
    await expect(espresso).toBeVisible();
    await hold(1.65);

    // S11: corte de ruta a la reserva desde el reposo de la carta.
    await goto("reservar/");

    // ── Beat 03 · Probá la reserva simulada ──────────────────────────
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Reservá tu lavado");
    const island = page.locator('astro-island[component-url*="LavadoBooking"]:not([ssr])');
    await island.waitFor({ state: "attached" });
    mark("Probá la reserva simulada");
    await hold(0.2);

    const booking = page.getByText("Camioneta o SUV", { exact: true });
    const bookingAt = await scrollOffsetOf(booking, 120);
    await smoothScroll(bookingAt);
    await expect(booking).toBeVisible();

    // Cuatro acciones con beat propio (S9): cada tap deja ver lo que hizo.
    // Paso 1 → 2: camioneta y nivel de lavado (el total se recalcula en vivo).
    await tap(booking);
    await hold(0.35);
    await tap(page.getByRole("button", { name: "Elegir el lavado", exact: true }));
    await expect(page.getByText("Nivel de lavado", { exact: true })).toBeVisible();
    await expect(page.getByText("Total del lavado", { exact: true })).toBeVisible();
    await hold(0.7);

    // Paso 2 → 3: turno (datos de prueba dummy, locales a esta sesión).
    await tap(page.getByRole("button", { name: "Elegir el turno", exact: true }));
    await expect(page.getByText("Elegí el turno", { exact: true })).toBeVisible();
    await hold(0.35);
    await tap(page.getByRole("button", { name: /Martes 21 11:30/ }));
    await expect(page.getByPlaceholder("Ana Gomez")).toBeVisible();
    await hold(0.35);
    await page.getByPlaceholder("Ana Gomez").pressSequentially("Ana Gomez", { delay: 20 });
    await page.getByPlaceholder("11 1234 5678").pressSequentially("11 1234 5678", { delay: 20 });
    await page.getByPlaceholder("AB 123 CD").pressSequentially("AB 123 CD", { delay: 20 });
    await expect(page.getByRole("button", { name: "Confirmar y ver mi pase", exact: true })).toBeVisible();

    // Paso 4: el pase simulado, sin tocar WhatsApp. El click de confirmar
    // usa el scroll mínimo nativo de Playwright (hacia abajo, S11: nunca un
    // rebote); el film nunca sube en esta página.
    await tap(page.getByRole("button", { name: "Confirmar y ver mi pase", exact: true }));
    await expect(page.getByText("Reservado (demo)")).toBeVisible();
    await expect(page.locator(".wm-ticket").getByText("Tu pase", { exact: true })).toBeVisible();

    // S10: el sello de confirmación entra con el ticket — anillo + check +
    // pulso + línea en cian, en su zona pasiva junto al resumen.
    await motion("confirm");

    // S9: el pase a plena vista — un último reposo hacia abajo (nunca un
    // rebote) que deja la tarjeta del ticket de punta a punta en cuadro.
    // Si ya cayó encuadrada (drift chico), el film simplemente descansa.
    const ticket = page.locator(".wm-ticket");
    const scrollNow = await page.evaluate(() => window.scrollY);
    const ticketTopAt = await scrollOffsetOf(ticket, 40);
    const drift = ticketTopAt - scrollNow;
    if (drift >= 40) await smoothScroll(drift);

    // S8: film ~19,7 s. El colchón absorbe la carga real de la sesión (dos
    // navegaciones, tipeo por tecla, screenshot, hydration) y deja el pase
    // descansando legible antes de que el cierre lo tape.
    await holdUntil(19.7);
  },
};
