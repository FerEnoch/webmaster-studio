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

test('gallery shows six labeled snapshots per rubro and links to the demo in view', async ({ page, request }) => {
  await page.goto('/#demos');
  const section = sectionOf(page);
  const rubros = section.getByRole('group', { name: 'Rubros' });
  await expect(section.getByRole('heading', { name: 'Soluciones a medida' })).toBeInViewport();
  await expect(section).not.toContainText('Scrolleá para recorrer los rubros');
  await expect(section.locator('video, figure figcaption')).toHaveCount(0);
  await expect(rubros.getByRole('link')).toHaveText(familyNames);
  const fourth = section.getByRole('button', { name: 'Simulador de cuotas de financiación' });
  const crossed = await fourth.evaluate((button) => new Promise((resolve) => {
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
