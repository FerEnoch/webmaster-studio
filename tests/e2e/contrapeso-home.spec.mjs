import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const scope = inventory();
const portfolioSelected = scope.selected.some((app) => app.name === 'wm-portfolio');

const NAV = [
  ['Inicio', '/#hero'],
  ['Soluciones', '/soluciones/#soluciones'],
  ['Servicios', '/soluciones/#servicios'],
  ['Contacto', '/soluciones/#contacto'],
  ['Legal', '#legal'],
];

const isMobileWidth = (page) => (page.viewportSize()?.width ?? 1280) < 900;

test('home shell, fixed canvas, hero and section order follow the approved 02 board', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);

  const header = page.locator('[data-wm-header]');
  await expect(header).toBeVisible();
  await expect(header.locator('.brand a')).toHaveText('Webmaster Studio.');
  await expect(header.locator('.brand a')).toHaveAttribute('href', '/#hero');
  await expect(header).not.toContainText('Soluciones a medida');
  await expect(header.locator('svg')).toHaveCount(0);
  const nav = header.getByRole('navigation', { name: 'Secciones', exact: true });
  await expect(nav.getByRole('link')).toHaveCount(NAV.length);
  for (const [name, href] of NAV) {
    const link = nav.getByRole('link', { name, exact: true });
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', href);
  }

  const footer = page.locator('footer').last();
  await expect(footer.locator('.brand a')).toHaveText('Webmaster Studio.');
  await expect(footer.locator('.brand a')).toHaveAttribute('href', '/#hero');
  await expect(footer.locator('svg')).toHaveCount(0);
  const footerNav = footer.getByRole('navigation', { name: 'Footer', exact: true });
  await expect(footerNav.getByRole('link')).toHaveCount(NAV.length);
  for (const [name, href] of NAV) {
    const link = footerNav.getByRole('link', { name, exact: true });
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', href);
  }
  await expect(footer.locator('details')).toHaveCount(1);
  await expect(footer.locator('details#legal')).toHaveJSProperty('open', false);
  await expect(footer.locator('form')).toHaveCount(0);

  // One fixed canvas behind transparent sections: grid + wash + grain.
  const canvas = await page.evaluate(() => {
    const query = (selector) => document.querySelector(selector);
    const grid = query('.canvas-grid');
    const wash = query('.canvas-wash');
    const main = query('main');
    const box = (node) => node?.getBoundingClientRect().toJSON() ?? null;
    return {
      grid: grid ? { position: getComputedStyle(grid).position, z: getComputedStyle(grid).zIndex, box: box(grid) } : null,
      wash: wash ? { position: getComputedStyle(wash).position, z: getComputedStyle(wash).zIndex, box: box(wash), glow: Boolean(wash.querySelector('.canvas-glow')) } : null,
      main: main ? { position: getComputedStyle(main).position, z: getComputedStyle(main).zIndex } : null,
      grain: (() => { const g = query('svg.grain'); return g ? getComputedStyle(g).position : null; })(),
      sections: [...document.querySelectorAll('main section')].map((s) => s.id || s.className),
      viewport: { w: innerWidth, h: innerHeight },
    };
  });
  expect(canvas.grid?.position).toBe('fixed');
  expect(canvas.wash?.position).toBe('fixed');
  expect(canvas.wash?.glow).toBe(true);
  expect(canvas.grain).toBe('fixed');
  expect(canvas.main).toEqual({ position: 'relative', z: '1' });
  for (const box of [canvas.grid?.box, canvas.wash?.box]) {
    expect(box.width).toBeGreaterThanOrEqual(canvas.viewport.w);
    expect(box.height).toBeGreaterThanOrEqual(canvas.viewport.h);
  }
  expect(canvas.sections).toEqual([
    'hero',
    'enfoque',
    'demos',
    'alcance',
    'contacto',
  ]);

  const main = page.getByRole('main');
  for (const old of ['Funcionalidades', 'Consulta inicial', 'Proceso de trabajo', 'Criterios de trabajo', 'Preguntas frecuentes']) {
    await expect(main.getByRole('heading', { name: old })).toHaveCount(0);
  }
  await expect(main.locator('img:not(#demos img)')).toHaveCount(0);

  const hero = page.locator('#hero');
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Estudio de Desarrollo de Software');
  await expect(hero.getByText('Diseñamos y desarrollamos sitios web, aplicaciones e integraciones.', { exact: false })).toBeVisible();
  await expect(hero.getByRole('link', { name: 'Solicitar cotización', exact: true })).toHaveAttribute('href', '#contacto');
  await expect(hero.getByRole('link', { name: 'Soluciones a medida', exact: true })).toHaveAttribute('href', '#demos');
  const mark = hero.locator('.orbit svg');
  await expect(mark).toHaveCount(1);
  const geometry = await mark.evaluate((node) => {
    const paths = [...node.querySelectorAll('path')];
    const circles = [...node.querySelectorAll('circle')];
    return {
      stroked: paths.some((p) => p.getAttribute('stroke') === 'currentColor' && p.getAttribute('stroke-width') === '9'),
      copper: paths.some((p) => p.getAttribute('fill') === '#D08A3E' && /52 94/.test(p.getAttribute('d') ?? '')),
      core: circles.some((c) => c.getAttribute('cx') === '52' && c.getAttribute('cy') === '52' && c.getAttribute('r') === '10'),
      satellite: circles.some((c) => c.getAttribute('cx') === '52' && c.getAttribute('cy') === '18' && c.getAttribute('r') === '6.5'),
    };
  });
  expect(geometry).toEqual({ stroked: true, copper: true, core: true, satellite: true });
  await expect(hero.locator('.arc .sat')).toBeVisible();
  await expect(hero.locator('.hero-glow')).toBeVisible();

  // Entry scroll rotates the hero ellipse while keeping the static first frame.
  const before = await hero.locator('.arc').evaluate((node) => getComputedStyle(node).transform);
  await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'instant' }));
  await expect.poll(() => hero.locator('.arc').evaluate((node) => getComputedStyle(node).transform)).not.toBe(before);
});

