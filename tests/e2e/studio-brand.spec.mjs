import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

// El Contrapeso brand integration. The approved Contrapeso home (02) is
// intentionally emblem-free outside the hero orbit and uses the literal copper
// period in the static header/footer. Secondary pages keep the previous shell
// until T3 ports the 04 board, so their canonical mark assertions stay here.
const scope = inventory();
const skipUnchanged = (app) => test.skip(!scope.selected.includes(app), `Unchanged ${app.name}: ${scope.reason}`);
const studio = scope.apps.find((app) => app.base === '/');
const header = (page) => page.locator('[data-wm-header]');
const footer = (page) => page.locator('footer').last();
const HOME_NAV = {
  Inicio: '/#hero',
  Soluciones: '/demos/#soluciones',
  Servicios: '/demos/#servicios',
  Contacto: '/demos/#contacto',
  Legal: '/demos/#legal',
};
const LEGACY_NAV = {
  Inicio: '/',
  'Soluciones a medida': '/demos/',
  Servicios: '/servicios/',
  Contacto: '/contacto/',
  Legal: '/legal/',
};
const legacyHeaderMark = (page) => header(page).locator('a.wm-display svg[data-wm-mark]');
const legacyBrandLink = (page) => header(page).locator('a.wm-display');
const legacyFooterMark = (page) => footer(page).locator('svg[data-wm-mark]');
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

test('studio secondary header: canonical mark beside the brand text, original navigation intact', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Secondary shell assertions run once on desktop');
  skipUnchanged(studio);
  expect((await page.goto('/servicios/')).status()).toBe(200);
  const link = legacyBrandLink(page);
  await expect(link).toHaveAccessibleName('Webmaster Studio.');
  await expect(link).toHaveAttribute('href', '/');
  await expect(link).toContainText('Webmaster Studio');
  const mark = legacyHeaderMark(page);
  await expectCanonicalMark(mark);
  const [markBox, linkBox] = await Promise.all([mark.boundingBox(), link.boundingBox()]);
  expect(markBox.width).toBeGreaterThanOrEqual(20);
  expect(markBox.width).toBeLessThanOrEqual(24);
  expect(linkBox.x).toBeLessThanOrEqual(markBox.x);
  expect(markBox.x + markBox.width).toBeLessThanOrEqual(linkBox.x + linkBox.width + 1);
  expect(await mark.evaluate((node) => node.tabIndex)).toBe(-1);
  expect(await mark.evaluate((node) => node.getAttribute('tabindex'))).toBeNull();
  const nav = page.getByRole('navigation', { name: 'Principal', exact: true });
  for (const [label, href] of Object.entries(LEGACY_NAV)) {
    const item = nav.getByRole('link', { name: label, exact: true });
    await expect(item).toHaveCount(1);
    await expect(item).toHaveAttribute('href', href);
  }
  await expect(header(page).getByRole('link', { name: 'WhatsApp', exact: true })).toHaveCount(1);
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
  await expect(foot.locator('details, form')).toHaveCount(0);
  await expect(foot).not.toContainText('ferenoch.dev@gmail.com');
});

