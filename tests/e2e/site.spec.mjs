import { test, expect, hydrate } from './browser.mjs';
import { inventory, owner } from './inventory.mjs';
import { RUBROS, getRubroGroups } from '../../packages/webmaster-kit/rubros.ts';

const scope = inventory();
const groups = getRubroGroups();
const selected = (id) => scope.selected.some((app) => app.name === `wm-${id}`);

const studioAliases = {
  '/demos/': '/soluciones/',
  '/servicios/': '/soluciones/#servicios',
  '/contacto/': '/soluciones/#contacto',
  '/legal/': '/soluciones/#legal',
};

// Always runs, even when a valid warm no-op explicitly skips all app tests.
test('scope inventory is explicit', async ({}, info) => {
  const summary = { mode: process.env.E2E_SCOPE ?? 'all', reason: scope.reason,
    selectedApps: scope.selected.map((app) => app.name), skippedApps: scope.skipped.map((app) => app.name),
    selectedRoutes: scope.selectedRoutes, totalRoutes: scope.routes.length,
    externalScope: 'External media and Google Fonts are blocked, non-gating; local scripts/styles and uncaught JS gate.' };
  console.log(JSON.stringify(summary));
  await info.attach('route-inventory', { body: JSON.stringify(summary, null, 2), contentType: 'application/json' });
  expect(scope.routes.length).toBeGreaterThan(0);
});

for (const route of scope.routes) {
  const app = owner(route);
  test(`render and reload ${app.name} ${route}`, async ({ page }) => {
    test.skip(!scope.selected.includes(app), `Unchanged ${app.name}: ${scope.reason}`);
    const destination = studioAliases[route];
    for (const navigate of [() => page.goto(route), () => page.reload()]) {
      const response = await navigate();
      expect(response.status(), route).toBe(200);
      expect(response.headers()['content-type']).toContain('text/html');
      if (destination) await expect(page).toHaveURL(destination);
      else expect(new URL(page.url()).pathname).toBe(route);
      await expect(page.getByRole('main')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(/\S/);
      // Exercise viewport-triggered islands too, not just static SSR content.
      for (const island of await page.locator('astro-island[client="visible"]').all()) {
        await island.scrollIntoViewIfNeeded();
        await expect(island).not.toHaveAttribute('ssr');
      }
      const assets = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name));
      for (const asset of assets) {
        const url = new URL(asset);
        if (url.origin === new URL(page.url()).origin && url.pathname.includes('/_astro/')) {
          expect(url.pathname.startsWith(app.base + '_astro/'), `asset outside ${app.base}: ${url.pathname}`).toBe(true);
        }
      }
      const links = await page.locator('a[href]').evaluateAll((nodes) => nodes.map((node) => ({ href: node.href, reload: node.hasAttribute('data-astro-reload') })));
      for (const link of links) {
        const url = new URL(link.href);
        if (url.origin === new URL(page.url()).origin && owner(url.pathname) !== app) {
          expect(link.reload, `cross-app link must reload: ${route} -> ${url.pathname}`).toBe(true);
        }
      }
    }
  });
}

