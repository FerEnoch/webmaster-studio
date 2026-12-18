import { test as offline, expect } from './browser.mjs';
import { test as raw } from '@playwright/test';
import { inventory } from './inventory.mjs';

const enabled = inventory().selected.some(({ name }) => name === 'wm-portfolio');
const groups = ['concesionarios', 'multiservicios', 'salud', 'institucional', 'inmobiliaria', 'estudios-profesionales', 'locales-y-tiendas'];
const openGroups = (page) => page.locator('#catalogue > details[open]');

async function keepContactOffline(context, baseURL) {
  const origin = new URL(baseURL).origin;
  // Page routes don't see a popup's first request; guard the whole context.
  await context.route('**/*', (route) => new URL(route.request().url()).origin === origin
    ? route.fallback()
    : route.abort('blockedbyclient'));
}

async function underHeader(page, target) {
  await expect.poll(() => page.locator(target).evaluate((element) => {
    const top = element.getBoundingClientRect().top;
    return top >= document.querySelector('header').getBoundingClientRect().bottom - 1 && top < innerHeight;
  })).toBe(true);
}

const test = offline;
test.beforeEach(() => test.skip(!enabled, 'Portfolio unchanged'));

test('04 sections use the shared canvas and offer native groups and the three approved plans', async ({ page }, info) => {
  expect((await page.goto('/demos/')).status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demos por rubro');
  await expect(page.locator('main > section')).toHaveCount(3);
  await expect(page.locator('main > section').last()).toHaveAttribute('id', 'contacto');
  await expect(page.locator('#catalogue > details')).toHaveCount(7);
  await expect(openGroups(page)).toHaveCount(0);
  await expect(page.locator('video, iframe')).toHaveCount(0);
  await expect(page.locator('#servicios article h3')).toHaveText(['Página de presentación', 'Sitio con integraciones', 'Mantenimiento']);
  for (const price of ['desde USD 300', 'USD 600 a 1.200', 'USD 30 a 60 / mes']) {
    await expect(page.locator('#servicios').getByText(price, { exact: false })).toHaveCount(1);
  }
  const legal = page.locator('footer details#legal');
  await expect(legal).toHaveJSProperty('open', false);
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Legal' }).click();
  await expect(legal).toHaveJSProperty('open', true);
  await expect(legal.getByRole('heading', { name: 'Política de privacidad' })).toBeVisible();
  await underHeader(page, '#legal');
  if (process.env.CAPTURE_CONTRAPESO === '1') await page.screenshot({ path: info.outputPath('04-legal.png') });
  await page.goto('/demos/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
  if (process.env.CAPTURE_CONTRAPESO === '1') await page.screenshot({ path: info.outputPath('04-catalogue.png') });
  await page.goto('/demos/#servicios');
  await underHeader(page, '#servicios');
  await expect(page.locator('#servicios article').last()).toHaveCSS('opacity', '1');
  if (process.env.CAPTURE_CONTRAPESO === '1') await page.screenshot({ path: info.outputPath('04-servicios.png') });
  await page.goto('/demos/#contacto');
  await expect(page.getByRole('form', { name: 'Enviar una consulta' })).toHaveCSS('opacity', '1');
  await underHeader(page, '#contacto');
  if (process.env.CAPTURE_CONTRAPESO === '1') await page.screenshot({ path: info.outputPath('04-contacto.png') });
});

test('04 family links, toggles, reload, back and forward restore the requested group', async ({ page }, info) => {
  for (const key of groups) {
    await page.goto(`/demos/?rubro=${key}#soluciones`);
    await expect(openGroups(page)).toHaveCount(1);
    await expect(openGroups(page)).toHaveAttribute('id', `grupo-${key}`);
    await underHeader(page, `#grupo-${key} > summary`);
  }
  await page.goto('/');
  await page.locator('#demos a[href="/demos/?rubro=salud#soluciones"]').first().click();
  await expect(page).toHaveURL('/demos/?rubro=salud#soluciones');
  await expect(openGroups(page)).toHaveAttribute('id', 'grupo-salud');
  const health = page.locator('#grupo-salud > summary');
  await expect(health.getByRole('heading', { name: 'Salud' })).toBeVisible();
  const demo = page.getByRole('link', { name: /Ver demo en vivo: Estética/ });
  await expect(demo).toHaveAttribute('href', '/demos/estetica/');
  await expect(health).toHaveCSS('opacity', '1');
  if (process.env.CAPTURE_CONTRAPESO === '1') await page.screenshot({ path: info.outputPath('04-salud.png') });
  await demo.click();
  await expect(page).toHaveURL('/demos/estetica/');
  await page.goBack();
  await expect(openGroups(page)).toHaveAttribute('id', 'grupo-salud');
  await health.click();
  await expect(page).toHaveURL('/demos/#soluciones');
  await expect(openGroups(page)).toHaveCount(0);
  await page.locator('#grupo-multiservicios > summary').click();
  await expect(page).toHaveURL('/demos/?rubro=multiservicios#soluciones');
  await page.reload();
  await expect(openGroups(page)).toHaveAttribute('id', 'grupo-multiservicios');
  await page.goBack();
  await expect(openGroups(page)).toHaveCount(0);
  await page.goBack();
  await expect(openGroups(page)).toHaveAttribute('id', 'grupo-salud');
  await underHeader(page, '#grupo-salud > summary');
  await page.goForward();
  await expect(openGroups(page)).toHaveCount(0);
  await page.goForward();
  await expect(openGroups(page)).toHaveAttribute('id', 'grupo-multiservicios');
});

test('04 contact validates inline and prepares drafts without an outbound request', async ({ page, context, baseURL }) => {
  await keepContactOffline(context, baseURL);
  const requests = [];
  page.on('request', (request) => { if (request.method() === 'POST') requests.push(request.url()); });
  await page.route('**/*', (route) => route.request().method() === 'POST' ? route.abort() : route.fallback());
  await page.addInitScript(() => {
    window.drafts = [];
    window.open = (...args) => { window.drafts.push(args); return null; };
  });
  await page.goto('/demos/#contacto');
  const form = page.getByRole('form', { name: 'Enviar una consulta' });
  const name = form.getByLabel('Tu nombre u organización');
  const email = form.getByLabel('Email', { exact: true });
  const detail = form.getByLabel('¿Qué necesitás desarrollar? (opcional)');
  const primary = form.getByRole('button', { name: 'Enviar por WhatsApp' });
  await expect(form.getByLabel('Industria (opcional)')).toHaveCount(0);
  await expect(page.locator('.wa-hint')).toHaveCount(0);
  await primary.click();
  await expect(form.getByText('Ingresá tu nombre o el de tu organización.', { exact: true })).toBeVisible();
  await expect(form.getByText('Ingresá un teléfono o un email de contacto.', { exact: true })).toBeVisible();
  await expect(name).toBeFocused();
  await name.fill(' Equipo de prueba ');
  await email.fill('email inválido');
  await primary.click();
  await expect(form.getByText('Ingresá un email válido.', { exact: true })).toBeVisible();
  await expect(email).toBeFocused();
  expect(await page.evaluate(() => window.drafts)).toEqual([]);
  expect(requests).toEqual([]);
  await email.fill('demo@example.com');
  await detail.fill('x'.repeat(2001));
  await primary.click();
  await expect(form.getByText('El detalle puede tener hasta 2000 caracteres.', { exact: true })).toBeVisible();
  await expect(detail).toBeFocused();
  await expect(detail).toHaveValue('x'.repeat(2001));
  expect(await page.evaluate(() => window.drafts)).toEqual([]);
  expect(requests).toEqual([]);
  await detail.fill('Catálogo & agenda');
  const mail = new URL(await form.getByRole('link', { name: 'Preparar correo de consulta' }).getAttribute('href'));
  expect(mail.pathname).toBe('ferenoch.dev@gmail.com');
  expect(mail.searchParams.get('subject')).toBe('Consulta desde la web de Webmaster Studio');
  expect(mail.searchParams.get('body')).toBe('Nombre: Equipo de prueba\nEmail: demo@example.com\n\nConsulta:\nCatálogo & agenda');
  await primary.click();
  const [[href, target, features]] = await page.evaluate(() => window.drafts);
  const wa = new URL(href);
  expect(wa.origin + wa.pathname).toBe('https://wa.me/5493426121468');
  expect(wa.searchParams.get('text')).toBe('Hola, quisiera consultar por un proyecto y solicitar una cotización a Webmaster Studio. Nombre: Equipo de prueba. Email: demo@example.com. Proyecto: Catálogo & agenda. También me interesa evaluar una demo rápida.');
  expect([target, features]).toEqual(['_blank', 'noopener,noreferrer']);
  await expect(form.getByRole('alert')).toHaveCount(0);
  expect(requests).toEqual([]);
});

test('04 configured Worker keeps its JSON contract and feedback with a loopback mock', async ({ page, context, baseURL }) => {
  await keepContactOffline(context, baseURL);
  const posts = [];
  const path = '/__e2e_contact_mock__';
  await page.addInitScript(() => {
    window.drafts = [];
    window.open = (...args) => { window.drafts.push(args); return null; };
  });
  // Configure only the browser's loopback response. No real endpoint is contacted.
  await page.route(new URL('/demos/', baseURL).href, async (route) => {
    const response = await route.fetch({ maxRedirects: 0 });
    const html = await response.text();
    const emptyEndpoint = /\bdata-endpoint(?:="")?(?=\s|>)/;
    expect(html).toMatch(emptyEndpoint);
    await route.fulfill({ response, body: html.replace(emptyEndpoint, `data-endpoint="${path}"`) });
  });
  await page.route(new URL(path, baseURL).href, async (route) => {
    const request = route.request();
    posts.push({ method: request.method(), contentType: request.headers()['content-type'], data: request.postDataJSON() });
    await route.fulfill({ status: posts.length === 1 ? 503 : 200, json: {} });
  });
  await page.route('**/*', (route) => {
    if (route.request().method() === 'POST' && route.request().url() !== new URL(path, baseURL).href) return route.abort();
    return route.fallback();
  });
  await page.goto('/demos/#contacto');
  const primary = page.getByRole('form', { name: 'Enviar una consulta' }).getByRole('button');
  await page.getByLabel('Tu nombre u organización').fill('Prueba');
  await page.getByLabel('Teléfono', { exact: true }).fill('000123456');
  await page.getByLabel('¿Qué necesitás desarrollar? (opcional)').fill('Agenda');
  await primary.click();
  const status = page.locator('#contact-status');
  await expect(status).toHaveText('No se pudo enviar la consulta. Probá de nuevo o escribinos por WhatsApp.');
  await expect(page.getByLabel('Tu nombre u organización')).toHaveValue('Prueba');
  await expect(primary).toBeEnabled();
  await primary.click();
  await expect(status).toHaveText('Consulta enviada. Te respondemos en 24-48 h hábiles.');
  const request = { method: 'POST', contentType: 'application/json', data: { nombre: 'Prueba', telefono: '000123456', email: '', detalle: 'Agenda', sitio: '' } };
  expect(posts).toEqual([request, request]);
  expect(await page.evaluate(() => window.drafts)).toEqual([]);
});

test('04 old route and legal fragment links still reach the new surface', async ({ page }) => {
  for (const [source, target] of [['/servicios/', 'servicios'], ['/contacto/', 'contacto'], ['/legal/', 'legal'], ['/legal/#terminos', 'terminos'], ['/legal/#privacidad', 'privacidad'], ['/legal/#precios', 'precios'], ['/legal/#defensa', 'defensa']]) {
    await page.goto(source);
    await expect(page).toHaveURL(`/demos/#${target}`);
    await underHeader(page, `#${target}`);
  }
  await page.goto('/#demo');
  await expect(page.locator('#contacto').getByRole('link', { name: 'Solicitar cotización' })).toBeInViewport();
});

for (const mode of ['blocked GSAP', 'reduced motion', 'no JS']) {
  raw(`04 remains usable with ${mode}`, async ({ browser, baseURL, viewport, isMobile, hasTouch, deviceScaleFactor }) => {
    raw.skip(!enabled, 'Portfolio unchanged');
    const context = await browser.newContext({
      baseURL, viewport, isMobile, hasTouch, deviceScaleFactor,
      javaScriptEnabled: mode !== 'no JS', reducedMotion: mode === 'reduced motion' ? 'reduce' : 'no-preference',
    });
    try {
      await context.route('**/*', (route) => {
        const url = new URL(route.request().url());
        return url.origin !== new URL(baseURL).origin || (mode === 'blocked GSAP' && /\/vendor\/(gsap|ScrollTrigger)/.test(url.pathname)) ? route.abort() : route.continue();
      });
      const page = await context.newPage();
      await page.goto('/demos/#soluciones');
      await expect(page.getByRole('heading', { level: 1, name: 'Demos por rubro' })).toHaveCSS('opacity', '1');
      await underHeader(page, '#soluciones');
      await expect(openGroups(page)).toHaveCount(0);
      await page.locator('#grupo-salud > summary').press('Enter');
      await expect(page.getByRole('link', { name: /Ver demo en vivo: Estética/ })).toBeVisible();
      if (mode === 'no JS') {
        await page.goto('/contacto/');
        await page.getByRole('main').getByRole('link', { name: 'Ir a Contacto' }).click();
        await expect(page.getByRole('link', { name: 'Preparar correo de consulta' })).toHaveAttribute('href', /^mailto:/);
        await expect(page.getByRole('link', { name: 'Escribinos por WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\//);
      }
      await page.goto('/demos/#legal');
      const legal = page.locator('#legal');
      if (mode === 'no JS') await legal.locator('summary').click();
      await expect(legal.getByRole('heading', { name: 'Términos y condiciones' })).toBeVisible();
      await underHeader(page, '#legal');
    } finally {
      await context.close();
    }
  });
}
