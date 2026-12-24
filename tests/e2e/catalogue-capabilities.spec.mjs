import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const scope = inventory();
const portfolioSelected = scope.selected.some((app) => app.name === 'wm-portfolio');

const previews = [
  ['concesionario', 'Perfil del BMW M4 de la primera escena de Autopista.'],
  ['lavadero', 'Espuma sobre la carrocería, imagen de apertura del lavadero.'],
  ['lavadero-premium', 'Imagen fija del GT en el estudio de luz de Gloss & Glass.'],
  ['estetica', 'Composición circular de la portada de Lumen.'],
  ['universidad', 'Una estudiante camina por la galería arbolada del campus.'],
  ['inmobiliaria', 'Foto de la primera propiedad en la portada de Clave.'],
  ['inmobiliaria-premium', 'Casa iluminada junto a la pileta al atardecer.'],
  ['arquitectura', 'Foto de Casa Duna, la obra del comparador de portada.'],
  ['arquitectura-premium', 'Planta arquitectónica de Casa Patio usada como vista fija en el hero.'],
  ['locales-catalogo', 'Vestido de lino, primera lámina del hero de TELAR.'],
  ['tiendas-ecommerce', 'Foto de campaña del hero de TRAMA.'],
];

async function openCard(card) {
  const group = card.locator('xpath=ancestor::details[1]');
  if (!(await group.evaluate((node) => node.open))) await group.locator('summary').click();
  await expect(group).toHaveJSProperty('open', true);
}

test('approved catalogue introduction starts closed without a demo count', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/soluciones/')).status()).toBe(200);
  const solutions = page.locator('#soluciones');
  await expect(solutions.getByRole('heading', { name: 'Demos por rubro', level: 1 })).toBeVisible();
  await expect(solutions.getByText('Explora las demos interactivas', { exact: true })).toBeVisible();
  await expect(solutions.getByText('Explora la variedad de funcionalidades y diseños aplicados', { exact: true })).toBeVisible();
  await expect(solutions).not.toContainText(/\d+\s+(?:demos|aplicaciones)|aplicaciones y páginas web de muestra/i);
  await expect(page.locator('#catalogue > details[open]')).toHaveCount(0);
  await expect(solutions.locator('video, iframe')).toHaveCount(0);
});

test('approved covers load each local demo hero with its own alt text, overlay and no video', async ({ page, request }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/soluciones/')).status()).toBe(200);
  await expect(page.locator('video')).toHaveCount(0);
  for (const [id, alt] of previews) {
    const card = page.locator(`[data-wm-rubro-card="${id}"]`);
    await openCard(card);
    const src = `/media/portfolio-demos/${id}/hero.webp`;
    const img = card.getByRole('img', { name: alt, exact: true });
    await expect(img).toHaveAttribute('src', src);
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
    if (id === 'universidad') {
      await expect(card.getByText('Atlas académico', { exact: true })).toBeVisible();
      await expect(img).toHaveCSS('object-fit', 'cover');
      await expect(img).toHaveJSProperty('naturalWidth', 1440);
      await expect(img).toHaveJSProperty('naturalHeight', 960);
    }
    const asset = await request.get(src);
    expect(asset.status()).toBe(200);
    expect(asset.headers()['content-type']).toBe('image/webp');
  }
  for (const [id, name, overlay] of [
    ['tiendas-ecommerce', 'TRAMA', 'Indumentaria urbana'],
    ['locales-catalogo', 'TELAR', 'Muestrario de colecciones'],
  ]) {
    const card = page.locator(`[data-wm-rubro-card="${id}"]`);
    await expect(card.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(card.getByText(overlay, { exact: true })).toBeVisible();
    await expect(card.locator('svg')).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => innerWidth),
  );
});

const capabilities = [
  ['concesionario', 'Autopista', ['Stock de nuevos y usados', 'Exhibidor de autos en 3D', 'Simulador de cuotas']],
  ['lavadero', 'Esquina Brillo', ['Servicios y precios', 'Carta del bar', 'Reserva simulada']],
  ['lavadero-premium', 'Gloss & Glass', ['Estudio del auto en 3D', 'Configurador de detailing', 'Reserva con seña simulada']],
  ['estetica', 'Lumen', ['Buscador de actividades', 'Comparador antes y después', 'Agenda simulada']],
  ['universidad', 'Universidad Alta', ['Visita guiada con fotografías', 'Comparador de carreras', 'Simulador de aranceles y becas']],
  ['inmobiliaria', 'Clave', ['Buscador de propiedades', 'Favoritos y comparador', 'Agenda de visitas simulada']],
  ['inmobiliaria-premium', 'Estudio Real State', ['Mapa interactivo', 'Recorrido fotográfico', 'Simulador de luz solar']],
  ['arquitectura', 'Estudio Trazo', ['Archivo de obras', 'Comparador de dibujo y foto', 'Presupuesto simulado']],
  ['arquitectura-premium', 'Estudio VETA', ['Maqueta 3D y plano interactivo', 'Selector de acabados', 'Cotizador de proyectos']],
  ['locales-catalogo', 'TELAR', ['Muestrario interactivo', 'Filtros por talle y color', 'Stock por variante']],
  ['tiendas-ecommerce', 'TRAMA', ['Catálogo con filtros', 'Carrito', 'Pago y entrega simulados']],
];

test('approved compact capabilities distinguish every demo before its usable CTA', async ({ page, request }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/soluciones/')).status()).toBe(200);
  await expect(page.locator('[data-wm-rubro-card]')).toHaveCount(capabilities.length);

  for (const [id, name, highlights] of capabilities) {
    const card = page.locator(`[data-wm-rubro-card="${id}"]`);
    await openCard(card);
    await expect(card.getByRole('heading', { name, exact: true })).toBeVisible();
    const list = card.getByRole('list', { name: 'Funcionalidades principales' });
    await expect(list, `${id}: visible capabilities before entering the demo`).toBeVisible();
    const items = list.getByRole('listitem');
    await expect(items).toHaveText(highlights);
    for (const item of await items.all()) await expect(item).toBeVisible();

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
