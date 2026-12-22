import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const base = new URL(process.env.GG_APP_URL ?? 'http://localhost:3031/');
const evidence = process.env.GG_CONFIG_EVIDENCE;
const screenshot = (target, name) => evidence && target.screenshot({ path: `${evidence}/config-${name}.jpg`, quality: 90 });
let browser;
before(async () => {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
});
after(async () => { await browser?.close(); });

async function visit(t, route, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1152, height: 720 }, ...options });
  t.after(() => context.close());
  await context.route('**/*', (request) => {
    const { origin, hostname, pathname } = new URL(request.request().url());
    const method = request.request().method();
    // Standalone Astro dev injects a toolbar over the mobile rail; it does not ship.
    if (origin === base.origin && pathname.endsWith('/astro/runtime/client/dev-toolbar/entrypoint.js')) {
      return request.fulfill({ contentType: 'text/javascript', body: '' });
    }
    if (hostname === 'wa.me' || hostname.endsWith('whatsapp.com') || !['GET', 'HEAD'].includes(method)) {
      return request.abort();
    }
    return origin === base.origin || request.request().resourceType() !== 'document' ? request.continue() : request.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  await page.goto(new URL(route, base).href, { waitUntil: 'domcontentloaded' });
  return page;
}

const hydrated = (page, name) => page.locator(`astro-island[component-url*="${name}"]:not([ssr])`).waitFor({ state: 'attached' });
const booking = (page) => page.locator('#reserva');
const bookingSummary = (page, label) => booking(page).locator('aside dt').getByText(label, { exact: true }).locator('xpath=following-sibling::dd');
const bookingButton = (page, name) => booking(page).getByRole('button', { name, exact: true });
const configurator = (page) => page.locator('.gg-configurator');
const reserveLink = (page) => configurator(page).getByRole('link', { name: 'Seguir en la reserva' });
const radioLabel = (page, id) => page.locator(`label:has(input[value="${id}"])`);

async function expectSummary(page, expected) {
  for (const [key, value] of Object.entries(expected)) {
    await expect(bookingSummary(page, key)).toHaveText(value);
  }
}

async function startTransfer(page) {
  await hydrated(page, 'Configurador');
  await radioLabel(configurator(page), 'camioneta').click();
  await expect(configurator(page).locator('.gg-summary .gg-breakdown dt').first()).toContainText('Camioneta o SUV');
  await expect(configurator(page).locator('.gg-total dd')).toHaveText('$ 44.900');
  await expect(configurator(page).locator('.gg-deposit dd')).toHaveText('$ 9.000');
}

test('recorder selection reaches the booking island without changing the quote', async (t) => {
  const page = await visit(t, 'servicios/', { reducedMotion: 'reduce' });
  await startTransfer(page);
  await expect(configurator(page).locator('.gg-studio')).toHaveAttribute('data-status', 'ready');
  await page.evaluate(() => document.fonts.ready);
  const fieldset = configurator(page).locator('.gg-fieldset').first();
  await expect(fieldset.locator('legend')).toContainText('Tu vehículo');
  await fieldset.evaluate((element) => scrollBy(0, Math.round((element.getBoundingClientRect().y - 120) / 4) * 4));
  const fieldsetY = (await fieldset.boundingBox()).y;
  assert.ok(Math.abs(fieldsetY - 120) <= 2, `recorder fieldset y=${fieldsetY}`);
  for (const part of ['.gg-total dd', '.gg-deposit dd', '.gg-book']) {
    const box = await configurator(page).locator(part).boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= 720, `${part} is in the recorder frame: ${JSON.stringify(box)}`);
  }
  await screenshot(page, 'desktop-recorder');
  await reserveLink(page).click();
  await hydrated(page, 'LavadoBooking');
  await expectSummary(page, { Auto: 'Camioneta o SUV', Lavado: 'Gloss Signature', Extras: 'Ninguno', Total: '$ 44.900', Seña: '$ 9.000' });
  assert.equal(page.url(), new URL('reservar/?vehiculo=camioneta&tratamiento=express', base).href);
  await expect(booking(page).locator('input[value="camioneta"]')).toBeChecked();
});