test('nuestro enfoque uses the local keyboard video as the full section background', async ({ page, request }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#enfoque');
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('Software adaptado a las necesidades de tu organización');
  await expect(section).toContainText('En Webmaster Studio definimos cada proyecto a partir de qué procesos vamos a resolver');
  await expect(section.getByRole('link', { name: 'Soluciones a medida', exact: true })).toHaveAttribute('href', '#demos');
  await expect(section.getByRole('link', { name: 'Solicitar cotización', exact: true })).toHaveAttribute('href', '#contacto');

  const video = section.locator('video');
  await expect(video).toHaveCount(1);
  await expect(video).toHaveAttribute('poster', '/media/teclado-4907.jpg');
  await expect(video).toHaveAttribute('preload', 'none');
  await expect(video).toHaveAttribute('muted', '');
  await expect(video).toHaveAttribute('loop', '');
  await expect(video).toHaveAttribute('playsinline', '');
  expect(await video.getAttribute('autoplay')).toBeNull();
  await expect(video.locator('source')).toHaveAttribute('src', '/media/teclado-4907.mp4');
  const cover = await request.get('/media/teclado-4907.jpg');
  expect(cover.status()).toBe(200);
  expect(cover.headers()['content-type']).toBe('image/jpeg');
  const clip = await request.get('/media/teclado-4907.mp4');
  expect(clip.status()).toBe(200);
  expect(clip.headers()['content-type']).toBe('video/mp4');

  const geometry = await section.evaluate((node) => {
    const band = node.querySelector('.video-band').getBoundingClientRect();
    const box = node.getBoundingClientRect();
    const videoBox = node.querySelector('video').getBoundingClientRect();
    const shade = node.querySelector('.video-shade').getBoundingClientRect();
    return {
      box: { width: box.width, height: box.height },
      band: { width: band.width, height: band.height },
      video: { width: videoBox.width, height: videoBox.height },
      shadeWidth: shade.width,
    };
  });
  expect(Math.abs(geometry.band.width - geometry.box.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(geometry.band.height - geometry.box.height)).toBeLessThanOrEqual(2);
  expect(Math.abs(geometry.video.width - geometry.box.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(geometry.video.height - geometry.box.height)).toBeLessThanOrEqual(2);
  if (!isMobileWidth(page)) expect(geometry.shadeWidth).toBeLessThan(geometry.box.width);

  await section.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((node) => ({ paused: node.paused, time: node.currentTime })), { timeout: 10_000 })
    .toMatchObject({ paused: false });
  await expect.poll(() => video.evaluate((node) => node.currentTime), { timeout: 10_000 }).toBeGreaterThan(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => video.evaluate((node) => node.paused)).toBe(true);
});

test('alcance preserves the six ordered deliverables, artwork and notes', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('.sec--alcance');
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('Una propuesta con objetivos y entregables definidos');
  await expect(section.getByRole('link', { name: 'Solicitar cotización' })).toHaveAttribute('href', '#contacto');

  const milestones = section.locator('.milestone');
  await expect(milestones).toHaveCount(6);
  const expected = [
    ['Boceto', 'Primeras ideas y trazo a mano alzada.'],
    ['Prototipo', 'Wireframe navegable con bloques y flujos.'],
    ['Diseño', 'Interfaz visual con jerarquía, color y componentes.'],
    ['Desarrollo', 'Componentes reales, datos y lógica conectados.'],
    ['Prueba', 'Estados y dispositivos validados antes de publicar.'],
    ['Entrega', 'Web-app terminada, publicada y lista para usar.'],
  ];
  for (const [index, [title, note]] of expected.entries()) {
    const card = milestones.nth(index);
    await expect(card.locator('.milestone-title')).toHaveText(title);
    await expect(card.locator('.milestone-note')).toHaveText(note);
    await expect(card.locator('.milestone-art svg')).toHaveCount(1);
  }
  await expect(milestones.last()).toHaveClass(/milestone--entrega/);
  await expect(section.locator('.balance-legend span')).toHaveText(['Definición', 'Desarrollo', 'Entrega']);
  await expect(section.locator('.balance-line')).toHaveCount(1);
  await expect(section.locator('.tick')).toHaveCount(12);
  await expect(section.locator('.milestone-mark')).toHaveCount(6);
  await expect(section.locator('.cw-track .counterweight')).toHaveCount(1);
});

