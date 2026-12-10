/**
 * TIENDAS ECOMMERCE (TRAMA) — recorrido S15: stock → carrito →
 * envío/retiro → checkout Mercado Pago/MODO.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo servida (nada de estados fabricados): la disponibilidad por
 * variante la pinta la propia ficha al marcar el talle ("6 disponibles en
 * esta variante."), el carrito vive en localStorage del navegador y el
 * checkout es la simulación local de la demo — el comprobante "Simulación
 * completada" con su referencia TR-xxxx y el aviso "No se hizo ningún cargo
 * ni se generó un envío." Nada sale de la sesión: el correo es el de prueba
 * que sugiere la propia demo (compra@example.com, su placeholder y su ayuda
 * "No se guarda ni se envía"), jamás se toca un CTA de WhatsApp ni el
 * botón de descarga del comprobante.
 *
 * MOVIMIENTO REDUCIDO, DE PUNTA A PUNTA (regla del piloto: "Grabá con
 * reducedMotion: reduce"): todo el film se graba con `reducedMotion:
 * reduce`. Bajo esa preferencia la demo no anima nada: el toast entra sin
 * animación (su keyframe vive solo bajo `prefers-reduced-motion:
 * no-preference`) y cada cambio (talle, carrito, totales, paneles de pago)
 * es un repaint instantáneo del estado local. No hay rAF ni video hero: la
 * única motion del film es la mano (clicks y la rueda de posicionamiento
 * previa al film). Nada de emulación de preferencia ni de estados forzados.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo (relativa a su
 *                               raíz: "" es el home, "producto/hoodie-capucha"
 *                               la ficha, "carrito" y "checkout" los otros
 *                               pasos de S15)
 *   ctx.begin()               — arranca la película (llamar una sola vez,
 *                               cuando la primera escena está lista en cámara)
 *   ctx.mark(label[, {wow}])  — límite de beat (rótulo 01/02/03...);
 *                               {wow: true} marca el beat estrella (S7)
 *   ctx.tap(locator)          — mueve, posa, registra el cue del ripple y clickea
 *   ctx.poster()              — screenshot del frame representativo (una vez)
 *   ctx.smoothScroll(px[,o])  — vuelo de rueda real proporcional a px, con
 *                               easing, deltas chicos y settle de 600 ms al
 *                               llegar; o = { settle: 0 } en transiciones
 *   ctx.scrollOffsetOf(loc,top) — scrollY que deja a loc a top px del viewport
 *   ctx.hold(s) / ctx.expect  — pausa y aserciones de Playwright
 *
 * Calentamiento pre-film (gratis, antes de begin): la ficha del hoodie
 * hidrata al cargar (script inline) y su foto es eager/priority, así que
 * esperamos las señales de la propia demo — fuentes pintadas, disponibilidad
 * "4 disponibles en esta variante." del par negro/S por defecto, foto
 * descodificada — y dejamos la fila de acciones cómoda en cámara con una
 * rueda real solo si hace falta. La película arranca entonces con la ficha
 * entera a la vista: nada de swap de imagen ni de estado en el frame 0.
 */

