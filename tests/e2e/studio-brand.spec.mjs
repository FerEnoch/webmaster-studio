import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

// 02 y 04 comparten marca tipográfica y navegación; el emblema vive solo en el hero.
const scope = inventory();
const skipUnchanged = (app) => test.skip(!scope.selected.includes(app), `Unchanged ${app.name}: ${scope.reason}`);
const studio = scope.apps.find((app) => app.base === '/');
const header = (page) => page.locator('[data-wm-header]');
const footer = (page) => page.locator('footer').last();
const HOME_NAV = {
  Inicio: '/#hero',
  Soluciones: '/soluciones/#soluciones',
  Servicios: '/soluciones/#servicios',
  Contacto: '/soluciones/#contacto',
  Legal: '#legal',
};
const SECONDARY_NAV = { ...HOME_NAV, Legal: '/soluciones/#legal' };
const homeBrandLink = (page) => header(page).locator('.brand a');
const homeFooterBrandLink = (page) => footer(page).locator('.brand a');


async function expectCanonicalMark(mark) {
  await expect(mark).toBeVisible();
  await expect(mark).toHaveAttribute('aria-hidden', 'true');
  await expect(mark).toHaveAttribute('viewBox', '0 0 104 104');
  // Stroke arc + copper base + bone core and satellite: the canonical El Contrapeso geometry.
  const geometry = await mark.evaluate((node) => {
    const svg = node;
    const paths = [...svg.querySelectorAll('path')];
    const circles = [...svg.querySelectorAll('circle')];
    return {
      stroked: paths.some((p) => p.getAttribute('stroke') === 'currentColor' && p.getAttribute('stroke-width') === '9'),
      copper: paths.some((p) => p.getAttribute('fill') === '#D08A3E' && /52 94/.test(p.getAttribute('d') ?? '')),
      core: circles.some((c) => c.getAttribute('cx') === '52' && c.getAttribute('cy') === '52' && c.getAttribute('r') === '10'),
      satellite: circles.some((c) => c.getAttribute('cx') === '52' && c.getAttribute('cy') === '18' && c.getAttribute('r') === '6.5'),
    };
  });
  expect(geometry, 'canonical mark geometry').toEqual({ stroked: true, copper: true, core: true, satellite: true });
}

test('studio home header: minimal brand, shared section navigation and no header mark', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Header assertions run once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  const link = homeBrandLink(page);
  await expect(link).toBeVisible();
  await expect(link).toHaveAccessibleName('Webmaster Studio.');
  await expect(link).toHaveAttribute('href', '/#hero');
  await expect(link).toContainText('Webmaster Studio');
  await expect(header(page).locator('svg')).toHaveCount(0);
  const nav = page.getByRole('navigation', { name: 'Secciones', exact: true });
  for (const [label, href] of Object.entries(HOME_NAV)) {
    const item = nav.getByRole('link', { name: label, exact: true });
    await expect(item).toHaveCount(1);
    await expect(item).toHaveAttribute('href', href);
  }
  await expect(nav.getByRole('link')).toHaveCount(Object.keys(HOME_NAV).length);
  await expect(header(page).getByRole('link', { name: 'WhatsApp', exact: true })).toHaveCount(0);
  await expect(header(page).getByRole('button')).toHaveCount(0);
});

test('studio home header: focus and keyboard order move from brand to Inicio', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Keyboard order checked once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  const link = homeBrandLink(page);
  await link.focus();
  await expect(link).toBeFocused();
  const focus = await link.evaluate((node) => getComputedStyle(node).outlineStyle);
  expect(focus).not.toBe('none');
  await page.keyboard.press('Tab');
  const next = await page.evaluate(() => ({
    tag: document.activeElement.tagName,
    text: document.activeElement.textContent?.trim(),
  }));
  expect(next.tag).toBe('A');
  expect(next.text).toBe('Inicio');
});

test('studio home footer: minimal brand and shared section links', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Footer assertions run once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  const foot = footer(page);
  await expect(homeFooterBrandLink(page)).toHaveAccessibleName('Webmaster Studio.');
  await expect(homeFooterBrandLink(page)).toHaveAttribute('href', '/#hero');
  await expect(homeFooterBrandLink(page)).toContainText('Webmaster Studio');
  await expect(foot.locator('svg')).toHaveCount(0);
  const nav = foot.getByRole('navigation', { name: 'Footer', exact: true });
  for (const [label, href] of Object.entries(HOME_NAV)) {
    const item = nav.getByRole('link', { name: label, exact: true });
    await expect(item).toHaveCount(1);
    await expect(item).toHaveAttribute('href', href);
  }
  await expect(nav.getByRole('link')).toHaveCount(Object.keys(HOME_NAV).length);
  await expect(foot.locator('details')).toHaveCount(1);
  await expect(foot.locator('details#legal')).toHaveJSProperty('open', false);
  await expect(foot.locator('form')).toHaveCount(0);
  await expect(foot).not.toContainText('ferenoch.dev@gmail.com');
});

