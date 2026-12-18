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

const FAMILIES = [
  {
    key: 'concesionarios',
    group: 'concesionarios',
    panel: 'panel-concesionarios',
    name: 'Concesionarios',
    title: 'Stock y fichas de vehículos',
    tagline: 'Catálogo de vehículos con fichas y consultas comerciales.',
    demo: '/demos/concesionario/',
    poster: '/media/concesionario-recorrido.webp',
    video: '/media/concesionario-recorrido-mix.mp4',
    caps: 4,
  },
  {
    key: 'multiservicios',
    group: 'multiservicios',
    panel: 'panel-multiservicios',
    name: 'Multiservicios',
    title: 'Reservas de lavado + bar',
    tagline: 'Presentación de servicios de lavado y gestión de reservas.',
    demo: '/demos/lavadero/',
    poster: '/media/portada-lavadero.webp',
    video: '/media/lavadero-recorrido.mp4',
    caps: 3,
  },
  {
    key: 'salud',
    group: 'estetica',
    panel: 'panel-estetica',
    name: 'Salud',
    title: 'Turnos de estética y clases',
    tagline: 'Servicios de estética, actividades y solicitud de turnos.',
    demo: '/demos/estetica/',
    poster: '/media/portada-estetica.webp',
    video: '/media/estetica-recorrido.mp4',
    caps: 4,
  },
  {
    key: 'institucional',
    group: 'institucional',
    panel: 'panel-institucional',
    name: 'Institucional y educativo',
    title: 'Oferta académica y admisión',
    tagline: 'Oferta académica, becas y consultas de admisión.',
    demo: '/demos/universidad/',
    poster: '/media/portada-universidad.webp',
    video: '/media/universidad-recorrido.mp4',
    caps: 4,
  },
  {
    key: 'inmobiliaria',
    group: 'inmobiliaria',
    panel: 'panel-inmobiliaria',
    name: 'Inmobiliaria',
    title: 'Catálogo de propiedades y visitas',
    tagline: 'Catálogo de propiedades y coordinación de visitas.',
    demo: '/demos/inmobiliaria/',
    poster: '/media/portada-inmobiliaria.webp',
    video: '/media/inmobiliaria-recorrido.mp4',
    caps: 3,
  },
  {
    key: 'estudios-profesionales',
    group: 'estudios-profesionales',
    panel: 'panel-estudios-profesionales',
    name: 'Estudios profesionales',
    title: 'Proyectos y presupuesto de obra',
    tagline: 'Presentación de proyectos y consultas de obra.',
    demo: '/demos/arquitectura/',
    poster: '/media/portada-arquitectura.webp',
    video: '/media/arquitectura-recorrido.mp4',
    caps: 3,
  },
  {
    key: 'locales-y-tiendas',
    group: 'locales-y-tiendas',
    panel: 'panel-locales-y-tiendas',
    name: 'Locales y tiendas',
    title: 'Tienda online de ropa urbana',
    tagline: 'TRAMA: tienda de ropa urbana con carrito de compras, entrega y checkout.',
    demo: '/demos/tiendas-ecommerce/',
    poster: '/media/portada-tiendas-ecommerce.webp',
    video: '/media/tiendas-ecommerce-recorrido.mp4',
    caps: 3,
  },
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
    'sec sec--alcance',
    'contacto',
  ]);

  const main = page.getByRole('main');
  for (const old of ['Funcionalidades', 'Consulta inicial', 'Proceso de trabajo', 'Criterios de trabajo', 'Preguntas frecuentes']) {
    await expect(main.getByRole('heading', { name: old })).toHaveCount(0);
  }
  expect(await page.locator('main img').count()).toBe(0);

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

