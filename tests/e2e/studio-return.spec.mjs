import { test, expect } from './browser.mjs';
import { inventory, owner } from './inventory.mjs';

const scope = inventory();
const demos = scope.apps.filter((app) => app.base.startsWith('/demos/'));
const studio = scope.apps.find((app) => app.base === '/');
const namedLink = (within, name) => within.getByRole('link', { name, exact: true });
const studioHeading = (page) => page.getByRole('heading', { level: 1, name: /Estudio de\s+Desarrollo\s+de Software/i });
const skipUnchanged = (app) => test.skip(!scope.selected.includes(app), `Unchanged ${app.name}: ${scope.reason}`);
// These demos have their own navigation and local contact experiences, not a WhatsApp channel.
const headers = new Map([
  ['wm-locales-catalogo', {
    brand: 'TELAR · Inicio', menu: 'Abrir menu', panel: 'nav', internal: 'Catálogo', route: 'catalogo/',
    heading: 'Visita al local', detail: 'No hay un canal de atención activo.', dataOpen: true,
  }],
  ['wm-estetica', {
    brand: 'LUMEN · Inicio', menu: 'Menú de navegación', panel: 'navigation', internal: 'Estética', route: 'estetica/',
    heading: 'Contacto', detail: 'simular una reserva sin enviar mensajes.', booking: 'Reservar turno',
  }],
  ['wm-universidad', {
    brand: 'Universidad Alta · Inicio', menu: 'Menú', panel: 'navigation', internal: 'Carreras', route: 'carreras/',
    heading: 'Contacto', detail: 'No se envían datos ni se inicia una conversación real.', ribbon: true,
  }],
  ['wm-lavadero-premium', {
    brand: 'GLOSS & GLASS Demo de portfolio', menu: 'Menú', panel: 'wm-menu-mobile', internal: 'Servicios', route: 'servicios/',
    heading: 'Horarios y consultas', detail: 'Sin atención comercial ni llamadas.', booking: 'Reservar lavado',
    wordmark: 'GLOSS & GLASS', dataOpen: true,
  }],
  ['wm-inmobiliaria-premium', {
    brand: 'Estudio Real State', menu: 'Abrir menú', panel: 'mobile-navigation', internal: 'Propiedades', route: 'propiedades/',
    mobileNav: 'Menú de navegación', action: 'Simular visita', target: 'propiedades/casa-laguna-nordelta/#visita',
    heading: 'Casa Laguna', detail: 'La simulación no genera una cita ni solicita datos de contacto.', dataOpen: true,
  }],
]);

function controls(page, custom) {
  const header = custom ? page.getByRole('banner') : page.locator('[data-wm-header]');
  const brand = custom ? namedLink(header, custom.brand) : header.locator('a').first();
  const menu = custom ? header.locator(`button[aria-controls="${custom.panel}"]`)
    : page.getByRole('button', { name: 'Abrir menu', exact: true });
  const panel = custom ? header.locator(`#${custom.panel}`) : page.locator('[data-wm-menu-panel]');
  return { header, brand, menu, panel, link: namedLink(header, 'Ir a Webmaster Studio') };
}

async function closedMenu(page, custom) {
  if (custom) await expect(controls(page, custom).menu).toHaveAttribute('aria-expanded', 'false');
  if (!custom || custom.dataOpen) await expect(page.locator('[data-wm-menu-panel]')).toHaveAttribute('data-open', 'false');
}

async function visibleReturn(page, custom) {
  const { header, brand, link } = controls(page, custom);
  await expect(link).toBeVisible();
  await expect(link).toBeInViewport({ ratio: 1 });
  await expect(link).toHaveText(/^Ir a Webmaster Studio\s*↗$/);
  await expect(link.locator('[aria-hidden="true"]')).toHaveText('↗');
  expect(await link.evaluate((node) => node.closest('nav'))).toBeNull();
  const display = !custom ? header.locator('a.wm-display').first()
    : custom.wordmark ? brand.getByText(custom.wordmark, { exact: true }) : brand;
  const family = (node) => getComputedStyle(node).fontFamily;
  expect(await link.evaluate(family)).toBe(await display.evaluate(family));
  const box = await link.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);
  await expect(link).toHaveAttribute('href', '/');
  await expect(link).toHaveAttribute('data-astro-reload', '');
  await closedMenu(page, custom);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  return link;
}