test('studio home brand: literal copper period replaces the square dot and keeps the accessible name', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Brand dot assertions run once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  for (const [name, link] of [['header', homeBrandLink(page)], ['footer', homeFooterBrandLink(page)]]) {
    await expect(link, `${name}: accessible name`).toHaveAccessibleName('Webmaster Studio.');
    await expect(link).toHaveText('Webmaster Studio.');
    const dot = link.locator('span');
    await expect(dot).toHaveCount(1);
    await expect(dot).toHaveText('.');
    await expect(dot).toHaveCSS('color', 'rgb(208, 138, 62)');
  }
  await expect(page.locator('[data-wm-brand-dot]')).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 390, height: 740 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('04 shares the header and footer links and only 02 has the hero emblem', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Shell assertions run once on desktop');
  skipUnchanged(studio);
  for (const route of ['/soluciones/', '/servicios/', '/contacto/', '/legal/']) {
    expect((await page.goto(route)).status(), route).toBe(200);
    await expect(page).toHaveURL(route === '/soluciones/' ? route : `/soluciones/#${route.split('/')[1]}`);
    for (const navName of ['Secciones', 'Footer']) {
      const nav = page.getByRole('navigation', { name: navName, exact: true });
      await expect(nav.getByRole('link')).toHaveCount(Object.keys(SECONDARY_NAV).length);
      for (const [label, href] of Object.entries(SECONDARY_NAV)) {
        await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', href);
      }
    }
    for (const brand of [homeBrandLink(page), homeFooterBrandLink(page)]) {
      await expect(brand).toHaveAccessibleName('Webmaster Studio.');
      await expect(brand).toHaveAttribute('href', '/#hero');
      await expect(brand.locator('span')).toHaveCSS('color', 'rgb(208, 138, 62)');
    }
    await expect(page.locator('svg[data-wm-mark]')).toHaveCount(0);
    await expect(footer(page).locator('#legal')).toHaveCount(1);
  }
  await page.goto('/');
  await expect(header(page).locator('svg[data-wm-mark]')).toHaveCount(0);
  await expect(footer(page).locator('svg[data-wm-mark]')).toHaveCount(0);
  await expectCanonicalMark(page.locator('#hero .orbit svg'));
});

for (const width of [320, 390]) {
  test(`04 navigation wraps without overlap and reaches Contacto at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Viewport is set explicitly');
    skipUnchanged(studio);
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/soluciones/');
    const brand = homeBrandLink(page);
    const nav = header(page).getByRole('navigation', { name: 'Secciones', exact: true });
    const contact = nav.getByRole('link', { name: 'Contacto', exact: true });
    await expect(brand).toBeVisible();
    for (const item of await nav.getByRole('link').all()) {
      await expect(item).toBeVisible();
      const box = await item.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    const [a, b] = await Promise.all([brand.boundingBox(), nav.boundingBox()]);
    expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
    await contact.press('Enter');
    await expect(page).toHaveURL('/soluciones/#contacto');
    await expect(page.getByRole('heading', { name: 'Conversemos sobre tu proyecto' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });

  test(`studio home header: shared navigation wraps without overlap or overflow at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Viewport is set explicitly');
    skipUnchanged(studio);
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const brand = homeBrandLink(page);
    await expect(brand).toBeVisible();
    const nav = header(page).getByRole('navigation', { name: 'Secciones', exact: true });
    await expect(nav).toBeVisible();
    const [brandBox, navBox] = await Promise.all([brand.boundingBox(), nav.boundingBox()]);
    expect(brandBox.x).toBeGreaterThanOrEqual(0);
    expect(brandBox.x + brandBox.width).toBeLessThanOrEqual(width);
    expect(navBox.x).toBeGreaterThanOrEqual(0);
    expect(navBox.x + navBox.width).toBeLessThanOrEqual(width);
    for (const item of await nav.getByRole('link').all()) {
      await expect(item).toBeVisible();
      const box = await item.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
