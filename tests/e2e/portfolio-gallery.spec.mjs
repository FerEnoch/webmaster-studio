import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const enabled = inventory().selected.some(({ name }) => name === 'wm-portfolio');
const familyNames = ['Concesionarios', 'Multiservicios', 'Salud', 'Institucional y educativo',
  'Inmobiliaria', 'Estudios profesionales', 'Locales y tiendas'];

test.skip(!enabled, 'Portfolio unchanged');

const sectionOf = (page) => page.getByRole('region', { name: 'Desarrollo aplicado' });
const featuresOf = (section) => section.getByRole('list', { name: 'Funciones del rubro' }).getByRole('button');
const currentShot = (section) => section.getByRole('img').filter({ visible: true });
const currentDemo = (section) => section.getByRole('link', { name: 'Ver Demo interactiva', exact: true });

const crossingFrames = (control) => control.evaluate((button) => new Promise((resolve) => {
    const deck = document.getElementById('demos-deck');
    const frames = new Set();
    const end = performance.now() + 480;
    button.click();
    const sample = () => {
      const visible = [...deck.querySelectorAll('figure:not([hidden])')]
        .filter((card) => Number(getComputedStyle(card).opacity) > 0);
      frames.add(visible.map((card) => card.querySelector('img').alt).join(' | '));
      if (performance.now() < end) requestAnimationFrame(sample);
      else resolve([...frames]);
    };
    requestAnimationFrame(sample);
  }));

test('gallery shows six labeled snapshots per rubro and links to the demo in view', async ({ page, request }) => {
  await page.goto('/#demos');
  const section = sectionOf(page);
  const rubros = section.getByRole('group', { name: 'Rubros' });
  await expect(section.getByRole('heading', { name: 'Soluciones a medida' })).toBeInViewport();
  await expect(section).not.toContainText('Scrolleá para recorrer los rubros');
  await expect(section.locator('video, figure figcaption')).toHaveCount(0);
  await expect(rubros.getByRole('link')).toHaveText(familyNames);
  const fourth = section.getByRole('button', { name: 'Simulador de cuotas de financiación' });
  const crossed = await crossingFrames(fourth);
  await expect(fourth).toHaveAttribute('aria-current', 'true');
  expect(crossed).toContain('Vista del vehículo conceptual en el showroom. | Controles para calcular cuotas de financiación de un usado.');
  expect(crossed.join(' ')).not.toMatch(/Catálogo de usados con filtros|Volkswagen Golf/);

  for (const name of familyNames) {
    const chip = rubros.getByRole('link', { name, exact: true });
    await chip.click();
    await expect(chip).toHaveAttribute('aria-current', 'true');
    const features = featuresOf(section);
    await expect(features).toHaveCount(6);
    expect(new Set(await features.allTextContents()).size).toBe(6);
    const positions = await features.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().left));
    expect(Math.max(...positions) - Math.min(...positions)).toBeLessThanOrEqual(1);
    await expect(currentShot(section)).toHaveAttribute('alt', /\S/);
  }
  await rubros.getByRole('link', { name: 'Multiservicios' }).click();
  for (const [feature, slug] of [
    ['Tarifas de lavado por tamaño de vehículo', 'lavadero'],
    ['Cotización del lavado según el servicio', 'lavadero-premium'],
  ]) {
    const control = featuresOf(section).and(section.getByRole('button', { name: feature, exact: true }));
    await control.focus();
    await control.press('Enter');
    await expect(control).toHaveAttribute('aria-current', 'true');
    await expect(control).toBeFocused();
    const image = currentShot(section);
    await expect(image).toHaveAttribute('src', new RegExp(`^/media/portfolio-demos/${slug}/`));
    expect(await image.evaluate((img) => img.decode().then(() => img.naturalWidth))).toBeGreaterThan(0);
    const response = await request.get(await image.getAttribute('src'));
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/webp');
    await expect(currentDemo(section)).toHaveAttribute('href', `/demos/${slug}/`);
    await expect(currentDemo(section)).toHaveAttribute('data-astro-reload', '');
  }
  await expect(section.getByRole('link', { name: 'Ver todas las demos' })).toHaveAttribute('href', '/soluciones/#soluciones');
  await currentDemo(section).click();
  await expect(page).toHaveURL('/demos/lavadero-premium/');
});