test('studio secondary footer: discreet signature mark with links, legal and contact intact', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Secondary footer assertions run once on desktop');
  skipUnchanged(studio);
  expect((await page.goto('/servicios/')).status()).toBe(200);
  const foot = footer(page);
  await expectCanonicalMark(legacyFooterMark(page));
  await expect(foot).toContainText('Webmaster Studio');
  const [markBox, brandBox] = await Promise.all([
    legacyFooterMark(page).boundingBox(),
    foot.locator('p.wm-display').first().boundingBox(),
  ]);
  expect(markBox.height).toBeLessThanOrEqual(brandBox.height);
  const footerNav = page.getByRole('navigation', { name: 'Pie de pagina', exact: true });
  for (const [label, href] of Object.entries(LEGACY_NAV)) {
    const item = footerNav.getByRole('link', { name: label, exact: true });
    await expect(item).toHaveCount(1);
    await expect(item).toHaveAttribute('href', href);
  }
  const contact = foot.locator('ul').filter({ hasText: 'Lunes a viernes de 8 a 20 h' });
  await expect(contact).toHaveCount(1);
  await expect(contact).toContainText('+54 342 612-1468');
  await expect(contact).toContainText('ferenoch.dev@gmail.com');
  await expect(contact).toContainText('Lunes a viernes de 8 a 20 h');
  await expect(foot.getByRole('link', { name: 'ferenoch.dev@gmail.com', exact: true }))
    .toHaveAttribute('href', 'mailto:ferenoch.dev@gmail.com');
  await expect(foot.getByRole('link', { name: 'WhatsApp', exact: true })).toHaveCount(1);
  for (const label of ['Términos y condiciones', 'Política de privacidad', 'Información sobre precios', 'Defensa del Consumidor']) {
    await expect(foot.getByRole('link', { name: label, exact: true })).toHaveCount(1);
  }
  await expect(foot).toContainText(`© ${new Date().getFullYear()} Webmaster Studio`);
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

test('studio secondary brand: rounded copper dot replaces the square period on secondary shell', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Secondary brand assertions run once on desktop');
  skipUnchanged(studio);
  expect((await page.goto('/servicios/')).status()).toBe(200);
  const headerDot = legacyBrandLink(page).locator('[data-wm-brand-dot]');
  await expect(headerDot).toBeVisible();
  const style = await headerDot.evaluate((node) => {
    const s = getComputedStyle(node);
    return { radius: s.borderRadius, width: s.width, height: s.height, background: s.backgroundColor, display: s.display };
  });
  expect(style.display).toBe('inline-block');
  expect(parseFloat(style.radius)).toBeGreaterThanOrEqual(parseFloat(style.width) / 2 - 0.5);
  expect(style.background).toBe('rgb(208, 138, 62)');
  await expect(legacyBrandLink(page)).toHaveAccessibleName('Webmaster Studio.');
  const footerName = footer(page).locator('p.wm-display').first();
  await expect(footerName.locator('[data-wm-brand-dot]')).toBeVisible();
  expect(await footerName.evaluate((node) => node.textContent)).toContain('Webmaster Studio.');
});

test('studio header and footer: secondary pages keep the mark; home keeps the single hero emblem', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Page sweep runs once on desktop');
  skipUnchanged(studio);
  for (const route of ['/servicios/', '/contacto/', '/legal/', '/demos/']) {
    expect((await page.goto(route)).status(), route).toBe(200);
    await expectCanonicalMark(legacyHeaderMark(page));
    await expectCanonicalMark(legacyFooterMark(page));
  }
  expect((await page.goto('/')).status()).toBe(200);
  await expect(header(page).locator('svg[data-wm-mark]')).toHaveCount(0);
  await expect(footer(page).locator('svg[data-wm-mark]')).toHaveCount(0);
  await expectCanonicalMark(page.locator('#hero .orbit svg'));
});

for (const width of [320, 390]) {
  test(`studio secondary header: mark does not crowd the menu or overflow at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Viewport is set explicitly');
    skipUnchanged(studio);
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/servicios/');
    await page.evaluate(() => document.fonts.ready);
    const link = legacyBrandLink(page);
    const menu = header(page).getByRole('button', { name: 'Abrir menu', exact: true });
    await expect(legacyHeaderMark(page)).toBeVisible();
    await expect(link).toBeVisible();
    await expect(menu).toBeVisible();
    const [a, b] = await Promise.all([link.boundingBox(), menu.boundingBox()]);
    expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y,
      'brand must not overlap the menu button').toBe(true);
    expect(a.x).toBeGreaterThanOrEqual(0);
    expect(a.x + a.width).toBeLessThanOrEqual(width);
    expect(b.x + b.width).toBeLessThanOrEqual(width);
    for (const markBox of [await legacyHeaderMark(page).boundingBox(), await legacyFooterMark(page).boundingBox()]) {
      expect(markBox.x + markBox.width).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width === 320 ? 359 : width);
    await menu.focus();
    await menu.press('Enter');
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    const contact = page.locator('[data-wm-menu-panel]').getByRole('link', { name: 'Contacto', exact: true });
    await expect(contact).toBeVisible();
    await contact.click();
    await expect(page).toHaveURL('/contacto/');
    await expect(page.locator('[data-wm-menu-panel]')).toHaveAttribute('data-open', 'false');
    expect(await page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width === 320 ? 359 : width);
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