test('home exposes the 7 family links and canonical demo cards', async ({ page, request }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#demos');
  await expect(section.getByRole('heading', { name: 'Soluciones a medida', exact: true })).toBeVisible();
  await expect(section).toContainText('solicitudes de turnos, reservas y consultas de presupuesto');

  const pills = section.locator('[data-demo-pill]');
  await expect(pills).toHaveCount(FAMILIES.length);
  for (const [index, family] of FAMILIES.entries()) {
    const pill = pills.nth(index);
    await expect(pill).toHaveText(family.name);
    await expect(pill).toHaveAttribute('href', `/soluciones/?rubro=${family.key}#soluciones`);
  }
  await expect(section.getByRole('link', { name: 'Ver todas las demos', exact: true }))
    .toHaveAttribute('href', '/soluciones/#soluciones');
  const todays = section.getByRole('link', { name: 'Ver todas las demos', exact: true });
  await expect(todays).not.toHaveClass(/wm-btn--ghost/);
  const demosNote = section.getByText('Demos interactivas con datos de ejemplo.', { exact: true });
  await expect(demosNote).toHaveCount(1);
  if (!isMobileWidth(page)) await expect(demosNote).toBeVisible();

  const cards = section.locator('.card-demo');
  await expect(cards).toHaveCount(FAMILIES.length);
  for (const family of FAMILIES) {
    const card = section.locator(`#${family.panel}`);
    await expect(card, `${family.key}: card`).toHaveCount(1);
    await expect(card.locator('.card-head strong')).toHaveText(family.name);
    await expect(card.locator('.card-title')).toHaveText(family.title);
    await expect(card.locator('.card-tagline')).toHaveText(family.tagline);
    await expect(card.locator('.caps li')).toHaveCount(family.caps);
    const link = card.getByRole('link', { name: 'Ver Demo interactiva', exact: true });
    await expect(link).toHaveAttribute('href', family.demo);
    await expect(link).toHaveAttribute('data-astro-reload', '');
    const video = card.locator('video');
    await expect(video).toHaveAttribute('poster', family.poster);
    await expect(video.locator('source')).toHaveAttribute('src', family.video);
    await expect(video).toHaveAttribute('preload', 'none');
    expect(await video.getAttribute('autoplay')).toBeNull();
    const poster = await request.get(family.poster);
    expect(poster.status(), `${family.key}: poster`).toBe(200);
    expect(poster.headers()['content-type']).toBe('image/webp');
    const clip = await request.get(family.video);
    expect(clip.status(), `${family.key}: video`).toBe(200);
    expect(clip.headers()['content-type']).toBe('video/mp4');
  }
  await expect(section.locator('.tabs')).toHaveCount(1);
  await expect(section.locator('[role="tab"]')).toHaveCount(0);
});