for (const app of scope.apps) {
  test(`real missing-page 404 ${app.name}`, async ({ page, request }) => {
    test.skip(!scope.selected.includes(app), `Unchanged ${app.name}`);
    const missing = app.base + '__e2e_missing__/';
    expect((await page.goto(missing)).status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe(missing);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    expect((await request.get(app.base + '_astro/__e2e_missing__.js')).status()).toBe(404);
  });
}

for (const group of groups.filter((group) => ['lavadero', 'arquitectura'].includes(group.id))) {
  test(`legacy family and premium deep links ${group.id} reach their original demos`, async ({ page }) => {
    test.skip(!selected('portfolio'), 'Portfolio unchanged');
    const family = page.locator(`details[data-wm-rubro-grupo="${group.id}"]`);
    await page.goto(`/demos/?rubro=${group.id}`);
    await expect(page).toHaveURL(`/soluciones/?rubro=${group.id}`);
    await expect(family).toHaveJSProperty('open', true);
    for (const demo of group.demos.filter((demo) => demo.id !== group.id)) {
      const deepLink = `?rubro=${demo.id}&source=e2e#catalogue`;
      const address = '/soluciones/' + deepLink;
      const card = family.locator(`[data-wm-rubro-card="${demo.id}"]`);
      await page.goto('/demos/' + deepLink);
      for (const navigate of [async () => {}, () => page.reload()]) {
        await navigate();
        await expect(page).toHaveURL(address);
        await expect(family).toHaveJSProperty('open', true);
        await expect(card.getByRole('heading')).toBeInViewport();
      }
      await card.getByRole('link', { name: /^Ver demo en vivo/ }).click();
      await expect(page).toHaveURL(demo.demoUrl);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    }
  });
}

test('studio home links target slash-terminated demo and section destinations', async ({ page, request }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const main = page.getByRole('main');
  const navHrefs = await page.getByRole('navigation', { name: 'Secciones', exact: true })
    .getByRole('link').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
  expect(navHrefs).toEqual([
    '/#hero', '/soluciones/#soluciones', '/soluciones/#servicios', '/soluciones/#contacto', '#legal',
  ]);
  await expect(main.getByRole('link', { name: 'Ver todas las demos', exact: true }))
    .toHaveAttribute('href', '/soluciones/#soluciones');
  const gallery = main.getByRole('region', { name: 'Desarrollo aplicado' });
  await expect(gallery.getByRole('link', { name: 'Ver Demo interactiva' })).toHaveAttribute('href', '/demos/concesionario/');
  // S2: la banda "Funcionalidades" desapareció y su copy explicativo vive
  // una sola vez, en el intro de "Desarrollo aplicado".
  await expect(main.getByRole('heading', { name: 'Recorridos adaptados a cada actividad' })).toHaveCount(0);
  await expect(page.getByText('solicitudes de turnos, reservas y consultas de presupuesto')).toHaveCount(1);
  for (const href of ['/soluciones/', ...RUBROS.map(({ demoUrl }) => demoUrl)]) {
    const path = new URL(href, 'http://local').pathname;
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type'], path).toContain('text/html');
  }
});

test('studio home keeps the seven canonical family links as fallbacks', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#demos');
  await expect(section.getByRole('heading', { name: 'Soluciones a medida', exact: true })).toBeVisible();
  await expect(section).toContainText('Explorá las posibilidades de tu negocio o empresa a través de demos interactivas.');
  const tabs = section.locator('[data-demo-pill]');
  await expect(tabs).toHaveCount(groups.length);
  const expected = [
    ['Concesionarios', '/soluciones/?rubro=concesionarios#soluciones'],
    ['Multiservicios', '/soluciones/?rubro=multiservicios#soluciones'],
    ['Salud', '/soluciones/?rubro=salud#soluciones'],
    ['Institucional y educativo', '/soluciones/?rubro=institucional#soluciones'],
    ['Inmobiliaria', '/soluciones/?rubro=inmobiliaria#soluciones'],
    ['Estudios profesionales', '/soluciones/?rubro=estudios-profesionales#soluciones'],
    ['Locales y tiendas', '/soluciones/?rubro=locales-y-tiendas#soluciones'],
  ];
  for (const [index, [name, href]] of expected.entries()) {
    await expect(tabs.nth(index)).toHaveText(name);
    await expect(tabs.nth(index)).toHaveAttribute('href', href);
  }
  await expect(section.getByRole('tab')).toHaveCount(0);
  await expect(section.locator('[role="tabpanel"]')).toHaveCount(0);
  await expect(tabs.first()).toHaveAttribute('aria-current', 'true');
  await expect(section.getByRole('link', { name: 'Ver todas las demos', exact: true }))
    .toHaveAttribute('href', '/soluciones/#soluciones');
  // S5: "Ver todas las demos" se lee como botón primario, no como link ghost.
  const todas = section.getByRole('link', { name: 'Ver todas las demos', exact: true });
  await expect(todas).not.toHaveClass(/wm-btn--ghost/);
  await expect(section.locator('[role="progressbar"]')).toHaveAttribute('aria-valuemin', '0');
});

test('studio shows washing and the bar in the standard car wash cover', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/soluciones/?rubro=lavadero')).status()).toBe(200);
  for (const [slug, src] of [
    ['lavadero', '/media/portfolio-demos/lavadero/hero.webp'],
    ['lavadero-premium', '/media/portfolio-demos/lavadero-premium/hero.webp'],
  ]) {
    const cover = page.locator(`[data-wm-rubro-card="${slug}"]`).getByRole('img');
    await expect(cover).toBeVisible();
    await expect(cover).toHaveAttribute('src', src);
    await cover.scrollIntoViewIfNeeded();
    await expect.poll(() => cover.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
    const response = await page.request.get(src);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/webp');
  }
  const image = await page.request.get('/media/portada-lavadero.webp');
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/webp');
});

test('unknown legacy catalogue query falls back without losing other URL state', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  await page.goto('/soluciones/?rubro=__unknown__&source=e2e#catalogue');
  await expect(page).toHaveURL('/soluciones/?source=e2e#catalogue');
  await expect(page.locator('#catalogue details[open]')).toHaveCount(0);
  await expect(page.locator('#catalogue details')).toHaveCount(groups.length);
});

test('hydrated demo financing calculator updates and restores published payments', async ({ page }) => {
  test.skip(!selected('concesionario'), 'Concesionario unchanged');
  const demo = RUBROS.find((demo) => demo.id === 'concesionario');
  await page.goto(demo.demoUrl + 'financiacion/');
  const term = page.getByRole('combobox', { name: 'Plazo', exact: true });
  await hydrate(term);
  await expect(term).toHaveValue('36');
  const island = page.locator('astro-island').filter({ has: term });
  const payments = island.locator('li').filter({ hasText: 'por mes, IVA incluido' });
  const original = await payments.allTextContents();
  expect(original.length).toBeGreaterThan(0);
  await term.selectOption('12');
  await expect(island.getByText('30% de anticipo · 12 cuotas · tasa fija 42%', { exact: true })).toBeVisible();
  await expect.poll(() => payments.allTextContents()).not.toEqual(original);
  await term.selectOption('36');
  await expect.poll(() => payments.allTextContents()).toEqual(original);
});