test.describe('gallery on a short desktop viewport', () => {
  test.use({ viewport: { width: 1280, height: 690 }, isMobile: false, hasTouch: false });

  test('the selected demo link stays in view in the pinned gallery', async ({ page }) => {
    await page.goto('/#captura-7');
    const section = sectionOf(page);
    const progress = section.getByRole('progressbar', { name: 'Avance del rubro' });
    const feature = section.getByRole('button', { name: 'Cotización del lavado según el servicio' });
    const demo = currentDemo(section);
    await expect(progress).toHaveAttribute('aria-valuetext', 'Multiservicios — 0 %');
    const start = await page.evaluate(() => scrollY);
    await feature.press('Enter');
    await expect(feature).toBeFocused();
    await expect(feature).toHaveAttribute('aria-current', 'true');
    const image = currentShot(section);
    await expect(image).toHaveAttribute('src', /lavadero-premium\/cotizacion\.webp$/);
    await expect(image).toBeInViewport({ ratio: .95 });
    await expect(progress).toHaveAttribute('aria-valuetext', 'Multiservicios — 20 %');
    expect(await page.evaluate(() => scrollY)).toBe(start + 300);
    await expect(demo).toHaveAttribute('href', '/demos/lavadero-premium/');
    await expect(demo).toBeInViewport({ ratio: 1 });
    await demo.click();
    await expect(page).toHaveURL('/demos/lavadero-premium/');
  });
});

test('Universidad Alta shows the guided tour and five other features with its canonical demo link', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#demos');
  const section = sectionOf(page);
  await section.getByRole('link', { name: 'Institucional y educativo' }).click();
  const features = [
    ['Recorrida virtual por las instalaciones', 'campus', /recorrido guiado.*biblioteca/i],
    ['Mapa de carreras por área de estudio', 'disciplinas', /atlas.*disciplinas/i],
    ['Buscador de carreras por sede y modalidad', 'carreras', /listado.*filtros/i],
    ['Simulador de aranceles y becas', 'becas', /arancel mensual.*beca/i],
    ['Requisitos de ingreso por carrera', 'requisitos', /requisitos.*carrera/i],
    ['Turnos de orientación académica', 'orientacion', /turno.*videollamada/i],
  ];
  await expect(featuresOf(section)).toHaveText(features.map(([name]) => name));
  for (const [name, file, alt] of features) {
    const control = section.getByRole('button', { name, exact: true });
    await control.click();
    await expect(control).toHaveAttribute('aria-current', 'true');
    const image = currentShot(section);
    await expect(image).toHaveAttribute('src', `/media/portfolio-demos/universidad/${file}.webp`);
    await expect(image).toHaveAttribute('alt', alt);
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty('naturalWidth', 940);
    await expect(image).toHaveJSProperty('naturalHeight', 546);
    await expect(currentDemo(section)).toHaveAttribute('href', '/demos/universidad/');
  }
  const phone = section.getByRole('button', { name: 'Celular' });
  if (await phone.isVisible()) {
    await phone.click();
    const image = currentShot(section);
    await expect(image).toHaveAttribute('src', '/media/portfolio-demos/universidad/phone.webp');
    await expect(image).toHaveAttribute('alt', /fotografía.*campus.*atlas/i);
    await expect(image).toHaveJSProperty('naturalWidth', 390);
    await expect(image).toHaveJSProperty('naturalHeight', 2532);
    await expect(currentDemo(section)).toHaveAttribute('href', '/demos/universidad/');
  }
});

test('native scroll crosses every shot forward and reverse and the skip lands on Alcance', async ({ page }) => {
  await page.goto('/#captura-1');
  const section = sectionOf(page);
  const nav = section.getByRole('navigation', { name: 'Navegación de capturas' });
  const progress = section.getByRole('progressbar', { name: 'Avance del rubro' });
  const currentFamily = section.locator('[aria-current="true"]').and(section.getByRole('group', { name: 'Rubros' }).getByRole('link'));
  await expect(nav.getByRole('button', { name: 'Captura anterior' })).toBeDisabled();
  await expect(progress).toHaveAttribute('aria-valuetext', 'Concesionarios — 0 %');
  // The approved native track advances a capture every 300 px (no wheel trap).
  const start = await page.evaluate(() => scrollY);
  const urls = [];
  const stops = Array.from({ length: 42 }, (_, i) => i);
  for (const index of [...stops, ...stops.slice(0, -1).reverse()]) {
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), start + 300 * index);
    await expect(nav.getByRole('status')).toHaveText(`0${index % 6 + 1} / 06`);
    await expect(currentFamily).toHaveText(familyNames[Math.floor(index / 6)]);
    const image = currentShot(section);
    await expect(image).toBeInViewport();
    if (urls.length < 42) urls.push(await image.getAttribute('src'));
    else await expect(image).toHaveAttribute('src', urls[index]);
    if (index % 6 === 0 || index % 6 === 5) {
      await expect(progress).toHaveAttribute('aria-valuetext', `${familyNames[Math.floor(index / 6)]} — ${index % 6 === 0 ? 0 : 100} %`);
    }
  }
  expect(new Set(urls).size).toBe(42);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await nav.getByRole('button', { name: 'Captura siguiente' }).press('Enter');
  await expect(nav.getByRole('status')).toHaveText('02 / 06');
  const skip = section.getByRole('link', { name: 'Saltar a alcance y seguimiento' });
  await skip.press('Enter');
  await expect(page).toHaveURL('/#alcance');
  const alcance = page.getByRole('region', { name: 'Alcance y seguimiento' });
  await expect(alcance).toBeFocused();
  await expect(alcance.getByRole('heading', { level: 2 })).toBeInViewport();
  await page.reload();
  await expect(alcance.getByRole('heading', { level: 2 })).toBeInViewport();
});