test('demo carousel pins on desktop and mobile, syncs active card/video and progress', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#demos');
  await expect(section).toHaveClass(/is-live/);
  const progress = section.locator('[role="progressbar"]');
  await expect(progress).toBeVisible();
  await expect(progress).toHaveAttribute('aria-valuemin', '0');
  await expect(progress).toHaveAttribute('aria-valuemax', '100');
  await expect(progress).toHaveAttribute('aria-valuenow', '0');
  await expect(progress).toHaveAttribute('aria-valuetext', 'Concesionarios — 0 %');
  await expect(section.locator('.demo-progress-label')).toContainText('Concesionarios');

  const layout = await page.evaluate(() => {
    const sec = document.querySelector('.sec--demos');
    const header = document.querySelector('[data-wm-header]');
    const headerH = header.getBoundingClientRect().height;
    const start = sec.getBoundingClientRect().top + window.scrollY - headerH;
    return {
      start,
      headerH,
      cssHeaderH: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--wm-header-h')),
      end: start + 5950,
    };
  });
  expect(layout.cssHeaderH).toBeGreaterThan(0);
  expect(Math.abs(layout.cssHeaderH - layout.headerH)).toBeLessThanOrEqual(1);

  const firstCard = section.locator('.card-demo').first();
  await expect(firstCard).toHaveClass(/is-active-card/);
  await expect(firstCard).not.toHaveAttribute('inert', '');
  await expect(section.locator('#panel-multiservicios')).toHaveAttribute('inert', '');
  const firstPill = section.locator('[data-demo-pill]').first();
  await expect(firstPill).toHaveAttribute('aria-current', 'true');
  await expect(section.locator('[data-demo-pill][aria-current="true"]')).toHaveCount(1);

  const scrollToProgress = async (p) => {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), layout.start + 5950 * p);
  };

  await scrollToProgress(0.5);
  const mid = FAMILIES[3];
  const midPill = section.locator(`[data-demo-pill][href="/soluciones/?rubro=${mid.key}#soluciones"]`);
  await expect.poll(() => midPill.getAttribute('aria-current')).toBe('true');
  const midCard = section.locator(`#${mid.panel}`);
  await expect(midCard).toHaveClass(/is-active-card/);
  await expect(midCard).not.toHaveAttribute('inert', '');
  await expect(firstCard).toHaveAttribute('inert', '');
  await expect.poll(async () => Number(await progress.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(45);
  await expect.poll(async () => Number(await progress.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(55);
  await expect(progress).toHaveAttribute('aria-valuetext', new RegExp(`^${mid.name} — \\d+ %$`));
  await expect.poll(() => midCard.locator('video').evaluate((node) => !node.paused), { timeout: 10_000 }).toBe(true);
  await expect.poll(() => midCard.locator('video').evaluate((node) => node.currentTime), { timeout: 10_000 }).toBeGreaterThan(0);
  await expect.poll(() => firstCard.locator('video').evaluate((node) => node.paused)).toBe(true);
  await expect.poll(() => page.locator('#enfoque video').evaluate((node) => node.paused)).toBe(true);

  const geometry = await section.evaluate((node) => {
    const header = document.querySelector('[data-wm-header]').getBoundingClientRect();
    const box = node.getBoundingClientRect();
    return {
      top: box.top,
      bottom: box.bottom,
      height: box.height,
      headerBottom: header.bottom,
      vh: innerHeight,
      width: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width);
  expect(Math.abs(geometry.top - geometry.headerBottom)).toBeLessThanOrEqual(3);
  if (isMobileWidth(page)) expect(geometry.bottom).toBeLessThanOrEqual(geometry.vh + 2);

  await scrollToProgress(1);
  const last = FAMILIES[6];
  const lastPill = section.locator(`[data-demo-pill][href="/soluciones/?rubro=${last.key}#soluciones"]`);
  await expect.poll(() => lastPill.getAttribute('aria-current')).toBe('true');
  await expect(section.locator(`#${last.panel}`)).toHaveClass(/is-active-card/);
  await expect(progress).toHaveAttribute('aria-valuenow', '100');
  await expect(progress).toHaveAttribute('aria-valuetext', 'Locales y tiendas — 100 %');
  await expect.poll(() => section.locator(`#${last.panel} video`).evaluate((node) => !node.paused), { timeout: 10_000 }).toBe(true);
  await expect.poll(() => section.locator(`#${last.panel} video`).evaluate((node) => node.currentTime), { timeout: 10_000 }).toBeGreaterThan(0);

  await scrollToProgress(0.5);
  await expect.poll(() => midPill.getAttribute('aria-current')).toBe('true');
  await expect(section.locator(`#${mid.panel}`)).toHaveClass(/is-active-card/);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => firstPill.getAttribute('aria-current')).toBe('true');
  await expect(firstCard).toHaveClass(/is-active-card/);
});

test('reloading inside the pinned carousel restores the saved scroll state', async ({ page }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#demos');
  await expect(section).toHaveClass(/is-live/);
  const start = await page.evaluate(() => {
    const sec = document.querySelector('.sec--demos');
    const header = document.querySelector('[data-wm-header]');
    return sec.getBoundingClientRect().top + window.scrollY - header.getBoundingClientRect().height;
  });
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), start + 5950 * 0.5);
  const activePill = section.locator('[data-demo-pill][aria-current="true"]');
  await expect.poll(() => activePill.textContent()).toBe('Institucional y educativo');
  await page.waitForTimeout(150);
  const before = await page.evaluate(() => Math.round(window.scrollY));
  await page.reload();
  await expect(section).toHaveClass(/is-live/);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 5_000 }).toBeGreaterThan(before - 40);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 5_000 }).toBeLessThan(before + 40);
  await expect.poll(() => section.locator('[data-demo-pill][aria-current="true"]').textContent()).toBe('Institucional y educativo');
  await expect(section.locator('#panel-institucional')).toHaveClass(/is-active-card/);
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

test('reveals stay visible with reduced motion, without JS or when GSAP fails', async ({ page }, info) => {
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
  await expect(demos).not.toHaveClass(/is-live/);
  await expect(demos.locator('.card-demo')).toHaveCount(FAMILIES.length);
  for (const card of await demos.locator('.card-demo').all()) await expect(card).toBeVisible();
  await expect(demos.locator('.demo-progress-wrap')).toBeHidden();
  await expect(demos.locator('.demo-progress')).toBeHidden();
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
  expect((await noGsap.goto('http://127.0.0.1:4173/')).status()).toBe(200);
  expect(await noGsap.evaluate(() => document.documentElement.classList.contains('anim'))).toBe(false);
  await expect(noGsap.locator('#hero [data-reveal]').first()).toHaveCSS('opacity', '1');
  await expect(noGsap.locator('#demos')).not.toHaveClass(/is-live/);
  await expect(noGsap.locator('#demos .card-demo')).toHaveCount(FAMILIES.length);
  await expect(noGsap.locator('#demos .demo-progress-wrap')).toBeHidden();
  await noGsap.close();
});

test('without JavaScript the complete home remains usable and visible', async ({ browser }) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  const origin = 'http://127.0.0.1:4173';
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
    await expect(page.locator('#demos')).not.toHaveClass(/is-live/);
    await expect(page.locator('#demos .card-demo')).toHaveCount(FAMILIES.length);
    for (const card of await page.locator('#demos .card-demo').all()) await expect(card).toBeVisible();
    await expect(page.locator('#demos .demo-progress-wrap')).toBeHidden();
    await expect(page.locator('#demos [data-demo-pill]')).toHaveCount(FAMILIES.length);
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