test('contacto closes main and the minimal footer shares the section contract', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const lastSectionId = await page.evaluate(() => {
    const sections = [...document.querySelectorAll('main > section')];
    return sections[sections.length - 1]?.id;
  });
  expect(lastSectionId).toBe('contacto');
  const section = page.locator('#contacto');
  await expect(section.getByRole('heading', { name: 'Conversemos sobre tu proyecto', exact: true })).toBeVisible();
  await expect(section.getByRole('link', { name: 'Solicitar cotización', exact: true })).toHaveAttribute('href', '/soluciones/#contacto');
  await expect(section.getByRole('link', { name: 'WhatsApp · +54 342 612-1468', exact: true })).toHaveAttribute('href', '/soluciones/#contacto');
  await expect(section.locator('.horizon-glow')).toHaveCount(1);
  await expect(section.locator('.echo')).toHaveCount(1);
  expect(await section.evaluate((node) => getComputedStyle(node).minHeight)).not.toBe('0px');

  // Hero primary CTA actually reaches the closing contact section.
  await page.locator('#hero').getByRole('link', { name: 'Solicitar cotización', exact: true }).click();
  await expect(page).toHaveURL(/#contacto$/);
  await expect(section).toBeInViewport();

  // The single canvas grid fades toward the contact close.
  await expect.poll(() => page.locator('.canvas-grid').evaluate((node) => parseFloat(getComputedStyle(node).opacity))).toBeLessThan(0.7);
});

for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`home legal opens its own footer from links and direct URLs (${reducedMotion})`, async ({ page }) => {
    test.skip(!portfolioSelected, 'Portfolio unchanged');
    await page.emulateMedia({ reducedMotion });
    if (reducedMotion === 'reduce') await page.setViewportSize({ width: 320, height: 420 });
    expect((await page.goto('/')).status()).toBe(200);
    const documents = [];
    page.on('request', (request) => { if (request.isNavigationRequest()) documents.push(request.url()); });
    const legal = page.locator('footer details#legal');
    const summary = legal.locator('summary');
    const privacy = legal.getByRole('heading', { name: 'Política de privacidad' });
    const terms = legal.getByRole('heading', { name: 'Términos y condiciones' });

    await expect(legal).toHaveJSProperty('open', false);
    await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Legal' }).press('Enter');
    await expect(page).toHaveURL('/#legal');
    await expect(summary).toBeFocused();
    await expect(privacy).toBeVisible();
    await expect(terms).toBeInViewport();
    await expect.poll(() => summary.evaluate((node) =>
      node.getBoundingClientRect().top >= document.querySelector('header').getBoundingClientRect().bottom - 1
    )).toBe(true);

    await summary.press('Space');
    await expect(legal).toHaveJSProperty('open', false);
    await page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'Legal' }).click();
    await expect(page).toHaveURL('/#legal');
    await expect(legal).toHaveJSProperty('open', true);
    await expect(terms).toBeInViewport();
    expect(documents).toEqual([]);

    await page.goto('about:blank');
    expect((await page.goto('/#legal')).status()).toBe(200);
    await expect(legal).toHaveJSProperty('open', true);
    await expect(terms).toBeInViewport();
  });
}

