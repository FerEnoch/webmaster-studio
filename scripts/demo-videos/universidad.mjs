/**
 * UNIVERSIDAD (ALTA) — recorrido S8: comparar carreras → becas →
 * preinscripción simulada.
 *
 * Config y escenas de la demo para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Los beats son interacciones reales
 * sobre la demo con el perfil de visitante local. La confirmación no envía datos.
 *
 * Contrato de capture(ctx):
 *   ctx.goto(path)            — navega a una ruta de la demo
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
 * Nada de lo que queda en cámara es medio remoto (la comparativa, las becas y
 * el flujo de admisión son DOM de la demo), así que este recorrido no necesita
 * pasada de calentamiento: espera las fuentes y filma la primera visita.
 */

const FINDER_ISLAND = 'astro-island[component-url*="CarreraFinder"]:not([ssr])';
const FLOW_ISLAND = 'astro-island[component-url*="AdmisionFlow"]:not([ssr])';

export default {
  id: "universidad",
  basename: "universidad-recorrido",
  compositionId: "universidad-recorrido",
  filmTitle: "Universidad Alta · Recorrido",
  pill: "universidadalta.demo",
  deviceAria: "Demo de la universidad privada UNIVERSIDAD ALTA en un navegador",
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // S10: sello en la zona pasiva superior derecha, fuera de la tabla y del pase.
  motion: {
    confirm: { x: 1020, y: 120, diameter: 110, hold: 2.6, line: { length: 170, gap: 16 } },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la demo:
  // fondo azul nocturno de UNIVERSIDAD ALTA y acento dorado.
  palette: {
    ground: "#0e1420",
    panel: "#1d2739",
    bar: "#182131",
    screen: "#151d2a",
    fg: "#eaeff6",
    dim: "#9aa8be",
    accent: "#c9a227",
    accentInk: "#171203",
  },

  /**
   * Tres beats sobre la web real, con cortes de ruta entre escenas (S11):
   * 01 el buscador compara dos carreras lado a lado (duración, modalidad,
   * sede, salida laboral, arancel) → 02 la sección de becas de Admisión con
   * los cuatro descuentos → 03 el paso a paso de admisión completo: carrera,
   * presencial, turno simulado y perfil de ejemplo hasta el pase local.
   */
  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;
    const finder = page.locator(FINDER_ISLAND);
    const flow = page.locator(FLOW_ISLAND);
    // Distancia firmada (rueda) para dejar a `locator` a `top` px del viewport.
    const rel = (locator, top) => locator.evaluate(
      (node, offset) => node.getBoundingClientRect().top - offset, top);

    // ── Beat 01 · Comparar carreras lado a lado ───────────────────────
    await goto("carreras/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Carreras de grado");
    // Las fuentes ya listas: el film arranca sin swap tipográfico en cámara.
    await page.waitForFunction(() => document.fonts.status === "loaded");
    begin();
    mark("Comparación de carreras");
    await hold(0.8);

    // El buscador muestra el catálogo completo antes de filtrar.
    const finderAt = await scrollOffsetOf(page.locator("#buscador"), 130);
    await smoothScroll(finderAt);
    await finder.waitFor({ state: "attached" });
    await expect(page.getByText("6 carreras coinciden con el filtro")).toBeVisible();
    await expect(page.locator("#buscador li").filter({ has: page.getByRole("heading") })).toHaveCount(6);

    const comparar = (carrera) => page.locator("#buscador li")
      .filter({ has: page.getByRole("heading", { name: carrera, exact: true }) })
      .getByRole("button", { name: "Comparar", exact: true });
    await tap(comparar("Ingeniería en Software"));
    await hold(0.3);
    await tap(comparar("Administración y Finanzas"));

    // La comparación lado a lado: duración, modalidad, sede, salida y arancel.
    const comparacion = page.getByRole("heading", { name: "Comparación lado a lado" });
    await expect(comparacion).toBeVisible();
    await smoothScroll(await rel(comparacion, 130));
    await expect(page.getByText("2 de 3 carreras")).toBeVisible();
    await expect(page.getByRole("cell", { name: "$ 58.000 / mes" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "$ 68.000 / mes" })).toBeVisible();
    // Poster: la tabla comparativa con los aranceles a la vista.
    await poster();
    // S9: la tabla con aranceles se sostiene; S11: corte de ruta a Admisión.
    await hold(1.6);
    await goto("admision/");

    // ── Beat 02 · Consultá las cuatro becas ──────────────────────
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Proceso de admisión");
    await expect(page.getByText(/sin examen general/)).toBeVisible();
    mark("Programas de becas");

    const becas = page.getByRole("heading", { name: "Aranceles y becas" });
    const becasAt = await scrollOffsetOf(becas, 150);
    await smoothScroll(becasAt);
    for (const title of ["Beca Mérito", "Ayuda económica", "Beca Residencia", "Beca Progreso"]) {
      await expect(page.getByText(title, { exact: true })).toBeVisible();
    }
    await hold(1.65);

    // ── Beat 03 · Probá la preinscripción ───────────────────────
    const paso = page.getByRole("heading", { name: "Agenda de orientación", level: 2 });
    await smoothScroll(await rel(paso, 130));
    await flow.waitFor({ state: "attached" });
    await expect(flow.getByRole("button", { name: "Modalidad", exact: true })).toBeVisible();
    mark("Preinscripción simulada");

    // El turno vp-4 corresponde al Campus Centro. Diseño admite cursada presencial.
    const degree = flow.getByRole("combobox", { name: "Carrera" });
    await degree.selectOption({ label: "Diseño Gráfico y Comunicación Visual" });
    await expect(degree).toHaveValue("diseno-grafico");
    await tap(flow.getByRole("button", { name: "Modalidad", exact: true }));
    await expect(flow.getByRole("button", { name: /Elegir presencial/ })).toBeVisible();
    await hold(0.35);

    // Paso 2 → 3: visita presencial en la sede elegida y perfil de demostración.
    await tap(flow.getByRole("button", { name: /Elegir presencial/ }));
    await expect(flow.getByText("3 lugares simulados", { exact: true })).toBeVisible();
    await expect(flow.getByRole("heading", { name: "Visita guiada · Campus Centro" })).toBeVisible();
    await hold(0.35);
    await tap(flow.getByRole("button", { name: /Viernes 11 · 15:00/ }));
    await hold(0.35);
    const confirm = flow.getByRole("button", { name: "Confirmación", exact: true });
    await expect(confirm).toBeDisabled();
    await tap(flow.getByRole("checkbox", { name: "Continuar como visitante de demostración" }));
    await expect(confirm).toBeEnabled();

    // Paso 4: el pase simulado ("Demo: no se envían datos."). El cierre tapa
    // la cola (modelo del piloto): hold final adaptativo para cerrar en el
    // largo objetivo con el pase de demostración a la vista.
    await tap(confirm);
    await expect(flow.getByText("Simulación completa.", { exact: true })).toBeVisible();
    await expect(flow.getByText("Demo: no se envían datos.", { exact: true })).toBeVisible();
    await expect(flow.getByText("Viernes 11 · 15:00", { exact: true })).toBeVisible();
    await expect(flow.getByText("Diseño Gráfico y Comunicación Visual", { exact: true })).toBeVisible();
    await expect(flow.getByText("Pase de admisión", { exact: true }).first()).toBeVisible();
    await hold(0.5);
    // S10: el sello confirma el pase con el aviso de demo a la vista.
    await motion("confirm");
    await holdUntil(19.7);
  },
};
