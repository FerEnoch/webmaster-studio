import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

// El Contrapeso mark integration: the confirmed brand symbol (design/logo-estudio-matrices/DECISION.md,
// canonical SVG viewBox 0 0 104 104) appears in the studio header beside the brand text and as a
// discreet footer signature, without touching navigation, links, copy, or palette.
const scope = inventory();
const skipUnchanged = (app) => test.skip(!scope.selected.includes(app), `Unchanged ${app.name}: ${scope.reason}`);
const studio = scope.apps.find((app) => app.base === '/');
const header = (page) => page.locator('[data-wm-header]');
const brandLink = (page) => header(page).locator('a.wm-display');
const headerMark = (page) => brandLink(page).locator('svg[data-wm-mark]');
const footer = (page) => page.locator('footer').last();
const footerMark = (page) => footer(page).locator('svg[data-wm-mark]');
const nav = (page) => page.getByRole('navigation', { name: 'Principal', exact: true });
const footerNav = (page) => page.getByRole('navigation', { name: 'Pie de pagina', exact: true });
const NAV_ITEMS = {
  Inicio: '/',
  'Soluciones a medida': '/demos/',
  Servicios: '/servicios/',
  Contacto: '/contacto/',
  Legal: '/legal/',
};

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

test('studio header: canonical mark beside the brand text, original navigation intact', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Header assertions run once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  const link = brandLink(page);
  await expect(link).toHaveAccessibleName('Webmaster Studio.');
  await expect(link).toHaveAttribute('href', '/');
  await expect(link).toContainText('Webmaster Studio');
  const mark = headerMark(page);
  await expectCanonicalMark(mark);
  // Small inline mark (~20-24px) that lives inside the brand link box.
  const [markBox, linkBox] = await Promise.all([mark.boundingBox(), link.boundingBox()]);
  expect(markBox.width).toBeGreaterThanOrEqual(20);
  expect(markBox.width).toBeLessThanOrEqual(24);
  expect(linkBox.x).toBeLessThanOrEqual(markBox.x);
  expect(markBox.x + markBox.width).toBeLessThanOrEqual(linkBox.x + linkBox.width + 1);
  // Decorative: never focusable, no tab stop of its own.
  expect(await mark.evaluate((node) => node.tabIndex)).toBe(-1);
  expect(await mark.evaluate((node) => node.getAttribute('tabindex'))).toBeNull();
  // All original nav links with exact names and hrefs, exactly once each.
  for (const [label, href] of Object.entries(NAV_ITEMS)) {
    const item = nav(page).getByRole('link', { name: label, exact: true });
    await expect(item).toHaveCount(1);
    await expect(item).toHaveAttribute('href', href);
  }
  // The mark adds no duplicate of the strict-locator links other specs pin.
  await expect(header(page).getByRole('link', { name: 'WhatsApp', exact: true })).toHaveCount(1);
});

test('studio header: focus and keyboard order unaffected by the mark', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Keyboard order checked once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  const link = brandLink(page);
  await link.focus();
  await expect(link).toBeFocused();
  const focus = await link.evaluate((node) => getComputedStyle(node).outlineStyle);
  expect(focus).not.toBe('none');
  await page.keyboard.press('Tab');
  // The very next tab stop is the first nav link: the mark is skipped entirely.
  const next = await page.evaluate(() => ({
    tag: document.activeElement.tagName,
    text: document.activeElement.textContent?.trim(),
  }));
  expect(next.tag).toBe('A');
  expect(next.text).toBe('Inicio');
});

test('studio footer: discreet signature mark with links, legal and contact intact', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Footer assertions run once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  await expectCanonicalMark(footerMark(page));
  await expect(footer(page)).toContainText('Webmaster Studio');
  const [markBox, brandBox] = await Promise.all([
    footerMark(page).boundingBox(),
    footer(page).locator('p.wm-display').first().boundingBox(),
  ]);
  expect(markBox.height).toBeLessThanOrEqual(brandBox.height);
  // Secciones: the original footer navigation, exact names, exactly once each.
  for (const [label, href] of Object.entries(NAV_ITEMS)) {
    const item = footerNav(page).getByRole('link', { name: label, exact: true });
    await expect(item).toHaveCount(1);
    await expect(item).toHaveAttribute('href', href);
  }
  // Contacto column keeps the original contact details (no CUIT/address on the studio footer).
  const contact = footer(page).locator('ul').filter({ hasText: 'Lunes a viernes de 8 a 20 h' });
  await expect(contact).toHaveCount(1);
  await expect(contact).toContainText('+54 342 612-1468');
  await expect(contact).toContainText('ferenoch.dev@gmail.com');
  await expect(contact).toContainText('Lunes a viernes de 8 a 20 h');
  await expect(footer(page).getByRole('link', { name: 'ferenoch.dev@gmail.com', exact: true }))
    .toHaveAttribute('href', 'mailto:ferenoch.dev@gmail.com');
  await expect(footer(page).getByRole('link', { name: 'WhatsApp', exact: true })).toHaveCount(1);
  // Legal strip: original documents plus Defensa del Consumidor.
  for (const label of ['Términos y condiciones', 'Política de privacidad', 'Información sobre precios', 'Defensa del Consumidor']) {
    await expect(footer(page).getByRole('link', { name: label, exact: true })).toHaveCount(1);
  }
  await expect(footer(page)).toContainText(`© ${new Date().getFullYear()} Webmaster Studio`);
});