test('Celular uses the active demo in the same stage and preserves the desktop position', async ({ page }) => {
  await page.goto('/#demos');
  const section = sectionOf(page);
  const phone = section.getByRole('button', { name: 'Celular' });
  await expect(section.getByRole('navigation', { name: 'Navegación de capturas' })).toBeVisible();
  if (await page.evaluate(() => !matchMedia('(min-width: 920px) and (hover: hover) and (pointer: fine)').matches)) {
    await expect(phone).toBeHidden();
    return;
  }
  await section.getByRole('link', { name: 'Multiservicios', exact: true }).click();
  const feature = featuresOf(section).and(section.getByRole('button', { name: 'Cotización del lavado según el servicio' }));
  await feature.click();
  await expect(feature).toHaveAttribute('aria-current', 'true');
  const progress = section.getByRole('progressbar', { name: 'Avance del rubro' });
  const before = await progress.boundingBox();
  await phone.click();
  await expect(phone).toHaveAttribute('aria-pressed', 'true');
  await expect(section.getByRole('list', { name: 'Funciones del rubro' }).locator('[aria-current]')).toHaveCount(0);
  await expect(feature).toBeDisabled();
  const image = currentShot(section);
  await expect(image).toHaveAttribute('src', '/media/portfolio-demos/lavadero-premium/phone.webp');
  const after = await progress.boundingBox();
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(2);
  expect(after.width).toBe(before.width);
  expect(after.height).toBe(before.height);
  const screen = section.getByRole('region', { name: 'Captura desplazable de la demo en celular' });
  await screen.focus();
  await screen.press('PageDown');
  await expect.poll(() => screen.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await screen.press('Escape');
  await expect(section.getByRole('button', { name: 'Escritorio' })).toBeFocused();
  await expect(feature).toHaveAttribute('aria-current', 'true');
  await expect(currentShot(section)).toHaveAttribute('src', /lavadero-premium\/cotizacion\.webp$/);
});

test('home restores the selected capture on reload and honors direct gallery anchors', async ({ page }) => {
  await page.goto('/');
  const section = sectionOf(page);
  await section.getByRole('link', { name: 'Institucional y educativo' }).click();
  const feature = featuresOf(section).and(section.getByRole('button', { name: 'Simulador de aranceles y becas' }));
  await feature.click();
  await expect(feature).toHaveAttribute('aria-current', 'true');
  await page.reload();
  await expect(feature).toHaveAttribute('aria-current', 'true');
  await expect(currentShot(section)).toBeInViewport();
  await page.goto('/#panel-estetica');
  await expect(section.getByRole('link', { name: 'Salud' })).toHaveAttribute('aria-current', 'true');
  await expect(currentShot(section)).toBeInViewport();
  await page.reload();
  await expect(section.getByRole('link', { name: 'Salud' })).toHaveAttribute('aria-current', 'true');
});

test.describe('gallery regression without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  test('legacy panel links and family chips reach all seven real demo cards', async ({ page }) => {
    await page.goto('/#panel-estetica');
    const section = sectionOf(page);
    const chips = section.getByRole('group', { name: 'Rubros' }).getByRole('link');
    const panels = [
      ['concesionarios', 'concesionario'], ['multiservicios', 'lavadero'], ['estetica', 'estetica'],
      ['institucional', 'universidad'], ['inmobiliaria', 'inmobiliaria'],
      ['estudios-profesionales', 'arquitectura'], ['locales-y-tiendas', 'tiendas-ecommerce'],
    ];
    await expect(section.locator('#panel-estetica')).toBeInViewport();
    await expect(currentShot(section)).toHaveCount(7);
    const links = currentDemo(section);
    await expect(links).toHaveCount(7);
    for (const [i, [panel, demo]] of panels.entries()) {
      const card = section.locator(`#panel-${panel}`);
      const image = card.getByRole('img');
      await expect(image).toBeVisible();
      await expect(image).toHaveAttribute('src', new RegExp(`^/media/portfolio-demos/${demo}/`));
      await expect(image).toHaveAttribute('alt', /\S/);
      await expect(image).toHaveAttribute('loading', 'lazy');
      await expect(currentDemo(card)).toHaveAttribute('href', `/demos/${demo}/`);
      await expect(chips.nth(i)).toHaveAttribute('href', `#panel-${panel}`);
    }
    await expect(section.getByRole('progressbar')).toHaveCount(0);
    await chips.filter({ hasText: 'Multiservicios' }).press('Enter');
    await expect(page).toHaveURL('/#panel-multiservicios');
    await expect(section.locator('#panel-multiservicios').getByRole('img')).toBeInViewport();
    await section.getByRole('link', { name: 'Saltar a alcance y seguimiento' }).press('Enter');
    await expect(page).toHaveURL('/#alcance');
    const alcance = page.getByRole('region', { name: 'Alcance y seguimiento' });
    await expect(alcance).toBeFocused();
    await expect(alcance.getByRole('heading', { level: 2 })).toBeInViewport();
  });
});

