import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const base = new URL(process.env.GG_APP_URL ?? 'http://localhost:3031/');
const evidence = process.env.GG_CARE_EVIDENCE;
const configured = 'reservar/?vehiculo=camioneta&tratamiento=premium&extra=vapor&extra=detalle&total=1';
const defaults = { Auto: 'Compacto', Lavado: 'Gloss Integral', Extras: 'Ninguno', Total: '$ 52.900', Seña: '$ 10.600' };
const custom = { Auto: 'Camioneta o SUV', Lavado: 'Gloss Cerámica', Extras: 'Higienización con vapor, Corrección + cerámico', Total: '$ 194.700', Seña: '$ 38.900' };
let browser;

before(async () => {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
});
after(async () => { await browser?.close(); });

async function visit(t, path, width = 1152, options = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 720 }, hasTouch: width < 768, isMobile: width < 768,
    reducedMotion: 'reduce', ...options,
  });
  const errors = [];
  const actions = [];
  const localDocuments = [];
  await context.route('**/*', (route) => {
    const request = route.request();
    const { origin, hostname, pathname } = new URL(request.url());
    if (origin === base.origin && pathname.endsWith('/astro/runtime/client/dev-toolbar/entrypoint.js')) {
      return route.fulfill({ contentType: 'text/javascript', body: '' });
    }
    const document = request.resourceType() === 'document';
    if (!['GET', 'HEAD'].includes(request.method()) || hostname === 'wa.me' || hostname.endsWith('whatsapp.com') || (document && origin !== base.origin)) {
      actions.push([request.method(), request.url()]);
      return route.abort();
    }
    if (document) localDocuments.push(request.url());
    return route.continue();
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(actions, []);
  });
  const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' });
  assert.equal(response.status(), 200);
  return { page, localDocuments };
}

const wizard = (page) => page.locator('#reserva');
const button = (booking, name) => booking.getByRole('button', { name, exact: true });
const slot = (booking) => booking.getByRole('button', { name: /Jueves 20 11:30/ });
const pass = (booking) => booking.locator('.wm-ticket');
const shot = (page, name) => evidence && page.screenshot({ path: `${evidence}/reservar-${name}.png`, animations: 'disabled' });
const hydrate = (page, name = 'LavadoBooking') => page.locator(`astro-island[component-url*="${name}"]:not([ssr])`).waitFor({ state: 'attached' });

async function recap(booking, expected) {
  for (const [label, value] of Object.entries(expected)) {
    const row = booking.locator('aside dt').getByText(label, { exact: true }).locator('xpath=following-sibling::dd');
    await expect(row).toHaveText(value);
  }
}

async function centerClick(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  assert.ok(box, 'recorder target has a bounding box');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  assert.ok(await locator.evaluate((element, point) => element.contains(document.elementFromPoint(...point)), [x, y]),
    `center click lands on ${await locator.innerText()} at (${x}, ${y})`);
  await page.mouse.click(x, y);
}

async function fillRequired(booking) {
  await booking.getByLabel('Nombre y apellido', { exact: true }).fill('Cliente de prueba');
  await booking.getByLabel('Teléfono', { exact: true }).fill('00 0000 0000');
  await booking.getByLabel('Patente del auto', { exact: true }).fill('MUESTRA');
}

async function expectLocalPass(booking, details) {
  await expect(booking.getByText('Reservado (demo)', { exact: true })).toBeVisible();
  await expect(pass(booking)).toHaveCount(1);
  await expect(pass(booking)).toContainText(/GG-\d{5}/);
  for (const value of [...Object.values(details), 'Jueves 20 11:30', 'Cliente de prueba', '00 0000 0000', 'MUESTRA', 'Demo: no se envían datos.']) {
    await expect(pass(booking)).toContainText(value);
  }
}

async function expectDraft(page, booking, message, personal = []) {
  const summary = booking.getByText('Ver borrador de consulta', { exact: true });
  await expect(summary).toBeVisible();
  const preview = summary.locator('..');
  await expect(preview).not.toHaveAttribute('open', '');
  const url = page.url();
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(preview).toHaveAttribute('open', '');
  await expect(preview.getByText(message, { exact: true })).toBeVisible();
  await expect(preview.getByText('Sin destinatario. El mensaje no se envía.', { exact: true })).toBeVisible();
  await expect(preview.locator('a, form')).toHaveCount(0);
  for (const value of personal) await expect(preview).not.toContainText(value);
  await expect(page).toHaveURL(url);
  await summary.press('Enter');
  await expect(preview).not.toHaveAttribute('open', '');
}