test('direct arrival retains original Compacto and Gloss Integral defaults', async (t) => {
  const page = await visit(t, 'reservar/', { reducedMotion: 'reduce' });
  await hydrated(page, 'LavadoBooking');
  await expectSummary(page, { Auto: 'Compacto', Lavado: 'Gloss Integral', Extras: 'Ninguno', Total: '$ 52.900', Seña: '$ 10.600' });
  await expect(booking(page).locator('input[value="compacto"]')).toBeChecked();
  await bookingButton(page, 'Elegir el lavado').click();
  await expect(booking(page).locator('input[value="completo"]')).toBeChecked();
  await bookingButton(page, 'Volver').click();
  await radioLabel(booking(page), 'camioneta').click();
  await expectSummary(page, { Lavado: 'Gloss Integral', Total: '$ 68.900', Seña: '$ 13.800' });
  assert.equal(page.url(), new URL('reservar/', base).href);
});

test('Cerámica transfers compatible extras, preserves edits across steps, and produces the local GG pass', async (t) => {
  const page = await visit(t, 'servicios/', { viewport: { width: 1440, height: 900 } });
  const cfg = configurator(page);
  const checkbox = (id) => cfg.locator(`input[type=checkbox][value="${id}"]`);
  await hydrated(page, 'Configurador');
  await expect(checkbox('detalle')).toBeDisabled();
  await radioLabel(cfg, 'camioneta').click();
  await radioLabel(cfg, 'premium').click();
  for (const id of ['detalle', 'vapor', 'encerado', 'interior']) await checkbox(id).check();
  await checkbox('interior').uncheck();
  await radioLabel(cfg, 'express').click();
  await expect(checkbox('detalle')).not.toBeChecked();
  await expect(checkbox('detalle')).toBeDisabled();
  await expect(checkbox('vapor')).toBeChecked();
  await expect(checkbox('encerado')).toBeChecked();
  await radioLabel(cfg, 'premium').click();
  await checkbox('detalle').check();
  await expect(cfg.locator('.gg-total dd')).toHaveText('$ 209.600');
  await expect(cfg.locator('.gg-deposit dd')).toHaveText('$ 41.900');
  const destination = new URL('reservar/?vehiculo=camioneta&tratamiento=premium&extra=encerado&extra=vapor&extra=detalle', base);
  await expect(reserveLink(page)).toHaveAttribute('href', destination.pathname + destination.search);
  await page.evaluate(() => scrollTo(0, 0));
  await screenshot(page, 'desktop-ceramica');
  await reserveLink(page).click();
  await hydrated(page, 'LavadoBooking');
  await expectSummary(page, { Auto: 'Camioneta o SUV', Lavado: 'Gloss Cerámica', Extras: 'Sellado rápido de brillo, Higienización con vapor, Corrección + cerámico', Total: '$ 209.600', Seña: '$ 41.900' });
  await bookingButton(page, 'Elegir el lavado').click();
  for (const id of ['detalle', 'vapor', 'encerado']) await expect(booking(page).locator(`input[value="${id}"]`)).toBeChecked();
  await booking(page).locator('input[value="encerado"]').uncheck();
  await bookingButton(page, 'Volver').click();
  await expect(booking(page).locator('input[value="camioneta"]')).toBeChecked();
  await bookingButton(page, 'Elegir el lavado').click();
  await expect(booking(page).locator('input[value="encerado"]')).not.toBeChecked();
  await bookingButton(page, 'Elegir el turno').click();
  await expect(booking(page).getByText('Seña (20%)', { exact: true })).toBeVisible();
  await expectSummary(page, { Total: '$ 194.700', Seña: '$ 38.900' });
  await bookingButton(page, 'Volver').click();
  await expect(booking(page).locator('input[value="detalle"]')).toBeChecked();
  await bookingButton(page, 'Elegir el turno').click();
  await booking(page).getByRole('button', { name: /Jueves 20 11:30/ }).click();
  await booking(page).getByLabel('Nombre y apellido', { exact: true }).fill('Prueba Local');
  await booking(page).getByLabel('Teléfono', { exact: true }).fill('00 0000 0000');
  await booking(page).getByLabel('Patente del auto', { exact: true }).fill('MUESTRA');
  const incomingUrl = page.url();
  await bookingButton(page, 'Confirmar y ver mi pase').click();
  await expect(booking(page).getByText('Reservado (demo)', { exact: true })).toBeVisible();
  await expect(booking(page).locator('.wm-ticket')).toContainText(/GG-\d{5}/);
  await expect(booking(page).locator('.wm-ticket')).toContainText('$ 194.700');
  assert.equal(page.url(), incomingUrl);
});

