import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const scope = inventory();

const previews = [
  ["concesionario", "Vista previa de la demo de concesionario: stock de vehículos con fichas"],
  ["lavadero", "Vista previa de la demo de lavadero con bar y reservas"],
  ["lavadero-premium", "Vista previa de la demo premium de centro de estética vehicular Gloss and Glass"],
  ["estetica", "Vista previa de la demo de estudio de estética y yoga con turnos"],
  ["universidad", "Vista previa de la demo de universidad privada con oferta académica"],
  ["inmobiliaria", "Vista previa de la demo de inmobiliaria con catálogo de propiedades"],
  ["inmobiliaria-premium", "Vista previa de la demo premium de inmobiliaria con recorridos de propiedades"],
  ["arquitectura", "Vista previa de la demo de estudio de arquitectura con proyectos de obra"],
  ["arquitectura-premium", "Vista previa de la demo premium de arquitectura con recorrido 3D de obra"],
  ["locales-catalogo", "Vista previa de la demo de catálogo digital de indumentaria Telar"],
  ["tiendas-ecommerce", "Vista previa de la demo de tienda online de ropa urbana TRAMA"],
];

async function openCard(card) {
  const group = card.locator('xpath=ancestor::details[1]');
  if (!(await group.evaluate((node) => node.open))) await group.locator('summary').click();
  await expect(group).toHaveJSProperty('open', true);
}

test('all 11 local board previews load with their original alt text and no video', async ({ page, request }) => {
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/soluciones/')).status()).toBe(200);
  await expect(page.locator('video')).toHaveCount(0);
  for (const [id, alt] of previews) {
    const card = page.locator(`[data-wm-rubro-card="${id}"]`);
    await openCard(card);
    const img = card.getByRole('img', { name: alt, exact: true });
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute('src', `/media/${id}-recorrido.webp`);
    await expect.poll(() => img.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
    const asset = await request.get(`/media/${id}-recorrido.webp`);
    expect(asset.status()).toBe(200);
    expect(asset.headers()['content-type']).toBe('image/webp');
  }
});

// Check recognizable capabilities, not a second copy of the catalogue's prose.
const capabilities = [
  { id: 'concesionario', highlights: [/nuevos.*usados/i, /cuotas|financiación/i, /fichas.*vehículo/i] },
  { id: 'lavadero', highlights: [/servicios.*precios/i, /bar/i, /reserva.*simulad/i] },
  { id: 'lavadero-premium', highlights: [/cotiz[aá].*tamaño/i, /entrada.*desplaz/i, /reserva.*simulad/i] },
  { id: 'estetica', highlights: [/tratamientos/i, /yoga/i, /reserva.*simulada/i] },
  { id: 'universidad', highlights: [/compar.*tres/i, /campus|vida universitaria/i, /preinscripción.*simulad/i] },
  { id: 'inmobiliaria', highlights: [/zona.*tipo.*precio.*ambientes/i, /fichas/i, /visita.*simulad/i] },
  { id: 'inmobiliaria-premium', highlights: [/tour.*fotográfico/i, /asoleamiento.*3D/i, /simuladores.*tasación.*visita/i] },
  { id: 'arquitectura', highlights: [/proyectos/i, /antes.*después/i, /presupuesto/i] },
  { id: 'arquitectura-premium', highlights: [/3D.*interactiv/i, /cotiz[aá].*(dinámic|en vivo)/i, /fichas.*proyectos/i] },
  { id: 'locales-catalogo', highlights: [/categoría.*talle.*color.*disponibilidad/i, /stock.*variante/i, /colecciones.*guía de talles/i] },
  { id: 'tiendas-ecommerce', highlights: [/stock.*carrito/i, /envío.*retiro/i, /checkout simulado.*sin cargos/i] },
];

test('every solution explains what to try before its usable demo CTA, including premium differences', async ({ page, request }) => {
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/soluciones/')).status()).toBe(200);
  await expect(page.locator('[data-wm-rubro-card]')).toHaveCount(capabilities.length);

  for (const { id, highlights } of capabilities) {
    const card = page.locator(`[data-wm-rubro-card="${id}"]`);
    await openCard(card);
    await expect(card.locator('.demo-desc')).not.toContainText(/Gloss & Glass|Telar|Trama/i);
    const list = card.getByRole('list', { name: /^Qué podés probar/ });
    await expect(list, `${id}: visible capabilities before entering the demo`).toBeVisible();
    const items = list.getByRole('listitem');
    const count = await items.count();
    expect(count, `${id}: compact list`).toBeGreaterThanOrEqual(3);
    expect(count, `${id}: compact list`).toBeLessThanOrEqual(5);
    for (const item of await items.all()) {
      await expect(item).toBeVisible();
      await expect(item).not.toBeEmpty();
    }
    for (const highlight of highlights) await expect(list).toContainText(highlight);

    // Premium experiences must be discoverable here, not attributed to the base card.
    if (id === 'lavadero') await expect(list).not.toContainText(/cotiz[aá].*tamaño|entrada.*desplaz/i);
    if (id === 'inmobiliaria') await expect(list).not.toContainText(/tour.*fotográfico|asoleamiento|favoritos/i);
    if (id === 'arquitectura') await expect(list).not.toContainText(/3D|cotiz[aá].*(dinámic|en vivo)/i);
    if (id === 'locales-catalogo') await expect(list).not.toContainText(/carrito|checkout|pago/i);

    const cta = card.getByRole('link', { name: /^Ver demo en vivo:/ });
    await expect(cta).toHaveAttribute('href', `/demos/${id}/`);
    await expect(cta).toHaveAttribute('data-astro-reload', '');
    await expect(cta).toBeVisible();
    expect(await list.evaluate((node) => Boolean(
      node.compareDocumentPosition(node.closest('article').querySelector('a')) & Node.DOCUMENT_POSITION_FOLLOWING
    )), `${id}: list precedes CTA in reading order`).toBe(true);
    await cta.scrollIntoViewIfNeeded();
    const listBox = await list.boundingBox();
    const ctaBox = await cta.boundingBox();
    expect(listBox.y + listBox.height, `${id}: list precedes CTA visually`).toBeLessThanOrEqual(ctaBox.y);

    await cta.click({ trial: true });
    expect((await request.get(`/demos/${id}/`)).status()).toBe(200);
  }
});
