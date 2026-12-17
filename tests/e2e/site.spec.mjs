import { test, expect, hydrate } from './browser.mjs';
import { inventory, owner } from './inventory.mjs';
import { RUBROS, getRubroGroups } from '../../packages/webmaster-kit/rubros.ts';

const scope = inventory();
const groups = getRubroGroups();
const selected = (id) => scope.selected.some((app) => app.name === `wm-${id}`);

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
    for (const navigate of [() => page.goto(route), () => page.reload()]) {
      const response = await navigate();
      expect(response.status(), route).toBe(200);
      expect(response.headers()['content-type']).toContain('text/html');
      expect(new URL(page.url()).pathname).toBe(route);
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

async function catalogue(page, query = '') {
  expect((await page.goto('/demos/' + query)).status()).toBe(200);
  const group = page.getByRole('group', { name: 'Filtrar soluciones por industria' });
  await hydrate(group.getByRole('button').first());
  await expect(page.locator('[data-wm-filter-live]')).not.toBeEmpty();
  return group;
}

async function results(page, demos, filter = 'todos', name) {
  const ids = demos.map((demo) => demo.id);
  const cards = page.locator('[data-wm-rubro-card]');
  await expect(cards.filter({ visible: true })).toHaveCount(ids.length);
  for (const demo of RUBROS) {
    const card = page.locator(`[data-wm-rubro-card="${demo.id}"]`);
    await expect(card).toHaveAttribute('aria-hidden', String(!ids.includes(demo.id)));
    if (ids.includes(demo.id)) {
      await expect(card).toBeVisible();
      await expect(card.locator(`a[href="${demo.demoUrl}"]`).first()).toHaveAttribute('data-astro-reload', '');
    } else await expect(card).toBeHidden();
  }
  const count = ids.length;
  const announcement = filter === 'todos' ? `Mostrando las ${count} soluciones por industria.`
    : `Mostrando ${count} ${count === 1 ? 'solución' : 'soluciones'}: ${name}.`;
  await expect(page.locator('[data-wm-filter-live]')).toHaveText(announcement);
  await expect.poll(() => new URL(page.url()).searchParams.get('rubro')).toBe(filter === 'todos' ? null : filter);
}

test('hydrated family chips, counts, and all-results reset', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  const chips = await catalogue(page, '?source=e2e#catalogue');
  await expect(chips.getByRole('button')).toHaveCount(groups.length + 1);
  for (const name of ['Concesionarios', 'Multiservicios', 'Estética', 'Institucional y educativo', 'Inmobiliaria', 'Estudios profesionales']) {
    await expect(chips.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await results(page, RUBROS);
  for (const group of groups) {
    const chip = chips.getByRole('button', { name: group.nombre, exact: true });
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(chips.locator('[aria-pressed="true"]')).toHaveCount(1);
    await results(page, group.demos, group.id, group.nombre);
  }
  await chips.getByRole('button', { name: /^Todas/ }).click();
  await results(page, RUBROS);
  expect(new URL(page.url()).search).toBe('?source=e2e');
  expect(new URL(page.url()).hash).toBe('#catalogue');
});

for (const group of groups.filter((group) => ['lavadero', 'arquitectura'].includes(group.id))) {
  test(`family and premium deep links ${group.id}`, async ({ page }) => {
    test.skip(!selected('portfolio'), 'Portfolio unchanged');
    await catalogue(page, `?rubro=${group.id}`);
    await results(page, group.demos, group.id, group.nombre);
    for (const demo of group.demos.filter((demo) => demo.id !== group.id)) {
      const chips = await catalogue(page, `?rubro=${demo.id}&source=e2e#catalogue`);
      const family = chips.getByRole('button', { name: group.nombre, exact: true });
      await expect(family).toHaveAttribute('aria-pressed', 'true');
      await results(page, [demo], demo.id, demo.nombre);
      await page.reload();
      await hydrate(family);
      await results(page, [demo], demo.id, demo.nombre);
      await family.click();
      await results(page, group.demos, group.id, group.nombre);
      expect(new URL(page.url()).searchParams.get('source')).toBe('e2e');
      expect(new URL(page.url()).hash).toBe('#catalogue');
      await page.locator(`[data-wm-rubro-card="${demo.id}"] a[href="${demo.demoUrl}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`${demo.demoUrl}$`));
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
    '/#hero', '/demos/#soluciones', '/demos/#servicios', '/demos/#contacto', '/demos/#legal',
  ]);
  await expect(main.getByRole('link', { name: 'Ver todas las demos', exact: true }))
    .toHaveAttribute('href', '/demos/#soluciones');
  const demoHrefs = await main.locator('#demos .card-demo a.ghost-link')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
  expect(demoHrefs).toEqual([
    '/demos/concesionario/', '/demos/lavadero/', '/demos/estetica/', '/demos/universidad/',
    '/demos/inmobiliaria/', '/demos/arquitectura/', '/demos/tiendas-ecommerce/',
  ]);
  // S2: la banda "Funcionalidades" desapareció y su copy explicativo vive
  // una sola vez, en el intro de "Desarrollo aplicado".
  await expect(main.getByRole('heading', { name: 'Recorridos adaptados a cada actividad' })).toHaveCount(0);
  await expect(page.getByText('solicitudes de turnos, reservas y consultas de presupuesto')).toHaveCount(1);
  for (const href of ['/demos/', ...demoHrefs]) {
    const path = new URL(href, 'http://local').pathname;
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type'], path).toContain('text/html');
  }
});

test('studio home shows the seven family links and featured demo cards', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#demos');
  await expect(section.getByRole('heading', { name: 'Soluciones a medida', exact: true })).toBeVisible();
  await expect(section).toContainText('Explorá las posibilidades de tu negocio o empresa a través de demos interactivas.');
  const tabs = section.locator('[data-demo-pill]');
  await expect(tabs).toHaveCount(groups.length);
  const expected = [
    ['Concesionarios', '/demos/?rubro=concesionarios#soluciones'],
    ['Multiservicios', '/demos/?rubro=multiservicios#soluciones'],
    ['Salud', '/demos/?rubro=salud#soluciones'],
    ['Institucional y educativo', '/demos/?rubro=institucional#soluciones'],
    ['Inmobiliaria', '/demos/?rubro=inmobiliaria#soluciones'],
    ['Estudios profesionales', '/demos/?rubro=estudios-profesionales#soluciones'],
    ['Locales y tiendas', '/demos/?rubro=locales-y-tiendas#soluciones'],
  ];
  for (const [index, [name, href]] of expected.entries()) {
    await expect(tabs.nth(index)).toHaveText(name);
    await expect(tabs.nth(index)).toHaveAttribute('href', href);
  }
  await expect(section.getByRole('tab')).toHaveCount(0);
  await expect(section.locator('[role="tabpanel"]')).toHaveCount(0);
  await expect(tabs.first()).toHaveAttribute('aria-current', 'true');
  const cards = section.locator('.card-demo');
  await expect(cards).toHaveCount(groups.length);
  const visible = cards.first();
  await expect(visible).toHaveClass(/is-active-card/);
  await expect(visible.getByRole('heading', { name: 'Stock y fichas de vehículos', exact: true })).toBeVisible();
  await expect(visible.locator('video')).toHaveAttribute('poster', '/media/concesionario-recorrido.webp');
  await expect(visible.getByRole('link', { name: 'Ver Demo interactiva', exact: true }))
    .toHaveAttribute('href', '/demos/concesionario/');
  await expect(section.getByRole('link', { name: 'Ver todas las demos', exact: true }))
    .toHaveAttribute('href', '/demos/#soluciones');
  // S5: "Ver todas las demos" se lee como botón primario, no como link ghost.
  const todas = section.getByRole('link', { name: 'Ver todas las demos', exact: true });
  await expect(todas).not.toHaveClass(/wm-btn--ghost/);
  await expect(section.locator('[role="progressbar"]')).toHaveAttribute('aria-valuemin', '0');
});

test('studio home swaps the featured rubro card while scrolling', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#demos');
  const tabs = section.locator('[data-demo-pill]');
  const cards = section.locator('.card-demo');
  await expect(tabs.first()).toHaveAttribute('aria-current', 'true');

  const pinStart = await page.evaluate(() => {
    const sec = document.querySelector('.sec--demos');
    const header = document.querySelector('[data-wm-header]');
    return sec.getBoundingClientRect().top + window.scrollY - header.getBoundingClientRect().height;
  });
  const scrollToProgress = (p) => page.evaluate(({ top }) => {
    window.scrollTo({ top, behavior: 'instant' });
  }, { top: pinStart + 5950 * p });

  const mid = Math.floor(groups.length / 2);
  await scrollToProgress(0.5);
  await expect(tabs.nth(mid)).toHaveAttribute('aria-current', 'true');
  await expect(tabs.first()).not.toHaveAttribute('aria-current', 'true');
  await expect(cards.nth(mid)).toHaveClass(/is-active-card/);
  await expect(cards.nth(mid).getByRole('heading', { level: 3 })).toBeVisible();

  await scrollToProgress(1);
  await expect(tabs.last()).toHaveAttribute('aria-current', 'true');
  const active = cards.last();
  await expect(active).toHaveClass(/is-active-card/);
  await expect(active.getByRole('heading', { level: 3 })).toBeVisible();
  await expect(active.getByRole('link', { name: 'Ver Demo interactiva', exact: true }))
    .toHaveAttribute('href', '/demos/tiendas-ecommerce/');

  await scrollToProgress(0);
  await expect(tabs.first()).toHaveAttribute('aria-current', 'true');
  await expect(cards.first()).toHaveClass(/is-active-card/);
});

test('studio shows washing and the bar in the standard car wash cover', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  await expect(page.locator('#demos #panel-multiservicios video')).toHaveAttribute('poster', '/media/portada-lavadero.webp');
  expect((await page.goto('/demos/?rubro=lavadero')).status()).toBe(200);
  // Las cards del catálogo muestran el recorrido en video: el póster
  // distingue cada demo (la foto de pool vive solo en el panel del home).
  await expect(page.locator('[data-wm-rubro-card="lavadero"] video')).toHaveAttribute('poster', '/media/lavadero-recorrido.webp');
  await expect(page.locator('[data-wm-rubro-card="lavadero-premium"] video')).toHaveAttribute('poster', '/media/lavadero-premium-recorrido.webp');
  const image = await page.request.get('/media/portada-lavadero.webp');
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toBe('image/webp');
});

test('studio catalogue explains future growth with standard and premium service demos', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  await catalogue(page);
  await expect(page.getByText('Explorá ejemplos de sitios y aplicaciones adaptados a distintas actividades. Filtrá por industria para conocer sus funcionalidades y recorridos.', { exact: true })).toBeVisible();
  const note = page.getByText('Vamos a sumar demos a cada categoría para mostrar las opciones estándar y premium del servicio de Webmaster Studio.', { exact: true });
  await expect(note).toBeVisible();
  await expect(page.locator('[data-wm-rubro-card]')).toHaveCount(RUBROS.length);
});

test('studio services introduces the service cards only once', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/servicios/')).status()).toBe(200);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Servicios de desarrollo de software', level: 1 })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'Desarrollo de software para tu organización', exact: true })).toHaveCount(0);
  const cards = main.locator('section').first().getByRole('article');
  await expect(cards.getByRole('heading')).toHaveText([
    'Análisis y cotización', 'Sitios web por industria', 'Aplicaciones e integraciones', 'Mantenimiento y soporte',
  ]);
});

test('studio contact reuses the home inquiry form and keeps the contact details', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  expect((await page.goto('/contacto/')).status()).toBe(200);
  const main = page.getByRole('main');
  await expect(main.getByText('Evaluación inicial', { exact: true })).toHaveCount(0);
  await expect(main.getByText('Datos de contacto', { exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: 'ferenoch.dev@gmail.com', exact: true })).toHaveAttribute('href', 'mailto:ferenoch.dev@gmail.com');
  const name = main.getByRole('textbox', { name: 'Tu nombre u organización', exact: true });
  await hydrate(name);
  await expect(main.getByRole('combobox', { name: 'Industria (opcional)', exact: true })).toBeVisible();
  const submit = main.getByRole('button', { name: 'Revisar y enviar por WhatsApp', exact: true });
  await name.fill('Organización de ejemplo');
  await submit.click();
  await expect(main.getByRole('alert')).toHaveText('Ingresá un teléfono o un email de contacto.');
  // S7: WhatsApp mode has no status row; it only applies to the form/worker path.
  await expect(main.getByText('Estado', { exact: true })).toHaveCount(0);
  await expect(main.getByText('Sin enviar', { exact: true })).toHaveCount(0);
  await expect(main.getByRole('status')).toHaveCount(0);
  await main.getByRole('textbox', { name: 'Email', exact: true }).fill('demo@example.com');
  await submit.click();
  await expect(main.getByRole('status')).toContainText('Tu consulta está lista');
  await expect(main.getByText('Estado', { exact: true })).toHaveCount(0);
  await expect(main.getByText('Lista para enviar por WhatsApp', { exact: true })).toHaveCount(0);
  await expect(main.getByRole('link', { name: 'Enviar por WhatsApp', exact: true })).toHaveAttribute('href', /wa\.me\/5493426121468/);
  await main.getByRole('button', { name: 'Revisar datos', exact: true }).click();
  await expect(name).toHaveValue('Organización de ejemplo');
});

test('unknown query falls back without losing other URL state', async ({ page }) => {
  test.skip(!selected('portfolio'), 'Portfolio unchanged');
  const chips = await catalogue(page, '?rubro=__unknown__&source=e2e#catalogue');
  await results(page, RUBROS);
  await expect(chips.getByRole('button', { name: /^Todas/ })).toHaveAttribute('aria-pressed', 'true');
  expect(new URL(page.url()).search).toBe('?source=e2e');
  expect(new URL(page.url()).hash).toBe('#catalogue');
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