test('reveals stay visible with reduced motion or when GSAP fails', async ({ page, baseURL }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  // Reduced motion: no .anim gate, no pinned carousel, content visible and videos paused.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await page.goto('/')).status()).toBe(200);
  expect(await page.evaluate(() => document.documentElement.classList.contains('anim'))).toBe(false);
  for (const reveal of await page.locator('[data-reveal]').all()) {
    expect(await reveal.evaluate((node) => ({ opacity: getComputedStyle(node).opacity, transform: getComputedStyle(node).transform })))
      .toEqual({ opacity: '1', transform: 'none' });
  }
  const demos = page.locator('#demos');
  await expect(demos.locator(".gallery")).not.toHaveCSS("position", "sticky");
  await demos.getByRole('link', { name: 'Salud', exact: true }).click();
  const feature = demos.getByRole('button', { name: 'Horarios y docentes de yoga' });
  await feature.click();
  await expect(feature).toHaveAttribute('aria-current', 'true');
  await expect(demos.getByRole('img')).toHaveCSS('transform', 'none');
  await expect(demos.getByRole('img')).toHaveAttribute('src', /\/estetica\/yoga\.webp$/);
  for (const video of await page.locator('video').all()) {
    expect(await video.evaluate((node) => node.paused)).toBe(true);
  }
  const alcance = page.locator('.sec--alcance');
  await expect(alcance).not.toHaveCSS('position', 'fixed');
  await expect(alcance.locator('.alcance-timeline')).not.toHaveClass(/is-live/);
  await expect(alcance.locator('.alcance-timeline')).not.toHaveCSS('position', 'fixed');
  await expect(alcance.locator('.alcance-intro')).toBeVisible();
  for (const card of await alcance.locator('.milestone').all()) await expect(card).toHaveCSS('opacity', '1');
  const reducedArc = await page.locator('#hero .arc').evaluate((node) => getComputedStyle(node).transform);
  await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'instant' }));
  expect(await page.locator('#hero .arc').evaluate((node) => getComputedStyle(node).transform)).toBe(reducedArc);

  // GSAP scripts unavailable (served empty): the .anim gate is removed and the static layout stays complete.
  const noGsap = await page.context().newPage();
  await noGsap.route('**/vendor/*.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await noGsap.emulateMedia({ reducedMotion: 'no-preference' });
  expect((await noGsap.goto(baseURL)).status()).toBe(200);
  expect(await noGsap.evaluate(() => document.documentElement.classList.contains('anim'))).toBe(false);
  await expect(noGsap.locator('#hero [data-reveal]').first()).toHaveCSS('opacity', '1');
  const noGsapDemos = noGsap.getByRole('region', { name: 'Desarrollo aplicado' });
  await noGsapDemos.getByRole('link', { name: 'Salud', exact: true }).click();
  await expect(noGsapDemos.getByRole('img')).toHaveAttribute('src', /\/estetica\/resultados\.webp$/);
  await noGsap.close();
});

test('without JavaScript the complete home remains usable and visible', async ({ browser, baseURL: origin }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  const context = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
    javaScriptEnabled: false,
  });
  await context.route('**/*', async (route) => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    await route.abort('blockedbyclient');
  });
  const page = await context.newPage();
  try {
    expect((await page.goto('/')).status()).toBe(200);
    expect(await page.evaluate(() => document.documentElement.classList.contains('anim'))).toBe(false);
    await expect(page.locator('#hero h1')).toBeVisible();
    await expect(page.locator('#enfoque video')).toHaveAttribute('poster', '/media/teclado-4907.jpg');
    expect(await page.locator('#enfoque video').evaluate((node) => node.paused)).toBe(true);
    const demos = page.getByRole('region', { name: 'Desarrollo aplicado' });
    const shot = demos.getByRole('img', { name: 'Vista del vehículo conceptual en el showroom.' });
    await expect(shot).toBeVisible();
    await shot.scrollIntoViewIfNeeded();
    expect(await shot.evaluate((img) => img.decode().then(() => img.naturalWidth))).toBeGreaterThan(0);
    await expect(demos.getByRole('progressbar')).toBeHidden();
    await expect(demos.getByRole('group', { name: 'Rubros' }).getByRole('link')).toHaveCount(7);
    await expect(demos.getByRole('link', { name: 'Salud', exact: true })).toHaveAttribute('href', '#panel-estetica');
    await expect(demos.locator('#panel-concesionarios').getByRole('link', { name: 'Ver Demo interactiva' })).toHaveAttribute('href', '/demos/concesionario/');
    const alcance = page.locator('.sec--alcance');
    await expect(alcance).not.toHaveCSS('position', 'fixed');
    await expect(alcance.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(alcance.locator('.milestone')).toHaveCount(6);
    for (const card of await alcance.locator('.milestone').all()) {
      await expect(card).toBeVisible();
      await expect(card).toHaveCSS('opacity', '1');
    }
    await expect(page.locator('#contacto')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Legal' }).click();
    await expect(page).toHaveURL('/#legal');
    const legal = page.locator('footer details#legal');
    const summary = legal.locator('summary');
    await expect(summary).toBeInViewport();
    await summary.press('Enter');
    await expect(legal.getByRole('heading', { name: 'Términos y condiciones' })).toBeVisible();
    await summary.press('Enter');
    await expect(legal).toHaveJSProperty('open', false);
  } finally {
    await context.close();
  }
});