test('T2: booking drafts keep the slot and exclude personal fields without leaving the demo', async (t) => {
  const { page, localDocuments } = await visit(t, configured, 390);
  await hydrate(page);
  const booking = wizard(page);
  const draft = 'Hola, quisiera consultar por Gloss Cerámica. Vehículo: Camioneta o SUV.';
  await expectDraft(page, booking, draft);
  await button(booking, 'Elegir el lavado').click();
  await button(booking, 'Elegir el turno').click();
  await slot(booking).click();
  const personal = ['Cliente de prueba', '00 0000 0000', 'MUESTRA', 'cliente@example.invalid'];
  for (const [index, label] of ['Nombre y apellido', 'Teléfono', 'Patente del auto', 'Email (opcional)'].entries()) {
    await booking.getByLabel(label, { exact: true }).fill(personal[index]);
  }
  const scheduledDraft = `${draft} Turno: Jueves 20 11:30.`;
  await expectDraft(page, booking, scheduledDraft, personal);
  await button(booking, 'Confirmar y ver mi pase').click();
  await expect(pass(booking)).toContainText('Jueves 20 11:30');
  await expectDraft(page, booking, scheduledDraft, personal);
  assert.deepEqual(localDocuments, [new URL(configured, base).href]);
});

test('retains original route defaults, recorder booking selectors, calculation, pass and reset', async (t) => {
  const { page } = await visit(t, 'reservar/');
  await hydrate(page);
  const booking = wizard(page);
  await booking.locator('.gg-booking-shell').scrollIntoViewIfNeeded();
  await recap(booking, defaults);
  await centerClick(page, booking.locator('label:has(input[value="camioneta"])'));
  await centerClick(page, button(booking, 'Elegir el lavado'));
  await expect(booking.getByText('Total del lavado', { exact: true })).toBeVisible();
  await recap(booking, { Auto: 'Camioneta o SUV', Lavado: 'Gloss Integral', Total: '$ 68.900', Seña: '$ 13.800' });
  await centerClick(page, button(booking, 'Elegir el turno'));
  await centerClick(page, slot(booking));
  await page.mouse.wheel(0, 320);
  await fillRequired(booking);
  await expect(booking.getByText('Seña (20%)', { exact: true })).toBeVisible();
  await centerClick(page, button(booking, 'Confirmar y ver mi pase'));
  await expectLocalPass(booking, { Auto: 'Camioneta o SUV', Lavado: 'Gloss Integral', Total: '$ 68.900', Seña: '$ 13.800' });
  await expectDraft(page, booking, 'Hola, quisiera consultar por Gloss Integral. Vehículo: Camioneta o SUV. Turno: Jueves 20 11:30.', ['Cliente de prueba', '00 0000 0000', 'MUESTRA']);
  await button(booking, 'Reservar otro lavado').click();
  await expect(pass(booking)).toHaveCount(0);
  await recap(booking, { Auto: 'Camioneta o SUV', Lavado: 'Gloss Integral', Extras: 'Ninguno', Turno: '-' });
  await expect(page).toHaveURL(new URL('reservar/', base).href);
});