async function returnHome(page, custom, keyboard = false) {
  const { brand, link } = controls(page, custom);
  // Alta's demo ribbon precedes the brand. Traverse from the preceding skip link there.
  const start = custom?.ribbon ? namedLink(page, 'Saltar al contenido') : brand;
  await start.focus();
  for (let i = 0; i < 20 && !(await link.evaluate((node) => node === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(link).toBeFocused();
  expect(await link.evaluate((node) => getComputedStyle(node).outlineStyle)).not.toBe('none');
  await page.evaluate(() => { window.__studioReturnDocument = true; });
  if (keyboard) await page.keyboard.press('Enter');
  else await link.click();
  await expect(page).toHaveURL('/');
  await expect(studioHeading(page)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ir a Webmaster Studio', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => window.__studioReturnDocument)).toBeUndefined();
}

for (const app of demos) {
  const custom = headers.get(app.name);
  const contact = app.name === 'wm-tiendas-ecommerce' ? { heading: 'Hablamos', detail: 'hola@trama.ejemplo' } : custom;

  test(`${app.name}: top action returns to the real studio with a full reload`, async ({ page }) => {
    skipUnchanged(app);
    expect((await page.goto(app.base)).status()).toBe(200);
    await visibleReturn(page, custom);
    await returnHome(page, custom);
  });

  test(`${app.name}: small widths keep brand, return and menu/CTA usable`, async ({ page }) => {
    skipUnchanged(app);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto(app.base);
    const link = await visibleReturn(page, custom);
    const { header, brand, menu, panel } = controls(page, custom);
    const adjacent = [brand, menu];
    if (custom) await expect(menu).toHaveAccessibleName(custom.menu);
    if (custom?.booking) {
      const booking = namedLink(header, custom.booking);
      await expect(booking).toHaveAttribute('href', app.base + 'reservar/');
      adjacent.push(booking);
    }
    if (custom?.action) adjacent.push(namedLink(header, 'Favoritos (0)'));
    if (app.name === 'wm-locales-catalogo') adjacent.push(header.getByRole('button', { name: /Guardadas/ }));
    if (app.name === 'wm-tiendas-ecommerce') {
      adjacent.push(page.getByRole('link', { name: 'Ver carrito', exact: true }));
    }
    const a = await link.boundingBox();
    for (const control of adjacent) {
      await expect(control).toBeVisible();
      await expect(control).toBeInViewport({ ratio: 1 });
      const b = await control.boundingBox();
      expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y,
        'return action must not overlap brand or menu').toBe(true);
    }
    if (contact) {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      const contactLink = namedLink(panel, contact.action ?? 'Contacto');
      const target = app.base + (contact.target ?? 'contacto/');
      await expect(panel).toBeHidden();
      if (custom?.ribbon) {
        await menu.click();
        await expect(menu).toHaveAttribute('aria-expanded', 'true');
        await expect(panel).toBeVisible();
        await header.getByText('Demo 09 · Institución ficticia', { exact: true }).click();
        await expect(menu).toHaveAttribute('aria-expanded', 'false');
        await expect(panel).toBeHidden();
      }
      await menu.focus();
      await menu.press('Enter');
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      await expect(contactLink).toBeVisible();
      await contactLink.focus();
      await contactLink.press('Escape');
      await expect(menu).toBeFocused();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await expect(panel).toBeHidden();
      await menu.click();
      await expect(contactLink).toHaveAttribute('href', target);
      if (app.name === 'wm-lavadero-premium') {
        await expect(namedLink(panel, 'Consulta de prueba')).toHaveAttribute('href', app.base + 'contacto/#consulta');
      }
      await contactLink.click();
      await expect(page).toHaveURL(target);
      await expect(page.getByRole('heading', { level: 1, name: contact.heading })).toBeVisible();
      await expect(page.getByRole('main')).toContainText(contact.detail);
      await expect(panel).toBeHidden();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      if (!custom || custom.dataOpen) await expect(panel).toHaveAttribute('data-open', 'false');
      if (contact.action) {
        await expect(page.getByRole('form', { name: 'Simulador de visita' })).toBeInViewport();
        return;
      }
      await menu.click();
      await expect(contactLink).toHaveAttribute('aria-current', 'page');
      return;
    }
    await menu.click();
    await expect(page.getByRole('navigation', { name: 'Menu mobile', exact: true })
      .getByRole('link').first()).toBeVisible();
    await expect(page.locator('[data-wm-menu-panel]').getByRole('link', { name: 'Escribir por WhatsApp', exact: true })).toBeVisible();
  });

  test(`${app.name}: original navigation, active state, brand and contact remain intact`, async ({ page, isMobile }) => {
    skipUnchanged(app);
    await page.goto(app.base);
    const { header, menu, panel } = controls(page, custom);
    const brand = custom ? namedLink(header, custom.brand) : header.getByRole('link').first();
    await expect(brand).toHaveAttribute('href', app.base);
    const mobileNav = custom?.mobileNav ?? (contact ? 'Principal' : 'Menu mobile');
    const nav = page.getByRole('navigation', { name: isMobile ? mobileNav : 'Principal', exact: true });
    if (contact) {
      if (custom && isMobile) await menu.click();
      const action = namedLink(contact.action ? header : nav, contact.action ?? 'Contacto');
      await expect(action).toBeVisible();
      await expect(action).toHaveAttribute('href', app.base + (contact.target ?? 'contacto/'));
      await expect(header.getByRole('link', { name: /WhatsApp/i, includeHidden: true })).toHaveCount(0);
      await expect(header.locator('a[href*="wa.me"], a[href*="whatsapp.com"]')).toHaveCount(0);
    } else if (isMobile) await header.getByRole('button', { name: 'Abrir menu', exact: true }).click();
    else await expect(header.getByRole('link', { name: 'WhatsApp', exact: true })).toBeVisible();
    const internal = custom ? namedLink(nav, custom.internal) : nav.getByRole('link').filter({ hasNotText: /^Inicio$/ }).first();
    const href = await internal.getAttribute('href');
    if (custom) expect(href).toBe(app.base + custom.route);
    expect(owner(href)).toBe(app);
    await internal.click();
    await expect(page).toHaveURL(href);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await expect(header.getByRole('navigation', { name: 'Principal', exact: true, includeHidden: true })
      .locator('a[aria-current="page"]')).toHaveAttribute('href', href);
    if (isMobile && custom) {
      await expect(panel).toBeHidden();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await menu.click();
      await expect(internal).toHaveAttribute('aria-current', 'page');
      await internal.press('Escape');
      await expect(menu).toBeFocused();
    }
    if (isMobile) await closedMenu(page, custom);
    await brand.click();
    await expect(page).toHaveURL(app.base);
    if (custom) await returnHome(page, custom, true);
  });
}

test('return remains available after exploring an internal demo page', async ({ page }) => {
  const app = demos.find((app) => app.name === 'wm-concesionario');
  skipUnchanged(app);
  const route = app.base + 'financiacion/';
  expect(scope.routes).toContain(route);
  await page.goto(route);
  await expect(page.getByRole('heading', { level: 1, name: 'La cuota, calculada antes de que vengas' })).toBeVisible();
  await visibleReturn(page);
  await returnHome(page);
});

test('studio home and its existing navigation have no self-return action', async ({ page }) => {
  skipUnchanged(studio);
  await page.goto('/');
  await expect(studioHeading(page)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ir a Webmaster Studio', exact: true })).toHaveCount(0);
  const header = page.locator('[data-wm-header]');
  const brand = header.locator('.brand a');
  await expect(brand).toHaveAttribute('href', '/#hero');
  const nav = page.getByRole('navigation', { name: 'Secciones', exact: true });
  const services = nav.getByRole('link', { name: 'Servicios', exact: true });
  await expect(services).toHaveAttribute('href', '/soluciones/#servicios');
  await services.click();
  await expect(page).toHaveURL('/soluciones/#servicios');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  const secondaryBrand = header.getByRole('link', { name: 'Webmaster Studio.', exact: true });
  await expect(secondaryBrand).toHaveAttribute('href', '/#hero');
  await secondaryBrand.click();
  await expect(page).toHaveURL('/#hero');
  await expect(studioHeading(page)).toBeVisible();
});