export default {
  id: "tiendas-ecommerce",
  basename: "tiendas-ecommerce-recorrido",
  compositionId: "tiendas-ecommerce-recorrido",
  filmTitle: "TRAMA · Recorrido",
  pill: "trama.demo",
  deviceAria: "Demo de la tienda online de ropa urbana TRAMA en un navegador",
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // S10: sello abajo a la derecha, bajo los totales del comprobante; las
  // líneas del receipt de la izquierda quedan intactas.
  motion: {
    confirm: { x: 980, y: 600, diameter: 100, hold: 2.6 },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la demo: el
  // negro cálido de TRAMA (#14110f) con tinta marfil (#f4efe4) y acento
  // coral #ff4d6d, los mismos valores que publica el catálogo.
  palette: {
    ground: "#14110f",
    panel: "#221d1a",
    bar: "#1d1916",
    screen: "#1a1613",
    fg: "#f4efe4",
    dim: "#a99f92",
    accent: "#ff4d6d",
    accentInk: "#14110f",
  },

  /**
   * Tres beats de S15, todos sobre la web real. La película arranca en la
   * ficha del Hoodie con capucha ($ 78.000) con su stock por variante ya
   * pintado ("4 disponibles en esta variante." del par negro/S): 01 del
   * stock real al carrito — el talle M marcado en cámara actualiza la
   * disponibilidad en vivo ("6 disponibles en esta variante.") y "Agregar
   * al carrito" guarda la línea en el navegador con su toast "Agregado a
   * tu carrito" ("1 × Hoodie con capucha · Negro / M · $ 78.000",
   * "Quedan 5 en esta variante.") — el poster se toma acá: la ficha con el
   * toast confirmado, nunca frame negro — 02 el carrito se arma en el
   * navegador: "Lo que elegiste" con la línea del hoodie ("Negro · Talle
   * M · $ 78.000 c/u", insignia "1 u.", Subtotal "$ 78.000") y "Seguir al
   * checkout" — 03 envío o retiro, y el pago simulado: el Resumen parte en
   * retiro "Sin costo" ($ 78.000), "Envío CABA" elegido en cámara mueve
   * Entrega a "$ 4.900" y Total a "$ 82.900", y el pago muestra las dos
   * opciones reales: la vista previa de Mercado Pago (la marcada por
   * defecto, "Revisá el pago" con "Saldo de prueba") se abre primero,
   * "Volver a entrega y pago" regresa y MODO elegido en cámara vira el
   * botón a "Continuar con MODO"; su vista previa "Aprobación en la
   * billetera" ("Solicitud local · Sin cargo") se completa con "Simular
   * aprobación con MODO": "Listo" local — "Simulación completada", referencia TR-xxxx, Medio de pago
   * "MODO (aprobación local)", Modalidad "Envío CABA", Total "$ 82.900" y
   * el aviso "No se hizo ningún cargo ni se generó un envío." a la vista,
   * el estado final que descansa hasta el cierre.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;
    const disp = page.locator("[data-disponibilidad]");

    // ── Calentamiento (gratis: antes de begin) ────────────────────────
    // La ficha del hoodie es la primera escena: esperamos sus señales
    // propias — fuentes, precio, disponibilidad del par negro/S pintada por
    // el script inline, foto eager descodificada — y dejamos la fila de
    // acciones en cámara con una rueda real solo si hace falta. El tiempo
    // antes de begin() no cuenta para la película.
    await goto("producto/hoodie-capucha");
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await expect(page.getByRole("heading", { name: "Hoodie con capucha", exact: true })).toBeVisible();
    await expect(page.locator(".wm-price").first()).toContainText("$ 78.000");
    await expect(disp).toContainText("4 disponibles en esta variante");
    await page.waitForFunction(() => {
      const img = document.querySelector(".photo--detail");
      return Boolean(img && img.complete && img.naturalWidth > 0);
    }, undefined, { timeout: 15_000 });
    const faltaAcciones = await scrollOffsetOf(page.locator("[data-agregar]"), 620);
    if (faltaAcciones > 0) await smoothScroll(faltaAcciones);

    // ── Beat 01 · Sumá al carrito con stock real ───────────────────
    begin();
    mark("Sumá al carrito con stock real");
    await hold(0.8);
    // El talle M marcado en cámara: la disponibilidad por variante se
    // actualiza en vivo (4 → 6 disponibles), el stock de la propia demo.
    await tap(page.locator('#agregar div[role="radiogroup"][aria-label="Talle"] label:has(input[value="M"])'));
    await expect(disp).toContainText("6 disponibles en esta variante");
    await hold(0.7);
    await tap(page.getByRole("button", { name: "Agregar al carrito", exact: true }));
    await expect(page.locator("[data-aviso]")).toContainText("Listo: ya está en tu carrito.");
    const toast = page.locator("[data-cart-toast]");
    await expect(toast).toBeVisible();
    await expect(toast.locator("[data-cart-toast-summary]")).toContainText("1 × Hoodie con capucha · Negro / M · $ 78.000");
    await expect(toast.locator("[data-cart-toast-note]")).toContainText("Quedan 5 en esta variante.");
    // Poster: la ficha del hoodie con su precio, la disponibilidad del talle
    // M y el toast "Agregado a tu carrito" confirmando la línea, nunca frame
    // negro.
    await poster();
    await hold(1.6);

    // ── Beat 02 · Mirá tu carrito en el navegador ──────────────
    // El CTA del propio toast lleva al carrito; la línea quedó guardada en
    // localStorage del navegador, nada viaja.
    await tap(page.getByRole("link", { name: "Ver tu carrito", exact: true }));
    await expect(page.getByRole("heading", { name: "Lo que elegiste", exact: true })).toBeVisible();
    mark("Mirá tu carrito en el navegador");
    const linea = page.locator("[data-lineas] .wm-line").first();
    await expect(linea).toContainText("Hoodie con capucha");
    await expect(linea).toContainText("Negro · Talle M · $ 78.000 c/u");
    await expect(page.locator("[data-lineas] .wm-badge").first()).toContainText("1 u.");
    await expect(page.locator("[data-subtotal]")).toContainText("$ 78.000");
    await expect(page.locator("[data-total-count]")).toContainText("1");
    await hold(1.6);
    await tap(page.getByRole("link", { name: "Seguir al checkout", exact: true }));

    // ── Beat 03 · Pagá con Mercado Pago o MODO ────────────────────
    await expect(page.getByRole("heading", { name: "Revisá tu pedido", exact: true })).toBeVisible();
    mark("Pagá con Mercado Pago o MODO");
    await expect(page.getByText("1 / Entrega", { exact: true })).toBeVisible();
    await expect(page.getByText("2 / Medio de pago", { exact: true })).toBeVisible();
    const resumen = page.locator("section.totals");
    await expect(resumen.locator("[data-lines]")).toContainText("Hoodie con capucha");
    // El Resumen parte en retiro por el local, sin costo.
    await expect(resumen.locator("[data-shipping]")).toContainText("Sin costo");
    await expect(resumen.locator("[data-total]")).toContainText("$ 78.000");
    await hold(0.8);
    // El envío CABA elegido en cámara: la Entrega y el Total se mueven al
    // instante en el Resumen.
    await tap(page.locator('label:has(input[name="entrega"][value="caba"])'));
    await expect(resumen.locator("[data-shipping]")).toContainText("$ 4.900");
    await expect(resumen.locator("[data-total]")).toContainText("$ 82.900");
    await hold(0.8);
    // Fila de acciones cómoda en cámara (rueda real solo si hace falta) y
    // el correo de prueba que sugiere la propia demo, tipeado en cámara.
    const continuar = page.locator("[data-continue]");
    const faltaContinuar = await scrollOffsetOf(continuar, 620);
    if (faltaContinuar > 0) await smoothScroll(faltaContinuar);
    await expect(continuar).toContainText("Continuar con Mercado Pago");
    await page.locator("#checkout-email").pressSequentially("compra@example.com", { delay: 18 });
    await hold(0.5);
    // La vista previa de Mercado Pago, la opción marcada por defecto:
    // "Revisá el pago" con su saldo de prueba, sin datos de cuenta real.
    await tap(continuar);
    const mercadopago = page.locator('[data-preview="mercadopago"]');
    await expect(mercadopago.getByRole("heading", { name: "Revisá el pago", exact: true })).toBeVisible();
    await expect(mercadopago.getByText("Saldo de prueba", { exact: true })).toBeVisible();
    await hold(0.6);
    // Volver a las opciones y elegir MODO en cámara: el botón vira a
    // "Continuar con MODO" — las dos elecciones reales del checkout.
    await tap(mercadopago.getByRole("button", { name: "Volver a entrega y pago", exact: true }));
    await hold(0.4);
    await tap(page.locator('label:has(input[name="pago"][value="modo"])'));
    await expect(continuar).toContainText("Continuar con MODO");
    await hold(0.5);
    await tap(continuar);
    const modo = page.locator('[data-preview="modo"]');
    await expect(modo.getByRole("heading", { name: "Aprobación en la billetera", exact: true })).toBeVisible();
    await expect(modo.getByText("Solicitud local · Sin cargo", { exact: true })).toBeVisible();
    await hold(0.7);
    // La simulación local de la propia demo: "Listo" sin cargo, sin envío y
    // sin correo real. Nada se envía; los CTAs de WhatsApp y la descarga del
    // comprobante quedan intactos.
    await tap(modo.getByRole("button", { name: "Simular aprobación con MODO", exact: true }));
    const comprobante = page.locator("[data-confirmation]");
    await expect(comprobante).toBeVisible();
    await expect(comprobante.getByRole("heading", { name: "Simulación completada", exact: true })).toBeVisible();
    await expect(comprobante.locator("[data-reference]")).toHaveText(/^TR-[0-9A-F]{16}$/);
    await expect(comprobante.locator("[data-receipt-lines]")).toContainText("1 × Hoodie con capucha · Negro / M · $ 78.000");
    await expect(comprobante.locator("[data-receipt-shipping]")).toContainText("$ 4.900");
    await expect(comprobante.locator("[data-receipt-total]")).toContainText("$ 82.900");
    await expect(comprobante.locator("[data-receipt-method]")).toContainText("MODO (aprobación local)");
    await expect(comprobante.locator("[data-receipt-delivery]")).toContainText("Envío CABA");
    await expect(comprobante.getByText("No se hizo ningún cargo ni se generó un envío.")).toBeVisible();
    await hold(0.8);
    // S10: el sello cierra con el comprobante y su aviso de simulación.
    await motion("confirm");
    // El comprobante descansando a la vista hasta que el cierre lo tape
    // (modelo del piloto): hold final adaptativo para cerrar en el largo
    // objetivo.
    await holdUntil(19.7);
  },
};