test.describe('gallery regression in short touch landscape', () => {
  test.use({ viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true });

  test('native scroll remains reversible and direct choices cross whole cards without clipping', async ({ page }) => {
    await page.goto('/#captura-1');
    const section = sectionOf(page);
    const nav = section.getByRole('navigation', { name: 'Navegación de capturas' });
    const progress = section.getByRole('progressbar', { name: 'Avance del rubro' });
    const start = await page.evaluate(() => scrollY);
    for (const [stop, count, value] of [
      [1, '02 / 06', 'Concesionarios — 20 %'], [5, '06 / 06', 'Concesionarios — 100 %'],
      [6, '01 / 06', 'Multiservicios — 0 %'], [5, '06 / 06', 'Concesionarios — 100 %'],
      [0, '01 / 06', 'Concesionarios — 0 %'],
    ]) {
      await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), start + 300 * stop);
      await expect(nav.getByRole('status')).toHaveText(count);
      await expect(progress).toHaveAttribute('aria-valuetext', value);
      await expect(currentShot(section)).toBeInViewport({ ratio: .95 });
    }
    const first = section.getByRole('button', { name: 'Showroom virtual de vehículos en 3D' });
    const fourth = section.getByRole('button', { name: 'Simulador de cuotas de financiación' });
    const pair = 'Vista del vehículo conceptual en el showroom. | Controles para calcular cuotas de financiación de un usado.';
    const skip = section.getByRole('link', { name: 'Saltar a alcance y seguimiento' });
    for (const button of [fourth, first]) {
      await expect(button).toBeInViewport();
      expect(await crossingFrames(button)).toContain(pair);
      await expect(button).toHaveAttribute('aria-current', 'true');
      await expect(currentShot(section)).toBeInViewport({ ratio: .95 });
      await expect(skip).toBeInViewport();
    }

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const still = await crossingFrames(fourth);
    expect(still).not.toContain(pair);
    await expect(fourth).toHaveAttribute('aria-current', 'true');
    await expect(progress).toHaveAttribute('aria-valuetext', 'Concesionarios — 60 %');
  });
});

for (const source of ['/', '/#captura-4']) {
  test(`gallery regression restores skip history in both directions from ${source}`, async ({ page }) => {
    await page.goto(source);
    const section = sectionOf(page);
    const skip = section.getByRole('link', { name: 'Saltar a alcance y seguimiento' });
    const alcance = page.getByRole('region', { name: 'Alcance y seguimiento' });
    if (source === '/') {
      await page.evaluate(() => scrollTo({ top: 5940, behavior: 'instant' }));
      await expect(skip).toBeInViewport();
    } else {
      await expect(section.getByRole('navigation').getByRole('status')).toHaveText('04 / 06');
    }
    const previous = await page.evaluate(() => {
      history.replaceState({ ...history.state, unrelated: { keep: true } }, '');
      return { y: scrollY, state: history.state };
    });
    const name = await currentShot(section).getAttribute('alt');
    await skip.press('Enter');
    await expect(page).toHaveURL('/#alcance');
    await expect(alcance).toBeFocused();
    await expect(alcance.getByRole('heading', { level: 2 })).toBeInViewport();
    expect(await page.evaluate(() => history.state.unrelated)).toEqual({ keep: true });

    await page.goBack();
    await expect(page).toHaveURL(source);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(previous.y);
    await expect(skip).toBeFocused();
    await expect(currentShot(section)).toHaveAttribute('alt', name);
    expect(await page.evaluate(() => history.state)).toEqual(previous.state);

    await page.goForward();
    await expect(page).toHaveURL('/#alcance');
    await expect(alcance.getByRole('heading', { level: 2 })).toBeInViewport();
    await expect(alcance).toBeFocused();
    await page.reload();
    await expect(alcance.getByRole('heading', { level: 2 })).toBeInViewport();
    await page.goBack();
    await expect(page).toHaveURL(source);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(previous.y);
  });
}