test('reload with ambiguous IDs, forged amounts, duplicates and incompatible extras recalculates locally', async (t) => {
  const page = await visit(t, 'reservar/?vehiculo=furgon&vehiculo=camioneta&tratamiento=bogus&extra=detalle&extra=interior&extra=interior&extra=__proto__&total=1&se%C3%B1a=0');
  await hydrated(page, 'LavadoBooking');
  await expectSummary(page, { Auto: 'Compacto', Lavado: 'Gloss Integral', Extras: 'Interior profundo', Total: '$ 71.800', Seña: '$ 14.400' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await hydrated(page, 'LavadoBooking');
  await bookingButton(page, 'Elegir el lavado').click();
  await expect(booking(page).locator('input[value="interior"]')).toBeChecked();
  await expect(booking(page).locator('input[value="detalle"]')).toBeDisabled();
  await expect(booking(page).locator('input[value="detalle"]')).not.toBeChecked();
});

test('one real Studio responds to camera, paint, inspection and projected extras', async (t) => {
  const page = await visit(t, 'servicios/', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const cfg = configurator(page);
  const studio = cfg.locator('.gg-studio');
  const canvas = studio.locator('.gg-studio-canvas');
  const general = studio.getByRole('button', { name: 'General', exact: true });
  await expect(studio).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(general).toHaveAttribute('aria-pressed', 'true');
  const pixels = await canvas.screenshot({ animations: 'disabled' });
  const front = studio.getByRole('button', { name: 'Frente', exact: true });
  await front.click();
  await expect(front).toHaveAttribute('aria-pressed', 'true');
  assert.ok(!pixels.equals(await canvas.screenshot({ animations: 'disabled' })), 'front preset changes the frame');
  await studio.getByRole('button', { name: 'Acercar', exact: true }).click();
  await studio.getByRole('button', { name: 'Restablecer vista', exact: true }).click();
  await expect(general).toHaveAttribute('aria-pressed', 'true');
  const quoteUrl = await reserveLink(page).getAttribute('href');
  const blue = cfg.getByRole('button', { name: 'Azul profundo', exact: true });
  await blue.focus();
  await blue.press('Space');
  await expect(blue).toHaveAttribute('aria-pressed', 'true');
  const bluePixels = await canvas.screenshot({ animations: 'disabled' });
  assert.ok(!pixels.equals(bluePixels), 'paint changes actual WebGL pixels');
  assert.equal(await reserveLink(page).getAttribute('href'), quoteUrl);
  await expect(cfg.locator('.gg-total dd')).toHaveText('$ 34.900');
  await radioLabel(cfg, 'premium').click();
  assert.ok(!bluePixels.equals(await canvas.screenshot({ animations: 'disabled' })), 'treatment changes actual WebGL pixels');
  await expect(studio.getByRole('button', { name: 'Corrección + cerámico · $ 54.900', exact: true })).toBeEnabled();
  await expect(studio.getByRole('button', { name: 'Interior profundo · $ 18.900', exact: true })).toBeVisible();
  await expect(studio.getByRole('button', { name: 'Higienización con vapor · $ 21.900', exact: true })).toBeVisible();
  await radioLabel(cfg, 'express').click();
  await expect(studio.getByRole('button', { name: 'Corrección + cerámico · $ 54.900', exact: true })).toBeDisabled();
  const seal = studio.getByRole('button', { name: 'Sellado rápido de brillo · $ 14.900', exact: true });
  await seal.focus();
  await expect(seal).toBeFocused();
  await seal.press('Enter');
  await expect(seal).toHaveAttribute('aria-pressed', 'true');
  await expect(cfg.locator('input[value="encerado"]')).toBeChecked();
  await expect(cfg.locator('.gg-total dd')).toHaveText('$ 49.800');
  await seal.press('Enter');
  await expect(cfg.locator('input[value="encerado"]')).not.toBeChecked();
  const inspect = cfg.getByRole('button', { name: 'Inspeccionar pintura' });
  await inspect.click();
  await expect(inspect).toHaveAttribute('aria-pressed', 'true');
  const light = studio.getByRole('slider', { name: 'Posición de la luz' });
  await light.focus();
  await light.press('End');
  await expect(light).toHaveValue('100');
  const untreated = await canvas.screenshot({ animations: 'disabled' });
  await studio.getByRole('button', { name: 'Con tratamiento', exact: true }).click();
  assert.ok(!untreated.equals(await canvas.screenshot({ animations: 'disabled' })), 'inspection comparison changes actual WebGL pixels');
  await expect(studio.getByText('Visualización ilustrativa de los acabados.')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);
  await screenshot(page, 'inspection');
});

test('responsive showroom retains natural touch scrolling and no horizontal overflow', async (t) => {
  const page = await visit(t, 'servicios/', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.evaluate(() => document.fonts.ready);
  const cfg = configurator(page);
  const scene = cfg.locator('.gg-studio-image');
  await expect(cfg.locator('.gg-studio')).toHaveAttribute('data-status', 'ready');
  const side = cfg.getByRole('button', { name: 'Lateral', exact: true });
  await side.tap();
  await expect(side).toHaveAttribute('aria-pressed', 'true');
  const canvas = scene.locator('canvas');
  const beforeDrag = await canvas.screenshot({ animations: 'disabled' });
  const cdp = await page.context().newCDPSession(page);
  const { x, y, width, height } = await scene.boundingBox();
  const center = { x: Math.round(x + width * 0.48), y: Math.round(y + height * 0.42) };
  async function swipe(dx, dy) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [center] });
    for (let n = 1; n <= 6; n++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: center.x + dx * n / 6, y: center.y + dy * n / 6 }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await swipe(118, 0);
  assert.ok(!beforeDrag.equals(await canvas.screenshot({ animations: 'disabled' })), 'touch drag changes the 3D view');
  await swipe(0, -120);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(45);
  await page.evaluate(() => scrollTo(0, 0));
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.clientWidth), width);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `horizontal overflow at ${width}px`);
    await expect(cfg.locator('.gg-deposit dd')).toHaveText('$ 7.000');
  }
  await page.setViewportSize({ width: 390, height: 720 });
  await cfg.getByRole('button', { name: 'Restablecer vista' }).tap();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => scrollTo(0, 0));
  const rail = page.getByRole('link', { name: 'Ver cotización' });
  await expect(rail).toHaveAttribute('href', '#cotizacion');
  const deposit = await cfg.locator('.gg-deposit dd').boundingBox();
  const railTop = (await page.locator('.gg-mobile-cta').boundingBox()).y;
  assert.ok(deposit.y + deposit.height <= railTop, `the first mobile view shows the deposit above the rail (${JSON.stringify(deposit)}, rail=${railTop})`);
  const seal = cfg.getByRole('button', { name: 'Sellado rápido de brillo · $ 14.900', exact: true });
  await seal.tap();
  await expect(seal).toHaveAttribute('aria-pressed', 'true');
  const label = await seal.locator('.gg-studio-hotspot-label').boundingBox();
  assert.ok(label.x >= 0 && label.x + label.width <= 390 && label.y >= 0 && label.y + label.height <= 720,
    `mobile projected label fits: ${JSON.stringify(label)}`);
  await screenshot(page, 'mobile');
  await rail.tap();
  await expect(page).toHaveURL(/#cotizacion$/);
  await expect(reserveLink(page)).toBeInViewport({ ratio: 1 });
  await screenshot(page, 'mobile-quote');
});

