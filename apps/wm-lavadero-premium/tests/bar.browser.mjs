import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const home = new URL(process.env.BAR_TEST_URL ?? 'http://localhost:3031/');
const bar = new URL('bar/', home);
const evidence = process.env.BAR_EVIDENCE;
const tonic = 'Tónica de la casa 0.0';
const espresso = 'Espresso doble';
const vermouth = 'Vermut de la casa';
let browser;

before(async () => {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
});
after(async () => browser?.close());

async function visit(run, options = {}, { url = bar, failImages = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: true, ...options });
  const blocked = [];
  await context.route('**/*', (route) => {
    const request = route.request();
    const { hostname } = new URL(request.url());
    if (/whatsapp|^wa\.me$/i.test(hostname) || !['GET', 'HEAD'].includes(request.method())) {
      blocked.push(request.url());
      return route.abort();
    }
    if (failImages && hostname === 'images.unsplash.com') return route.abort();
    return route.continue();
  });
  try {
    const page = await context.newPage();
    const faults = [];
    page.on('pageerror', (error) => faults.push(error.message));
    page.setDefaultTimeout(8000);
    assert.equal((await page.goto(url.href, { waitUntil: 'domcontentloaded' }))?.status(), 200);
    await run(page);
    assert.deepEqual(blocked, [], 'Browsing the bar must not submit or open WhatsApp');
    assert.deepEqual(faults, []);
  } finally {
    await context.close();
  }
}

async function price(inPanel, product, amount) {
  await expect(inPanel.getByRole('listitem').filter({ hasText: product })).toContainText(amount);
}

function category(page, name) {
  return page.getByRole('tab', { name, exact: true });
}

async function noOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width);
}

async function photo(page, alt) {
  const image = page.getByRole('img', { name: alt });
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((element) => element.naturalWidth)).toBeGreaterThan(0);
  return image;
}

async function screenshot(page, name) {
  if (!evidence) return;
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  await page.screenshot({ path: `${evidence}/bar-${name}.jpg`, quality: 92, animations: 'disabled' });
}

test('PRESERVE: all eight catalog entries, final prices, activity, responsible copy and reservation are server rendered', async () => {
  await visit(async (page) => {
    const menu = page.locator('#carta');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('listitem')).toHaveCount(8);
    for (const [product, amount] of [[espresso, '$ 4.200'], ['Cortado', '$ 4.900'], ['Cappuccino italiano', '$ 6.800'], ['Medialunas de manteca (x2)', '$ 5.900'], ['Tostado de la casa', '$ 9.900'], [tonic, '$ 7.500'], ['Spritz sin alcohol', '$ 8.900'], [vermouth, '$ 9.500']]) {
      await price(menu, product, amount);
    }
    await expect(page.getByText(/café de especialidad del turno es de cortesía/i)).toBeVisible();
    await expect(page.getByText(/Domingos hasta las 20 h\./i)).toBeVisible();
    await expect(page.getByText('Barra abierta', { exact: true })).toBeVisible();
    const care = page.getByRole('region', { name: 'Alcohol y regreso' });
    await expect(care.getByRole('heading', { name: 'Alcohol y regreso' })).toBeVisible();
    await expect(care).toContainText('Las bebidas alcohólicas son para mayores de 18 años. Quienes tomen alcohol pueden coordinar un taxi o retirar el auto más tarde.');
    await expect(care).toContainText('La carta tiene tónica y spritz 0.0 para quienes conduzcan.');
    await expect(page.getByRole('link', { name: 'Reservar lavado + mesa' })).toHaveAttribute('href', new URL('reservar/', home).pathname);
    await page.getByRole('link', { name: 'Con alcohol', exact: true }).click();
    await expect(page).toHaveURL(`${bar}#carta-con-alcohol`);
    await price(menu, vermouth, '$ 9.500');
    await expect(menu.getByRole('listitem')).toHaveCount(8);
  }, { javaScriptEnabled: false });
});

test('keyboard tabs change the selected category, price list and editorial image; the menu stays in-page', async () => {
  await visit(async (page) => {
    await expect(category(page, 'Sin alcohol')).toHaveAttribute('aria-selected', 'true');
    await price(page.getByRole('tabpanel'), tonic, '$ 7.500');
    await expect(page.getByText(espresso, { exact: true })).toBeHidden();
    const hero = await photo(page, /salón.*mesas/i);
    await page.evaluate(() => scrollTo(0, 0));
    await screenshot(page, 'desktop-lounge');
    await page.getByRole('link', { name: 'Explorar la carta' }).click();
    await expect(page).toHaveURL(`${bar}#carta`);
    await screenshot(page, 'desktop-zero');
    await category(page, 'Sin alcohol').focus();
    await page.keyboard.press('ArrowRight');
    await expect(category(page, 'Café')).toBeFocused();
    assert.equal(await category(page, 'Café').evaluate((tab) => getComputedStyle(tab).outlineStyle), 'solid');
    await page.keyboard.press('Enter');
    await expect(category(page, 'Café')).toHaveAttribute('aria-selected', 'true');
    await expect(category(page, 'Sin alcohol')).toHaveAttribute('tabindex', '-1');
    await price(page.getByRole('tabpanel'), espresso, '$ 4.200');
    const bakery = await photo(page, /croissants/i);
    const bakerySrc = await bakery.getAttribute('src');
    assert.notEqual(bakerySrc, await hero.getAttribute('src'));
    await page.locator('#carta').evaluate((menu) => menu.scrollIntoView());
    await screenshot(page, 'desktop-carta');
    await page.keyboard.press('End');
    await expect(category(page, 'Con alcohol')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(category(page, 'Con alcohol')).toHaveAttribute('aria-selected', 'true');
    await price(page.getByRole('tabpanel'), vermouth, '$ 9.500');
    const drink = await photo(page, /cóctel.*ámbar/i);
    assert.notEqual(await drink.getAttribute('src'), bakerySrc);
    await page.locator('#carta').evaluate((menu) => menu.scrollIntoView());
    await screenshot(page, 'desktop-cocktail');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('tabpanel')).toBeFocused();
    await expect(page).toHaveURL(`${bar}#carta-con-alcohol`);
    await noOverflow(page);
  });
});

