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

test('04 catalogue has a canonical solutions URL', async ({ page }) => {
  expect((await page.goto('/soluciones/?rubro=salud#soluciones')).status()).toBe(200);
  const canonical = new URL(await page.locator('link[rel="canonical"]').getAttribute('href'));
  expect(canonical.pathname + canonical.search + canonical.hash).toBe('/soluciones/');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical.href);
  await expect(openGroups(page)).toHaveAttribute('id', 'grupo-salud');
});

test('04 former catalogue forwards the entire query and fragment without another history entry', async ({ page }) => {
  await page.goto('/');
  await page.goto('/demos?rubro=salud&source=correo%20viejo#catalogue');
  await expect(page).toHaveURL('/soluciones/?rubro=salud&source=correo%20viejo#catalogue');
  await expect(openGroups(page)).toHaveAttribute('id', 'grupo-salud');
  await underHeader(page, '#grupo-salud > summary');
  await page.goBack();
  await expect(page).toHaveURL('/');
  await page.goto('/demos/?source=e2e#privacidad');
  await expect(page).toHaveURL('/soluciones/?source=e2e#privacidad');
  await expect(page.locator('footer details#legal')).toHaveJSProperty('open', true);
  await underHeader(page, '#privacidad');
});

test('04 sections use the shared canvas and offer native groups and the three approved plans', async ({ page }, info) => {
  expect((await page.goto('/soluciones/')).status()).toBe(200);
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
  await page.goto('/soluciones/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
  if (process.env.CAPTURE_CONTRAPESO === '1') await page.screenshot({ path: info.outputPath('04-catalogue.png') });
  await page.goto('/soluciones/#servicios');
  await underHeader(page, '#servicios');
  await expect(page.locator('#servicios article').last()).toHaveCSS('opacity', '1');
  if (process.env.CAPTURE_CONTRAPESO === '1') await page.screenshot({ path: info.outputPath('04-servicios.png') });
  await page.goto('/soluciones/#contacto');
  await expect(page.getByRole('form', { name: 'Enviar una consulta' })).toHaveCSS('opacity', '1');
  await underHeader(page, '#contacto');
  if (process.env.CAPTURE_CONTRAPESO === '1') await page.screenshot({ path: info.outputPath('04-contacto.png') });
});

test('04 family links, toggles, reload, back and forward restore the requested group', async ({ page: home, context, baseURL }, info) => {
  for (const key of groups) {
    await home.goto(`/soluciones/?rubro=${key}#soluciones`);
    await expect(openGroups(home)).toHaveCount(1);
    await expect(openGroups(home)).toHaveAttribute('id', `grupo-${key}`);
    await underHeader(home, `#grupo-${key} > summary`);
  }
  await home.goto('/');
  const healthURL = '/soluciones/?rubro=salud#soluciones';
  const healthChip = home.locator('#demos').getByRole('link', { name: 'Salud', exact: true });
  await expect(healthChip).toHaveAttribute('href', healthURL);
  await expect(healthChip).not.toHaveAttribute('aria-current', 'true');
  await healthChip.click();
  await expect(home).toHaveURL('/');
  await expect(healthChip).toHaveAttribute('aria-current', 'true');

  await keepContactOffline(context, baseURL); // The opener's page route cannot guard the new tab.
  const [page] = await Promise.all([
    context.waitForEvent('page'),
    healthChip.click({ modifiers: ['ControlOrMeta'] }),
  ]);
  await expect(home).toHaveURL('/');
  await expect(page).toHaveURL(healthURL);
  await expect(openGroups(page)).toHaveAttribute('id', 'grupo-salud');
  await underHeader(page, '#grupo-salud > summary');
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
  await expect(page).toHaveURL('/soluciones/#soluciones');
  await expect(openGroups(page)).toHaveCount(0);
  await page.locator('#grupo-multiservicios > summary').click();
  await expect(page).toHaveURL('/soluciones/?rubro=multiservicios#soluciones');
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
  await page.goto('/soluciones/#contacto');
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
  await page.route(new URL('/soluciones/', baseURL).href, async (route) => {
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
  await page.goto('/soluciones/#contacto');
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
    await expect(page).toHaveURL(`/soluciones/#${target}`);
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
      await page.goto('/soluciones/#soluciones');
      await expect(page.getByRole('heading', { level: 1, name: 'Demos por rubro' })).toHaveCSS('opacity', '1');
      await underHeader(page, '#soluciones');
      await expect(openGroups(page)).toHaveCount(0);
      await page.locator('#grupo-salud > summary').press('Enter');
      await expect(page.getByRole('link', { name: /Ver demo en vivo: Estética/ })).toBeVisible();
      if (mode === 'no JS') {
        await page.goto('/demos/');
        await page.getByRole('main').getByRole('link', { name: 'Ir a Soluciones' }).click();
        await expect(page).toHaveURL('/soluciones/');
        await expect(page.getByRole('heading', { level: 1, name: 'Demos por rubro' })).toBeVisible();
        await page.goto('/contacto/');
        await page.getByRole('main').getByRole('link', { name: 'Ir a Contacto' }).click();
        await expect(page.getByRole('link', { name: 'Preparar correo de consulta' })).toHaveAttribute('href', /^mailto:/);
        await expect(page.getByRole('link', { name: 'Escribinos por WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\//);
      }
      await page.goto('/soluciones/#legal');
      const legal = page.locator('#legal');
      if (mode === 'no JS') await legal.locator('summary').click();
      await expect(legal.getByRole('heading', { name: 'Términos y condiciones' })).toBeVisible();
      await underHeader(page, '#legal');
    } finally {
      await context.close();
    }
  });
}
