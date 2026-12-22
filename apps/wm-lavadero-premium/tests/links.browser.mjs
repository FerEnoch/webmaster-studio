import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const home = new URL(process.env.LINKS_TEST_URL ?? 'http://localhost:3031/');
const url = (path) => new URL(path, home).href;
const visualAssets = new Set(['images.unsplash.com', 'fonts.googleapis.com', 'fonts.gstatic.com']);
let browser;
before(async () => { browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }); });
after(async () => browser?.close());

async function visit(path, run, { phone = false, reducedMotion = 'no-preference', viewport, observeContact = false } = {}) {
  const context = await browser.newContext({
    reducedMotion, viewport: viewport ?? (phone ? { width: 390, height: 800 } : { width: 1200, height: 800 }),
    isMobile: phone, hasTouch: phone,
  });
  const unsafe = [];
  await context.route('**/*', (route) => {
    const request = route.request();
    const destination = new URL(request.url());
    if (request.method() === 'GET' && (destination.origin === home.origin
      || (visualAssets.has(destination.hostname) && !request.isNavigationRequest()))) {
      if (observeContact && destination.hostname === 'fonts.googleapis.com') return route.abort('namenotresolved');
      return route.continue();
    }
    // This route is used exclusively to verify the external link opens in a new tab. No external request is sent.
    if (request.isNavigationRequest() && request.method() === 'GET'
      && destination.href === 'https://www.argentina.gob.ar/produccion/defensadelconsumidor') {
      return route.fulfill({ contentType: 'text/html', body: '<title>Destino de prueba</title>' });
    }
    unsafe.push(`${request.method()} ${request.url()}`);
    return route.abort();
  });
  const installProbe = (observeContact) => {
    const probe = { frames: [], swaps: [], start: 0, contact: [] };
    function sampleContact(event) {
      if (!observeContact) return;
      const target = document.getElementById('consulta');
      if (!target) return;
      const top = target.getBoundingClientRect().top;
      const header = document.querySelector('[data-wm-header]').getBoundingClientRect().bottom;
      probe.contact.push({ event, y: scrollY, top, header });
    }
    const sample = (time) => {
      sampleContact('frame');
      probe.frames.push({ y: scrollY, time, covered: document.querySelector('[data-gg-sweep]')?.hasAttribute('data-active') });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    document.addEventListener('astro:after-swap', () => {
      sampleContact('astro:after-swap');
      probe.swaps.push({ time: performance.now(), y: scrollY, href: location.href });
    });
    for (const event of ['astro:page-load', 'scrollend']) document.addEventListener(event, () => sampleContact(event));
    window.linkProbe = probe;
  };
  try {
    if (observeContact) await context.addInitScript(installProbe, true);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    assert.equal((await page.goto(url(path), { waitUntil: 'domcontentloaded' }))?.status(), 200);
    await expect(page.locator('[data-wm-header]')).toHaveAttribute('data-ready', 'true');
    await page.evaluate(() => document.fonts.ready);
    if (!observeContact) await page.evaluate(installProbe, false);
    await run(page);
    assert.deepEqual(unsafe, []);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const frames = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const mark = (page) => page.evaluate(() => { linkProbe.start = scrollY; linkProbe.frames = []; linkProbe.swaps = []; });
const y = (page) => page.evaluate(() => scrollY);
const go = (page, selector) => page.locator(selector).first().evaluate((link) => link.click());

async function tapInPlace(page, locator) {
  await expect(locator).toBeInViewport({ ratio: 1 });
  const box = await locator.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

async function arrived(page, id) {
  await expect(page.locator(id ? `#${id}` : 'main')).toBeFocused();
  await page.waitForFunction((id) => {
    if (!id) return scrollY === 0;
    const destination = document.getElementById(id);
    const top = destination.getBoundingClientRect().top;
    const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart);
    const margin = parseFloat(getComputedStyle(destination).scrollMarginBlockStart);
    const max = document.documentElement.scrollHeight - innerHeight;
    return Math.abs(scrollY - Math.max(0, Math.min(max, scrollY + top - inset - margin))) <= 2;
  }, id);
  if (id) {
    const geometry = await page.locator(`#${id}`).evaluate((target) => [target.getBoundingClientRect().top,
      document.querySelector('[data-wm-header]').getBoundingClientRect().bottom, innerHeight]);
    assert.ok(geometry[0] >= geometry[1] && geometry[0] < geometry[2], `destination clears the sticky header: ${geometry}`);
  }
  await frames(page);
}

async function travel(page, { cross = false } = {}) {
  const state = await page.evaluate(() => ({ ...linkProbe, end: scrollY }));
  assert.equal(state.swaps.length, cross ? 1 : 0, 'only a page change may swap');
  if (cross) assert.equal(state.swaps[0].y, 0, 'swap sets the new page at top before fragment travel');
  else assert.ok(state.frames.every(({ covered }) => !covered), 'same-page travel never lowers the curtain');
  const start = cross ? 0 : state.start;
  const direction = Math.sign(state.end - start);
  const samples = state.frames.filter(({ time }) => !cross || time >= state.swaps[0].time);
  const middle = samples.filter(({ y }) => (y - start) * direction > 3 && (state.end - y) * direction > 3);
  assert.ok(new Set(middle.map(({ y }) => y)).size >= 3, `visible intermediate positions between ${start} and ${state.end}: ${samples.map(({ y }) => y)}`);
  assert.ok(middle.at(-1).time - middle[0].time >= 65, 'travel must be perceptible');
  assert.ok(samples.every(({ y }, index) => !index || (y - samples[index - 1].y) * direction >= -2), 'one travel, with no jump back');
}

test('legal fragments and the current mobile menu route scroll, focus and survive Back/Forward without a swap', async () => {
  await visit('legal/', async (page) => {
    const section = page.locator('.gg-legal-index a[href="#cancelaciones"]');
    await section.focus();
    await mark(page);
    const initialY = await y(page);
    await section.press('Enter');
    await expect(page).toHaveURL(url('legal/#cancelaciones'));
    await arrived(page, 'cancelaciones');
    await travel(page);
    const sectionY = await y(page);

    const toggle = page.locator('[data-nav-toggle]');
    await tapInPlace(page, toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    assert.equal(await y(page), sectionY, 'opening the sticky menu must not reposition the page');
    await mark(page);
    await tapInPlace(page, page.locator('[data-wm-menu-panel] [aria-current="page"]'));
    await expect(page).toHaveURL(url('legal/'));
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await arrived(page);
    await travel(page);
    await page.goBack();
    await expect(page).toHaveURL(url('legal/#cancelaciones'));
    assert.equal(await y(page), sectionY);
    await page.goBack();
    await expect(page).toHaveURL(url('legal/'));
    assert.equal(await y(page), initialY);
    await page.goForward();
    assert.equal(await y(page), sectionY);
    await page.goForward();
    await expect(page).toHaveURL(url('legal/'));
    assert.equal(await y(page), 0);
    assert.equal(await page.evaluate(() => linkProbe.swaps.length), 0);
  }, { phone: true });
});

test('mobile menu contact travel settles on the live layout after Legal Back/Forward', async () => {
  await visit('legal/', async (page) => {
    const toggle = page.getByRole('button', { name: 'Menú' });
    const legal = page.locator('[data-wm-menu-panel] [aria-current="page"]');
    await page.locator('.gg-legal-index a[href="#defensa"]').tap();
    await expect(page).toHaveURL(url('legal/#defensa'));
    await arrived(page, 'defensa');
    const defenseY = await y(page);
    await tapInPlace(page, toggle);
    await tapInPlace(page, legal);
    await expect(page).toHaveURL(url('legal/'));
    await arrived(page);
    await page.goBack();
    await expect(page).toHaveURL(url('legal/#defensa'));
    assert.equal(await y(page), defenseY);
    await page.goForward();
    await expect(page).toHaveURL(url('legal/'));
    assert.equal(await y(page), 0);
    await tapInPlace(page, toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await mark(page);
    await tapInPlace(page, page.getByRole('link', { name: 'Consulta de prueba', exact: true }).and(page.locator('[data-wm-menu-link]')));
    await expect(page).toHaveURL(url('contacto/#consulta'));
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#consulta')).toBeFocused();
    await page.waitForFunction(() => linkProbe.contact.some(({ event, y }) => event === 'scrollend' && y > 0));
    await expect(page.locator('[data-gg-sweep]')).toBeHidden();
    await frames(page);
    const geometry = await page.evaluate(() => linkProbe.contact.filter(({ event }) => event !== 'frame'));
    const stops = geometry.filter(({ event, y }) => event === 'scrollend' && y > 0);
    assert.equal(stops.length, 1, `expected one contact scroll: ${JSON.stringify(geometry)}`);
    assert.ok(stops[0].top >= stops[0].header && stops[0].top < 844, `settled below sticky header: ${JSON.stringify(geometry)}`);
    await arrived(page, 'consulta');
    assert.equal(await y(page), stops[0].y, 'no post-settle correction');
    await travel(page, { cross: true });
  }, { phone: true, viewport: { width: 390, height: 844 }, observeContact: true });
});

test('the Bar CTA with a slashless href stays on the same page; a cross-page footer fragment sweeps then scrolls once', async () => {
  await visit('bar/', async (page) => {
    await page.locator('a.gg-bar-menu-link').evaluate((a) => { a.pathname = a.pathname.replace(/\/$/, ''); });
    await mark(page);
    await page.locator('a.gg-bar-menu-link').click();
    await expect(page).toHaveURL(url('bar/#carta'));
    await arrived(page, 'carta');
    await travel(page);
    const barY = await y(page);

    const terms = page.locator('footer a[href$="#terminos"]');
    await terms.evaluate((a) => { a.pathname = a.pathname.replace(/\/$/, ''); });
    await mark(page);
    await terms.evaluate((a) => a.click());
    await expect(page).toHaveURL(url('legal/#terminos'));
    await arrived(page, 'terminos');
    await expect(page.locator('#terminos:target')).toBeFocused();
    await travel(page, { cross: true });
    assert.ok(await page.evaluate(() => linkProbe.frames.some(({ covered }) => covered)));
    const termsY = await y(page);
    await page.goBack();
    await expect(page).toHaveURL(url('bar/#carta'));
    await expect.poll(() => y(page)).toBe(barY);
    await page.goForward();
    await expect(page).toHaveURL(url('legal/#terminos'));
    await expect.poll(() => y(page)).toBe(termsY);
  });
});

test('contact links scroll on arrival, but reduced motion lands instantly and the demo form does not navigate', async () => {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await visit('reservar/', async (page) => {
      await mark(page);
      await go(page, 'main a[href$="#consulta"]');
      await expect(page).toHaveURL(url('contacto/#consulta'));
      await arrived(page, 'consulta');
      if (reducedMotion === 'reduce') {
        const state = await page.evaluate(() => ({ ...linkProbe, y: scrollY }));
        assert.ok(state.frames.every(({ covered, y }) => !covered && (y === 0 || y === state.y)), 'no animated samples with reduced motion');
      } else await travel(page, { cross: true });
      const form = page.locator('[data-wm-demo-form]');
      await form.locator('#contact-name').fill('Cliente de prueba');
      await form.locator('#contact-channel').fill('cliente@example.invalid');
      await mark(page);
      await form.locator('button').evaluate((button) => button.click());
      await expect(page.locator('[data-wm-demo-done]')).toBeFocused();
      await expect(form).toBeHidden();
      await expect(page).toHaveURL(url('contacto/#consulta'));
      await frames(page);
      assert.equal(await page.evaluate(() => linkProbe.swaps.length), 0);
    }, { reducedMotion });
  }
});

test('Escape stops an in-progress fragment and a later link or page navigation can take over', async () => {
  await visit('servicios/', async (page) => {
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    await page.evaluate(() => {
      addEventListener('scroll', function interrupt() {
        if (scrollY <= 10) return;
        removeEventListener('scroll', interrupt);
        linkProbe.stopped = scrollY;
        dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      });
    });
    await go(page, 'a[href="#cotizacion"]');
    await expect(page).toHaveURL(url('servicios/#cotizacion'));
    await page.waitForFunction(() => linkProbe.stopped > 0);
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 650)));
    const stopped = await page.evaluate(() => [scrollY, linkProbe.stopped, document.getElementById('cotizacion').getBoundingClientRect().top]);
    assert.equal(stopped[0], stopped[1]);
    assert.ok(stopped[2] > 110, 'escaping stopped short of the destination');
    await mark(page);
    await go(page, 'a[href="#cotizacion"]');
    await arrived(page, 'cotizacion');
    await travel(page);
    await page.evaluate((target) => {
      const cancel = () => {
        if (scrollY >= linkProbe.start - 3) return;
        removeEventListener('scroll', cancel);
        document.querySelector(`[data-wm-menu-panel] a[href="${target}"]`).click();
      };
      addEventListener('scroll', cancel);
    }, new URL('legal/', home).pathname);
    await mark(page);
    await go(page, 'header a[aria-current="page"]');
    await expect(page).toHaveURL(url('legal/'));
    await arrived(page);
    await expect(page.locator('[data-gg-sweep]')).toBeHidden();
    assert.equal(await y(page), 0);
    assert.equal(await page.evaluate(() => linkProbe.swaps.length), 1);
  });
});

test('an in-page link also supersedes a route when the curtain is already covering', async () => {
  await visit('legal/', async (page) => {
    await page.evaluate(() => {
      const overlay = document.querySelector('[data-gg-sweep]');
      const observer = new MutationObserver(() => {
        if (!overlay.hasAttribute('data-active')) return;
        observer.disconnect();
        document.querySelector('.gg-legal-index a[href="#privacidad"]').click();
      });
      observer.observe(overlay, { attributes: true, attributeFilter: ['data-active'] });
    });
    await go(page, '[data-wm-menu-panel] a[href$="/bar/"]');
    await expect(page).toHaveURL(url('legal/#privacidad'));
    await arrived(page, 'privacidad');
    await expect(page.locator('[data-gg-sweep]')).toBeHidden();
    assert.equal(await page.evaluate(() => linkProbe.swaps.length), 0);
  });
});

test('skip, tabs, modified and target-blank clicks retain ordinary browser/component behavior', async () => {
  await visit('bar/', async (page) => {
    await page.keyboard.press('Tab');
    await expect(page.locator('.gg-skip')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url('bar/#contenido'));
    await expect(page.locator('main')).toBeFocused();
    assert.equal(await page.evaluate(() => linkProbe.swaps.length), 0);
    const cafe = page.getByRole('tab', { name: 'Café', exact: true });
    const historyLength = await page.evaluate(() => history.length);
    await cafe.click();
    await expect(cafe).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Café' })).toBeVisible();
    await expect(page).toHaveURL(url('bar/#carta-cafe'));
    assert.equal(await page.evaluate(() => history.length), historyLength);
    const terms = page.locator('footer a[href$="#terminos"]');
    const [newTab] = await Promise.all([page.context().waitForEvent('page'), terms.click({ modifiers: ['Control'] })]);
    await expect(newTab).toHaveURL(url('legal/#terminos'));
    await newTab.close();
    const external = page.locator('footer a[target="_blank"]');
    const [popup] = await Promise.all([page.waitForEvent('popup'), external.click()]);
    await expect(popup).toHaveTitle('Destino de prueba');
    await popup.close();
    await expect(page).toHaveURL(url('bar/#carta-cafe'));
    assert.equal(await page.evaluate(() => linkProbe.swaps.length), 0);
  });
});