for (const width of [1152, 390]) {
  for (const [mode, route, details] of [['directa', 'reservar/', defaults], ['configurada', configured, custom]]) {
    test(`${width} ${mode}: catches invalid fields and missing slot, preserves edits, and shows the local Care Pass`, async (t) => {
      const { page, localDocuments } = await visit(t, route, width, { reducedMotion: width === 390 ? 'no-preference' : 'reduce' });
      await hydrate(page);
      const booking = wizard(page);
      const step = (n) => booking.locator('[aria-current="step"]').filter({ hasText: new RegExp(`^0${n}`) });
      const submit = button(booking, 'Confirmar y ver mi pase');
      const assertRejected = async () => {
        await expect(pass(booking)).toHaveCount(0);
        await recap(booking, { ...details, Estado: 'Paso 3 de 4', Código: '-' });
        await expect(page).toHaveURL(new URL(route, base).href);
        assert.deepEqual(localDocuments, [new URL(route, base).href]);
      };
      await recap(booking, details);
      if (mode === 'directa') await shot(page, `${width}-entrada`);
      await button(booking, 'Elegir el lavado').click();
      await button(booking, 'Elegir el turno').click();
      const name = booking.getByLabel('Nombre y apellido');
      await name.fill('   ');
      await submit.click();
      await expect(booking.getByText('El nombre y apellido son obligatorios.', { exact: true })).toBeVisible({ timeout: 1200 });
      await expect(name).toHaveAttribute('aria-invalid', 'true');
      await expect(name).toBeFocused();
      await expect(booking.getByText('El teléfono es obligatorio.', { exact: true })).toBeVisible();
      await expect(booking.getByText('La patente es obligatoria.', { exact: true })).toBeVisible();
      await expect(step(3)).toHaveCount(1);
      await assertRejected();
      await fillRequired(booking);
      const email = booking.getByLabel('Email (opcional)');
      await email.fill('demo@');
      await email.press('Tab');
      await expect(booking.getByText('El email debe tener un formato válido.', { exact: true })).toBeVisible();
      await submit.click();
      await expect(email).toHaveAttribute('aria-invalid', 'true');
      await expect(email).toBeFocused();
      await assertRejected();
      await email.fill('cliente@example.invalid');
      await submit.click();
      await expect(booking.getByText('Falta seleccionar un horario.', { exact: true })).toBeVisible();
      await expect(booking.getByRole('button', { name: /Jueves 20 09:00/ })).toBeFocused();
      await recap(booking, { Turno: '-' });
      await assertRejected();
      await slot(booking).click();
      await expect(slot(booking)).toHaveAttribute('aria-pressed', 'true');
      await expect(booking.getByText('Falta seleccionar un horario.', { exact: true })).toHaveCount(0);
      await button(booking, 'Volver').click();
      await expect(step(2)).toHaveCount(1);
      await expect(booking.getByRole('heading', { name: 'Tratamiento y extras' })).toBeFocused();
      if (mode === 'configurada') await shot(page, `${width}-tratamiento`);
      await button(booking, 'Elegir el turno').click();
      await expect(name).toHaveValue('Cliente de prueba');
      await expect(email).toHaveValue('cliente@example.invalid');
      await expect(slot(booking)).toHaveAttribute('aria-pressed', 'true');
      await recap(booking, { ...details, Turno: 'Jueves 20 11:30' });
      if (mode === 'directa' && evidence) {
        await shot(page, `${width}-turno`);
        await submit.evaluate((element) => element.scrollIntoView({ block: 'center' }));
        await shot(page, `${width}-datos`);
      }
      await centerClick(page, submit);
      await expect(step(4)).toHaveCount(1);
      await expectLocalPass(booking, details);
      await expect(pass(booking).getByRole('heading', { name: 'Care Pass' })).toBeFocused();
      await expect(pass(booking)).toBeInViewport({ ratio: 0.95 });
      await expectDraft(page, booking, `Hola, quisiera consultar por ${details.Lavado}. Vehículo: ${details.Auto}. Turno: Jueves 20 11:30.`,
        ['Cliente de prueba', '00 0000 0000', 'MUESTRA', 'cliente@example.invalid']);
      await expect(page).toHaveURL(new URL(route, base).href);
      assert.deepEqual(localDocuments, [new URL(route, base).href]);
      await shot(page, `${width}-pase-${mode}`);
    });
  }
}

test('the home embeds the same complete flow, ignoring booking query, and the legal link still navigates and returns', async (t) => {
  const home = '?vehiculo=camioneta&tratamiento=premium#reserva';
  const { page } = await visit(t, home, 390);
  await hydrate(page);
  const booking = wizard(page);
  await expect(booking.locator('.gg-booking-shell')).toHaveCount(1);
  await recap(booking, defaults);
  await button(booking, 'Elegir el lavado').click();
  await button(booking, 'Elegir el turno').click();
  await slot(booking).click();
  await fillRequired(booking);
  await centerClick(page, button(booking, 'Confirmar y ver mi pase'));
  await expectLocalPass(booking, defaults);
  await shot(page, '390-inicio-pase');
  await page.locator('footer').getByRole('link', { name: 'Términos y condiciones' }).click();
  await expect(page).toHaveURL(/\/legal\/?#terminos$/);
  await expect(page.locator('#terminos')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(new URL(home, base).href);
  await expect(wizard(page).locator('.gg-booking-shell')).toBeVisible();
});

test('booking and pass fit at the specified widths; the recorder quote tap still reaches Camioneta', async (t) => {
  const { page } = await visit(t, 'servicios/');
  await hydrate(page, 'Configurador');
  const config = page.locator('.gg-configurator');
  await config.locator('.gg-fieldset').first().evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 120));
  await centerClick(page, config.locator('label:has(input[value="camioneta"])'));
  await expect(config.locator('.gg-total dd')).toHaveText('$ 44.900');
  await expect(config.locator('.gg-deposit dd')).toHaveText('$ 9.000');
  await page.goto(new URL('reservar/', base).href, { waitUntil: 'domcontentloaded' });
  await hydrate(page);
  const booking = wizard(page);
  async function fit() {
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 720 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no horizontal overflow at ${width}px`);
    }
  }
  await fit();
  const initialSize = booking.locator('input[value="compacto"]');
  await initialSize.press('ArrowDown');
  await expect(booking.locator('input[value="camioneta"]')).toBeChecked();
  await booking.locator('input[value="camioneta"]').press('ArrowUp');
  await expect(initialSize).toBeChecked();
  await button(booking, 'Elegir el lavado').click();
  await fit();
  await button(booking, 'Elegir el turno').click();
  await fit();
  await slot(booking).click();
  await fillRequired(booking);
  await button(booking, 'Confirmar y ver mi pase').click();
  await expect(pass(booking)).toBeVisible();
  await fit();
});