test('studio brand: rounded copper dot replaces the square period, name stays accessible', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Brand dot assertions run once on desktop');
  skipUnchanged(studio);
  await page.goto('/');
  const footerName = footer(page).locator('p.wm-display').first();

  const expectRoundedCopperDot = async (dot, fontSizeOf) => {
    await expect(dot).toBeVisible();
    await expect(dot).toHaveAttribute('aria-hidden', 'true');
    const style = await dot.evaluate((node) => {
      const s = getComputedStyle(node);
      return {
        radius: s.borderRadius, width: s.width, height: s.height,
        background: s.backgroundColor, display: s.display,
      };
    });
    // A circle: non-zero radius, square box, and the copper of the mark base.
    expect(style.display, 'dot must be a rendered box').toBe('inline-block');
    const [w, h] = [parseFloat(style.width), parseFloat(style.height)];
    expect(w).toBeGreaterThan(0);
    expect(Math.abs(w - h)).toBeLessThanOrEqual(0.5);
    const radius = parseFloat(style.radius);
    expect(radius).toBeGreaterThanOrEqual(w / 2 - 0.5);
    expect(style.background).toBe('rgb(208, 138, 62)');
    // Sits naturally on the text baseline: ~0.16-0.25em of the brand font size.
    const font = await fontSizeOf();
    expect(w).toBeGreaterThanOrEqual(0.16 * font - 0.5);
    expect(w).toBeLessThanOrEqual(0.25 * font + 0.5);
  };

  // Header: dot inside the brand link, no visible text period left.
  const headerDot = brandLink(page).locator('[data-wm-brand-dot]');
  await expectRoundedCopperDot(headerDot, async () =>
    (await brandLink(page).evaluate((node) => parseFloat(getComputedStyle(node).fontSize))));
  await expect(brandLink(page).locator('span.text-accent')).toHaveCount(0);
  await expect(brandLink(page)).toHaveAccessibleName('Webmaster Studio.');

  // Footer: same dot inside the studio name, accessible text keeps the period.
  const footerDot = footerName.locator('[data-wm-brand-dot]');
  await expectRoundedCopperDot(footerDot, async () =>
    (await footerName.evaluate((node) => parseFloat(getComputedStyle(node).fontSize))));
  expect(await footerName.evaluate((node) => node.textContent)).toContain('Webmaster Studio.');
  await expect(footerName.locator('span.text-accent')).toHaveCount(0);

  // The dot does not add width beyond the documented pre-existing overflow at 320.
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(359);
  await page.setViewportSize({ width: 390, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('studio header and footer: mark present on every portfolio page', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Page sweep runs once on desktop');
  skipUnchanged(studio);
  for (const route of ['/', '/servicios/', '/contacto/', '/legal/', '/demos/']) {
    expect((await page.goto(route)).status(), route).toBe(200);
    await expectCanonicalMark(headerMark(page));
    await expectCanonicalMark(footerMark(page));
  }
});

for (const width of [320, 390]) {
  test(`studio header: mark does not crowd the menu or overflow at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Viewport is set explicitly');
    skipUnchanged(studio);
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const link = brandLink(page);
    const menu = header(page).getByRole('button', { name: 'Abrir menu', exact: true });
    await expect(headerMark(page)).toBeVisible();
    await expect(link).toBeVisible();
    await expect(menu).toBeVisible();
    const [a, b] = await Promise.all([link.boundingBox(), menu.boundingBox()]);
    expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y,
      'brand must not overlap the menu button').toBe(true);
    expect(a.x).toBeGreaterThanOrEqual(0);
    // Header row and both marks fit the viewport. The only document-level
    // overflow at 320 is the pre-existing footer brand text at 48px (the
    // base build without the mark measures 358): the mark must not widen it.
    expect(a.x + a.width).toBeLessThanOrEqual(width);
    expect(b.x + b.width).toBeLessThanOrEqual(width);
    for (const markBox of [await headerMark(page).boundingBox(), await footerMark(page).boundingBox()]) {
      expect(markBox.x + markBox.width).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width === 320 ? 359 : width);
    // The mobile menu keeps working with the mark in the brand link: opening
    // by keyboard and navigating closes the panel (the studio menu has no
    // Escape handling; that is the pre-existing behavior we preserve).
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
}