test('failed renderer still shows the staged car and completes quote transfer', async (t) => {
  const page = await visit(t, 'about:blank', { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /^webgl/.test(type) ? null : getContext.call(this, type, ...args);
    };
  });
  await page.goto(new URL('servicios/', base).href, { waitUntil: 'domcontentloaded' });
  const cfg = configurator(page);
  await expect(cfg.locator('.gg-studio')).toHaveAttribute('data-status', 'fallback');
  await expect(cfg.locator('.gg-studio-still')).toBeVisible();
  await expect.poll(() => cfg.locator('.gg-studio-still').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(cfg.getByText('La vista 3D no está disponible.', { exact: false })).toBeVisible();
  await screenshot(page, 'fallback');
  await startTransfer(page);
  await reserveLink(page).click();
  await hydrated(page, 'LavadoBooking');
  await expectSummary(page, { Auto: 'Camioneta o SUV', Lavado: 'Gloss Signature', Total: '$ 44.900', Seña: '$ 9.000' });
});

test('complete treatment pricing and additional prices are readable without scripts', async (t) => {
  const page = await visit(t, 'servicios/', { javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const prices = page.getByRole('table', { name: /Precios finales por vehículo/ });
  await expect(prices.getByRole('row', { name: /Camioneta o SUV/ })).toHaveText('Camioneta o SUV$ 44.900$ 68.900$ 117.900');
  await expect(page.getByRole('heading', { name: 'Corrección + cerámico', exact: true })).toBeVisible();
  await expect(page.getByText('+ $ 54.900', { exact: true })).toHaveCount(2);
  await expect(reserveLink(page)).toHaveAttribute('href', new URL('reservar/', base).pathname + '?vehiculo=compacto&tratamiento=express');
  await page.setViewportSize({ width: 1440, height: 900 });
  await screenshot(page.locator('.gg-services-catalog'), 'catalog');
});
