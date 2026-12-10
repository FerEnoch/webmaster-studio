import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const scope = inventory();

// One walkthrough per recorded demo: the card keeps a poster cover until the
// visitor asks for the tour, so no clip loads or plays on its own. The gallery
// activates a demo only after its walkthrough outputs are deployed.
const walkthroughs = [
  { id: 'concesionario', file: 'concesionario-recorrido-mix' },
  { id: 'lavadero', file: 'lavadero-recorrido' },
  { id: 'estetica', file: 'estetica-recorrido' },
  { id: 'universidad', file: 'universidad-recorrido' },
  { id: 'inmobiliaria', file: 'inmobiliaria-recorrido' },
  { id: 'arquitectura', file: 'arquitectura-recorrido' },
  { id: 'locales-catalogo', file: 'locales-catalogo-recorrido' },
  { id: 'lavadero-premium', file: 'lavadero-premium-recorrido' },
  { id: 'inmobiliaria-premium', file: 'inmobiliaria-premium-recorrido' },
  { id: 'arquitectura-premium', file: 'arquitectura-premium-recorrido' },
  { id: 'tiendas-ecommerce', file: 'tiendas-ecommerce-recorrido' },
];

test('every recorded walkthrough loads on demand with controls and pauses offscreen', async ({ page, request }) => {
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/demos/')).status()).toBe(200);

  const active = await page.locator('[data-demo-preview]').evaluateAll(
    (nodes) => nodes.map((node) => node.closest('[data-wm-rubro-card]')?.dataset.wmRubroCard),
  );
  expect(active.sort(), 'only demos with verified walkthrough outputs are active').toEqual(
    walkthroughs.map(({ id }) => id).sort(),
  );
  await expect(page.locator('article video')).toHaveCount(walkthroughs.length);

  for (const [index, { id, file }] of walkthroughs.entries()) {
    const card = page.locator(`[data-wm-rubro-card="${id}"]`);
    const video = card.locator('video');
    const load = card.getByRole('button', { name: 'Ver recorrido', exact: true });
    await card.scrollIntoViewIfNeeded();
    // Sticky filter bar (tall on mobile, single row on desktop) plus smooth
    // scrolling can leave the player center under the bar for the
    // cover-intercept check below. Center the player instantly on both
    // projects so the check measures the veil, not chrome. The offscreen
    // pause check at the end of the loop still teleports to the opposite
    // page edge explicitly, so initial centering cannot keep it onscreen.
    await video.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
    await expect(video).toBeVisible();

    // Poster cover first: the walkthrough never loads before the click.
    const poster = await video.getAttribute('poster');
    const posterResponse = await request.get(poster);
    expect(posterResponse.status(), `${id}: deployed poster`).toBe(200);
    expect(posterResponse.headers()['content-type']).toBe('image/webp');
    expect(await video.getAttribute('src'), `${id}: no src before the click`).toBeNull();
    await expect(video).toHaveJSProperty('paused', true);
    await expect(load).toBeVisible();

    // One click loads and plays the muted inline tour with real controls.
    await load.click();
    // Playwright clicks can smooth-scroll; re-center instantly so the
    // elementFromPoint check below is not raced by scroll settlement.
    await video.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }));
    await expect(video).toHaveAttribute('src', `/media/${file}.mp4`);
    const source = await request.get(`/media/${file}.mp4`);
    expect(source.status(), `${id}: deployed walkthrough`).toBe(200);
    expect(source.headers()['content-type']).toBe('video/mp4');
    await expect(video).toHaveAttribute('muted', '');
    await expect(video).toHaveAttribute('playsinline', '');
    await expect(video).toHaveAttribute('controls', '');
    await expect.poll(() => video.evaluate((node) => {
      const { left, top, width, height } = node.getBoundingClientRect();
      return document.elementFromPoint(left + width / 2, top + height / 2) === node;
    }), `${id}: the cover overlay does not intercept the player`).toBe(true);
    await expect.poll(() => video.evaluate((node) => node.currentTime), { timeout: 10_000 }).toBeGreaterThan(0);
    await expect(video).toHaveJSProperty('paused', false);

    // Outside the viewport the tour pauses instead of playing unseen.
    // Con las cards 16/10 exactas la última queda pegada al encabezado final,
    // así que cada card se manda al borde opuesto de la página: las primeras
    // salen por arriba al ir al fondo, las últimas por abajo al ir al inicio.
    await page.evaluate((topHalf) => window.scrollTo({
      top: topHalf ? document.body.scrollHeight : 0,
      behavior: 'instant',
    }), index < walkthroughs.length / 2);
    await expect(video).toHaveJSProperty('paused', true);
  }
});

test('with reduced motion the walkthrough stays a manual start', async ({ page }) => {
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await page.goto('/demos/')).status()).toBe(200);

  for (const { id, file } of walkthroughs) {
    const card = page.locator(`[data-wm-rubro-card="${id}"]`);
    const video = card.locator('video');
    await card.scrollIntoViewIfNeeded();
    expect(await video.getAttribute('src'), `${id}: no src before the click`).toBeNull();
    await expect(video).toHaveJSProperty('paused', true);

    // The click loads the clip and its controls, but never autoplays.
    await card.getByRole('button', { name: 'Ver recorrido', exact: true }).click();
    await expect(video).toHaveAttribute('src', `/media/${file}.mp4`);
    await expect(video).toHaveAttribute('controls', '');
    await expect(video).toHaveJSProperty('paused', true);
  }
});

// Check recognizable capabilities, not a second copy of the catalogue's prose.
const capabilities = [
  { id: 'concesionario', highlights: [/nuevos.*usados/i, /cuotas|financiación/i, /prueba de manejo/i] },
  { id: 'lavadero', highlights: [/servicios.*precios/i, /bar/i, /reserva.*simulad/i] },
  { id: 'lavadero-premium', highlights: [/cotiz[aá].*tamaño/i, /entrada.*desplaz/i, /reserva.*simulad/i] },
  { id: 'estetica', highlights: [/tratamientos/i, /yoga/i, /antes.*después/i] },
  { id: 'universidad', highlights: [/compar.*tres/i, /becas/i, /preinscripción.*simulad/i] },
  { id: 'inmobiliaria', highlights: [/zona.*tipo.*precio.*ambientes/i, /fichas/i, /visita.*simulad/i] },
  { id: 'inmobiliaria-premium', highlights: [/tour.*fotográfico/i, /asoleamiento.*3D/i, /simuladores.*tasación.*visita/i, /favoritos.*navegador/i] },
  { id: 'arquitectura', highlights: [/proyectos/i, /antes.*después/i, /presupuesto/i] },
  { id: 'arquitectura-premium', highlights: [/3D.*interactiv/i, /cotiz[aá].*(dinámic|en vivo)/i, /visita.*simulad/i] },
  { id: 'locales-catalogo', highlights: [/categoría.*talle.*color.*disponibilidad/i, /stock.*variante/i, /colecciones.*guía de talles/i] },
  { id: 'tiendas-ecommerce', highlights: [/stock.*carrito/i, /envío.*retiro/i, /Mercado Pago.*MODO.*sin cargos/i] },
];

test('every solution explains what to try before its usable demo CTA, including premium differences', async ({ page, request }) => {
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/demos/')).status()).toBe(200);
  await expect(page.locator('[data-wm-rubro-card]')).toHaveCount(capabilities.length);

  for (const { id, highlights } of capabilities) {
    const card = page.locator(`[data-wm-rubro-card="${id}"]`);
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

    const cta = card.getByRole('link', { name: 'Explorar solución', exact: true });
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
