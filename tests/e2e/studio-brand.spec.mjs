import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

// 02 y 04 comparten marca tipográfica y navegación; la O interactiva vive solo en el hero.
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


test('studio home header: minimal brand, shared section navigation and no header mark', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Header assertions run once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  const link = homeBrandLink(page);
  await expect(link).toBeVisible();
  await expect(link).toHaveAccessibleName('Orbital Dev');
  await expect(link).toHaveAttribute('href', '/#hero');
  await expect(link).toContainText('Orbital Dev');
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
  await expect(homeFooterBrandLink(page)).toHaveAccessibleName('Orbital Dev');
  await expect(homeFooterBrandLink(page)).toHaveAttribute('href', '/#hero');
  await expect(homeFooterBrandLink(page)).toContainText('Orbital Dev');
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
    await expect(link, `${name}: accessible name`).toHaveAccessibleName('Orbital Dev');
    await expect(link).toHaveText('Orbital Dev.');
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

test('04 shares the header and footer links and only the home has the interactive orbital O', async ({ page }, info) => {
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
      await expect(brand).toHaveAccessibleName('Orbital Dev');
      await expect(brand).toHaveAttribute('href', '/#hero');
      await expect(brand.locator('span')).toHaveCSS('color', 'rgb(208, 138, 62)');
    }
    await expect(page.locator('svg.hero-symbol')).toHaveCount(0);
    await expect(page.locator('svg:has(.trace-light)')).toHaveCount(0);
    await expect(footer(page).locator('#legal')).toHaveCount(1);
  }
  await page.goto('/');
  await expect(header(page).locator('svg[data-wm-mark]')).toHaveCount(0);
  await expect(footer(page).locator('svg[data-wm-mark]')).toHaveCount(0);
  await expect(page.locator('svg.hero-symbol')).toHaveCount(1);
  const symbol = page.locator('#hero svg.hero-symbol');
  await expect(symbol).toBeVisible();
  await expect(symbol).toHaveAttribute('aria-hidden', 'true');
  await expect(symbol).toHaveAttribute('focusable', 'false');
  await expect(symbol).toHaveAttribute('viewBox', '0 0 104 104');
  await expect(symbol.locator('path')).toHaveCount(2);
  const [arc, gold] = await symbol.locator('path').all();
  await expect(arc).toHaveAttribute('d', 'M35.5 23.42A33 33 0 1 0 68.5 23.42');
  await expect(arc).toHaveAttribute('stroke', 'currentColor');
  await expect(arc).toHaveAttribute('stroke-width', '9');
  await expect(gold).toHaveAttribute('d', 'M14.5 52C14.5 77 30 94 52 94S89.5 77 89.5 52H80.5C78 68 67 75 52 75S26 68 23.5 52Z');
  await expect(gold).toHaveCSS('fill', 'rgb(208, 138, 62)');
  expect(await symbol.locator('circle').evaluateAll((circles) => circles.map((circle) =>
    ['cx', 'cy', 'r', 'fill'].map((name) => circle.getAttribute(name))))).toEqual([
    ['52', '52', '10', 'currentColor'],
    ['52', '18', '6.5', 'currentColor'],
  ]);
  const mark = page.getByRole('button', { name: 'Activar el destello orbital' });
  await expect(mark).toBeVisible();
  await expect(mark.locator('svg')).toHaveAttribute('viewBox', '0 0 76 84');
  await expect(mark.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(mark.locator('.letter')).toHaveAttribute('d', /M38 3C61 3 74 18 74 42/);
  await expect(mark.locator('.trace-path')).toHaveAttribute('d', /M60\.3 17\.5C64\.5 23\.1/);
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

test('Orbital Dev uses the approved name and the existing production origin in metadata', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Metadata is viewport independent');
  skipUnchanged(studio);
  const production = 'https://webmaster-studio.pages.dev';
  for (const route of ['/', '/soluciones/']) {
    const response = await page.goto(route);
    expect(response.status()).toBe(200);
    await expect(page).toHaveTitle(route === '/' ? 'Orbital Dev · Estudio de desarrollo de software' : 'Demos por rubro · Orbital Dev');
    for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
      await expect(page.locator(selector)).toHaveAttribute('content', await page.title());
    }
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'Orbital Dev');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', production + route);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', production + route);
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', /Webmaster Studio/i);
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(schema).toMatchObject({ name: 'Orbital Dev', url: production + route, email: 'ferenoch.dev@gmail.com' });
    await expect(page.locator('body')).not.toContainText(/Webmaster Studio/i);
  }
});

test('hero rail uses a design-only domain and the skip link moves keyboard focus to the hero', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Keyboard traversal checks run once');
  skipUnchanged(studio);
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'Orbital Dev' });
  await expect(hero.getByText('orbitaldev.online', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /orbitaldev\.online/i })).toHaveCount(0);
  await expect(page.locator('[href*="orbitaldev.online"]')).toHaveCount(0);
  const skip = page.getByRole('link', { name: 'Saltar al contenido' });
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/#hero');
  await expect(hero).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(hero.getByRole('button', { name: 'Activar el destello orbital' })).toBeFocused();

  const nav = header(page).getByRole('navigation', { name: 'Secciones' });
  await expect(nav.getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'location');
  await nav.getByRole('link', { name: 'Legal' }).click();
  await expect(nav.getByRole('link', { name: 'Legal' })).toHaveAttribute('aria-current', 'location');
  await expect(nav.locator('[aria-current]')).toHaveCount(1);
  await expect(page.locator('details#legal')).toHaveJSProperty('open', true);
});

test('live favicon shares the hero O silhouette and both social images remain 1200 × 630', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Metadata assets are viewport independent');
  skipUnchanged(studio);
  await page.goto('/');
  const icon = await page.locator('link[rel="icon"]').getAttribute('href');
  const symbol = await page.getByRole('button', { name: 'Activar el destello orbital' }).locator('.letter').getAttribute('d');
  expect(icon).toBe('/favicon.svg');
  const favicon = await page.request.get(icon);
  expect(favicon.status()).toBe(200);
  expect(await favicon.text()).toContain(symbol);

  const previews = await page.locator('meta[property="og:image"]').evaluateAll((nodes) => nodes.map((node) => new URL(node.content).pathname));
  expect(previews).toEqual(['/media/og-hero.png', '/media/og-hero.jpg']);
  for (const src of previews) {
    const image = await page.evaluate(async (url) => {
      const img = new Image();
      img.src = url;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }, src);
    expect(image).toEqual([1200, 630]);
  }
});