for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  test(`${width}px: direct category, price alignment and no overflow${width < 400 ? ' with touch' : ''}`, async () => {
    const touch = width < 400;
    await visit(async (page) => {
      await expect(category(page, 'Café')).toHaveAttribute('aria-selected', 'true');
      const panel = page.getByRole('tabpanel');
      await price(panel, espresso, '$ 4.200');
      const prices = await panel.getByText(/^\$ /).evaluateAll((elements) => elements.map((element) => {
        const { right } = element.getBoundingClientRect();
        return [right, getComputedStyle(element).fontVariantNumeric];
      }));
      assert.equal(prices.length, 5);
      assert.ok(prices.every(([right, numeric]) => Math.abs(right - prices[0][0]) < 1 && numeric.includes('tabular-nums')));
      if (touch) {
        const tab = category(page, 'Sin alcohol');
        assert.ok((await tab.boundingBox()).height >= 44);
        await tab.tap();
        await price(panel, tonic, '$ 7.500');
        await category(page, 'Café').tap();
        await price(panel, espresso, '$ 4.200');
        if (width === 390 && evidence) {
          await photo(page, /croissants/i);
          await page.locator('#carta').evaluate((menu) => menu.scrollIntoView());
          await screenshot(page, 'phone-carta');
          await page.getByRole('region', { name: 'Dos rituales. Una misma pausa.' }).evaluate((region) => region.scrollIntoView());
          await screenshot(page, 'phone-ritual');
          await photo(page, /salón.*mesas/i);
          await page.evaluate(() => scrollTo(0, 0));
          await screenshot(page, 'phone-lounge');
        }
      }
      await noOverflow(page);
    }, { viewport: { width, height: 844 }, hasTouch: touch, isMobile: touch }, { url: new URL('#carta-cafe', bar) });
  });
}

test('failed photographs leave a legible fallback, active selection and unchanged prices', async () => {
  await visit(async (page) => {
    await expect(page.getByText('Foto del salón no disponible', { exact: true })).toBeVisible();
    await category(page, 'Café').click();
    await expect(page.getByText('Foto de la mesa no disponible', { exact: true })).toBeVisible();
    await expect(page.getByRole('img', { name: /croissants/i })).toHaveCount(0);
    await price(page.getByRole('tabpanel'), espresso, '$ 4.200');
    await noOverflow(page);
    await page.locator('#carta').evaluate((menu) => menu.scrollIntoView());
    await screenshot(page, 'media-fallback');
  }, {}, { failImages: true });
});

test('reduced motion: the home preview reaches the bar and an Astro round trip restores the category', async () => {
  await visit(async (page) => {
    const preview = page.getByRole('link', { name: 'Ver la carta del bar' });
    await expect(preview).toHaveAttribute('href', bar.pathname);
    await page.evaluate(() => { window.barRouterProbe = true; });
    await preview.click();
    await expect(page).toHaveURL(bar.href);
    const coffee = category(page, 'Café');
    await coffee.click();
    await expect(coffee).toHaveAttribute('aria-selected', 'true');
    assert.deepEqual(await page.locator('#contenido').evaluate((root) => root.getAnimations({ subtree: true }).map((animation) => animation.playState)), []);
    await expect(page.locator('[data-gg-sweep]')).toBeHidden();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(coffee).toHaveAttribute('aria-selected', 'true');
    await page.evaluate(() => { window.barRouterProbe = true; });
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Inicio' }).click();
    await expect(page).toHaveURL(home.href);
    await page.goBack();
    await expect(page).toHaveURL(`${bar}#carta-cafe`);
    await expect(coffee).toHaveAttribute('aria-selected', 'true');
    assert.equal(await page.evaluate(() => window.barRouterProbe), true, 'navigation must keep the Astro document');
    await category(page, 'Sin alcohol').click();
    await price(page.getByRole('tabpanel'), tonic, '$ 7.500');
  }, { reducedMotion: 'reduce' }, { url: home });
});
