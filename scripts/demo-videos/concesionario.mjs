/**
 * CONCESIONARIO — recorrido con el criterio del piloto aprobado (S8–S11).
 *
 * Config y escenas para el recorder compartido
 * (`scripts/demo-videos/walkthrough.mjs`); el host de composición es
 * `hyperframes/walkthrough-host.html`. Entra al registro compartido con el
 * basename del slot del catálogo (`concesionario-recorrido-mix`): el sistema
 * standalone anterior se retiró y eliminó en la limpieza del rollout.
 *
 * Tres beats sobre la web real, con cortes de ruta entre escenas (S11):
 * 01 el filtro de stock por marca y modelo → 02 la ficha del Golf con precio
 * y fotografía → 03 la cuota recalculada en vivo en financiación, con el sello de
 * confirmación como acento (S10). Nada de estados fabricados ni WhatsApp.
 */

const STOCK_ISLAND = 'astro-island[component-url*="StockFilters"]:not([ssr])';
const CALC_ISLAND = 'astro-island[component-url*="CuotaCalculator"]:not([ssr])';

export default {
  id: 'concesionario',
  basename: 'concesionario-recorrido-mix',
  compositionId: 'concesionario-recorrido-mix',
  filmTitle: 'Concesionario · Recorrido',
  pill: 'concesionario.demo',
  deviceAria: 'Demo de la concesionaria en un navegador',
  closeSeconds: 2.5,
  // S8: rango del piloto aprobado; el tiempo extra vive en el contenido.
  filmRange: [18, 20],
  // S10: sello abajo a la izquierda, en el hueco bajo el simulador; la
  // columna de precios de la derecha queda intacta.
  motion: {
    confirm: { x: 150, y: 600, diameter: 100, hold: 2.6, line: { length: 170, gap: 16 } },
  },
  // Linaje del piloto (browser-device-stage) con la paleta de la composición
  // aprobada: noche cálido y acento dorado.
  palette: {
    ground: '#17130e',
    panel: '#241c12',
    bar: '#1d1710',
    screen: '#14100b',
    fg: '#f1e9dc',
    dim: '#9a9184',
    accent: '#e3b23c',
    accentInk: '#17130e',
  },

  async capture(ctx) {
    const { page, expect, goto, hold, holdUntil, begin, mark, tap, poster, smoothScroll, scrollOffsetOf, motion } = ctx;

    // ── Beat 01 · Búsqueda por marca y modelo ───────────────────────
    await goto('usados/');
    const brand = page.getByRole('combobox', { name: 'Marca', exact: true });
    const model = page.getByRole('combobox', { name: 'Modelo', exact: true });
    const filtersAt = await scrollOffsetOf(brand, 150);
    await smoothScroll(filtersAt);
    await page.locator(STOCK_ISLAND).waitFor({ state: 'attached' });
    await expect(brand).toBeEnabled();
    begin();
    mark('Búsqueda por marca y modelo');
    await hold(0.8);
    await brand.selectOption('Volkswagen');
    await hold(0.5);
    await model.selectOption('Golf');
    await expect(page.getByText('1 unidad coincide')).toBeVisible();
    await hold(1.6);

    // ── Beat 02 · Ficha del Golf con precio y fotografía ─────────────
    // Link de contenido hacia adelante (no chrome): la ficha es otra ruta.
    await tap(page.getByRole('link', { name: 'Ver la ficha', exact: true }));
    await expect(page.getByRole('heading', { level: 1, name: 'Golf 2021' })).toBeVisible();
    mark('Ficha del Golf con precio y fotografía');
    await hold(0.4);
    const photo = page.locator('.wm-ficha img').first();
    const photoAt = await scrollOffsetOf(photo, 140);
    await smoothScroll(photoAt);
    await expect.poll(() => photo.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
    // Poster: la ficha con la foto real y el precio a la vista.
    await poster();
    await hold(2.0);

    // ── Beat 03 · Cálculo de la cuota mensual ────────────────────────
    // S11: corte de ruta a financiación desde el reposo de la ficha.
    await goto('financiacion/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    mark('Cálculo de la cuota mensual');
    await hold(0.4);
    const term = page.getByRole('combobox', { name: 'Plazo', exact: true });
    const calcAt = await scrollOffsetOf(term, 150);
    await smoothScroll(calcAt);
    await page.locator(CALC_ISLAND).waitFor({ state: 'attached' });
    await expect(term).toHaveValue('36');
    await hold(0.6);
    await term.selectOption('12');
    await expect(page.getByText(/30% de anticipo · 12 cuotas/)).toBeVisible();
    await hold(2.2);
    await hold(1.0);
    // S10: el sello entra con la cuota ya recalculada a la vista.
    await motion('confirm');
    // S8: film ~19,7 s; el colchón absorbe la carga real de la sesión.
    await holdUntil(19.7);
  },
};
