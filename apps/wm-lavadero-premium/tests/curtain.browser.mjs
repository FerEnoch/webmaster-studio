import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const home = new URL(process.env.CURTAIN_TEST_URL ?? 'http://localhost:3031/');
const legal = new URL('legal/', home);
const bar = new URL('bar/', home);
let browser;
before(async () => {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
});
after(async () => browser?.close());

async function visit(phone, reducedMotion, run) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone, hasTouch: phone, reducedMotion,
  });
  const blocked = [];
  await context.route('**/*', (route) => {
    const request = route.request();
    if (/whatsapp|^wa\.me$/i.test(new URL(request.url()).hostname) || !['GET', 'HEAD'].includes(request.method())) {
      blocked.push(request.url());
      return route.abort();
    }
    return route.continue();
  });
  await context.addInitScript(() => {
    const frames = [];
    function sample(event) {
      const overlay = document.querySelector('[data-gg-sweep]');
      const panel = overlay?.firstElementChild;
      const rect = panel?.getBoundingClientRect();
      const plate = panel && getComputedStyle(panel);
      const surface = overlay && getComputedStyle(overlay);
      const opaque = surface?.opacity === '1' && plate?.opacity === '1'
        && (plate.backgroundColor.startsWith('rgb(') || /^rgba\(.+, 1\)$/.test(plate.backgroundColor));
      const visible = surface?.visibility === 'visible' && rect?.width > 0;
      const left = visible ? rect.left / innerWidth : null;
      const right = visible ? rect.right / innerWidth : null;
      const full = !!(visible && opaque && left <= 0.001 && right >= 0.999 && rect.top <= 0 && rect.bottom >= innerHeight);
      frames.push({
        event, time: performance.now(), left, right, full, opaque: !!opaque,
        page: document.querySelector('#bar-title') ? 'bar' : document.querySelector('#terminos') ? 'legal' : 'other',
        native: document.getAnimations().some(({ effect }) => effect?.pseudoElement?.includes('view-transition')),
      });
    }
    for (const event of ['astro:before-preparation', 'astro:before-swap', 'astro:after-swap']) {
      document.addEventListener(event, () => sample(event));
    }
    function frame() { sample('frame'); requestAnimationFrame(frame); }
    requestAnimationFrame(frame);
    window.curtainProbe = { frames };
  });
  try {
    const page = await context.newPage();
    const faults = [];
    page.on('pageerror', ({ message }) => faults.push(message));
    page.on('console', (message) => {
      const { url } = message.location();
      if (message.type() === 'error' && (!url || new URL(url).origin === home.origin)) faults.push(message.text());
    });
    assert.equal((await page.goto(legal.href, { waitUntil: 'domcontentloaded' }))?.status(), 200);
    try {
      await run(page);
    } finally {
      assert.deepEqual(blocked, [], 'Navigation must not submit or open WhatsApp');
      assert.deepEqual(faults, []);
    }
  } finally {
    await context.close();
  }
}

const barLink = (page) => page.locator(`.gg-studio-header a[href="${bar.pathname}"]`);

async function openBar(page, phone) {
  if (phone) await page.locator('.gg-studio-header [data-nav-toggle]').tap();
  const link = barLink(page);
  await (phone ? link.tap() : link.click());
  await expect(page.locator('#bar-title')).toBeVisible();
  await expect(page).toHaveURL(bar.href);
}

async function waitForIdle(page) {
  await expect(page.locator('[data-gg-sweep]')).toBeHidden();
  // Include the first paint with the live page unoccluded.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
}

function assertSweep(frames, from, to, direction) {
  const prepare = frames.find((f) => f.event === 'astro:before-preparation');
  const before = frames.find((f) => f.event === 'astro:before-swap');
  const after = frames.find((f) => f.event === 'astro:after-swap');
  const partial = (f) => f.event === 'frame' && f.opaque && f.left !== null && f.left < 0.99 && f.right > 0.01 && !f.full;
  const entering = frames.filter((f) => partial(f) && f.page === from && f.time < before?.time);
  const revealing = frames.filter((f) => partial(f) && f.page === to && f.time > after?.time);
  const active = frames.filter((f) => f.left !== null);
  const duration = (active.at(-1)?.time ?? 0) - (active[0]?.time ?? 0);
  console.log(`${from} → ${to}: ${JSON.stringify({
    swapMs: Math.round(after?.time - prepare?.time), beforeCovered: before?.full, afterCovered: after?.full,
    firstOverlay: active[0]?.page, lastOverlay: active.at(-1)?.page,
    entering: entering.length, revealing: revealing.length, durationMs: Math.round(duration),
  })}`);
  assert.equal(prepare?.page, from);
  assert.equal(prepare?.left, null);
  assert.equal(entering.length >= 2, true, 'The opaque plate must travel over the outgoing content first');
  assert.equal(before?.page, from);
  assert.equal(before?.full, true, 'The outgoing viewport must be fully covered at the handoff');
  assert.equal(after?.page, to);
  assert.equal(after?.full, true, 'No incoming content is visible at the handoff');
  assert.equal(revealing.length >= 2, true, 'The plate must continue over the incoming content');
  const edges = [...entering, ...revealing].map((f) => direction === 1 ? f.left : -f.right);
  assert.ok(edges.every((edge, i) => i === 0 || edge >= edges[i - 1] - 0.015), 'Only one sweep, in the navigation direction');
  assert.ok(duration >= 600 && duration <= 1100, `Expected a discernible sweep, got ${duration} ms`);
  assert.ok(frames.every((f) => !f.native), 'No competing screenshot animation');
  assert.equal(frames.at(-1).page, to);
  assert.equal(frames.at(-1).left, null);
}

for (const phone of [false, true]) {
  const device = phone ? 'phone' : 'desktop';
  test(`${device}: legal → bar → Back is covered at both swaps`, async () => {
    await visit(phone, 'no-preference', async (page) => {
      await waitForIdle(page);
      const direct = await page.evaluate(() => window.curtainProbe.frames.splice(0));
      assert.ok(direct.length > 0 && direct.every((f) => f.left === null && !f.native));
      await openBar(page, phone);
      await waitForIdle(page);
      const forward = await page.evaluate(() => window.curtainProbe.frames.splice(0));
      await page.goBack();
      await expect(page.locator('#terminos')).toBeVisible();
      await expect(page).toHaveURL(legal.href);
      await waitForIdle(page);
      const back = await page.evaluate(() => window.curtainProbe.frames.splice(0));
      const failures = [];
      for (const args of [[forward, 'legal', 'bar', 1], [back, 'bar', 'legal', -1]]) {
        try { assertSweep(...args); } catch (error) { failures.push(error); }
      }
      assert.deepEqual(failures.map(({ message }) => message), []);
    });
  });

  test(`${device}: hash, reload and reduced-motion navigation never show a curtain`, async () => {
    await visit(phone, 'no-preference', async (page) => {
      await page.locator('a[href="#terminos"]').first().click();
      await expect(page).toHaveURL(`${legal.href}#terminos`);
      await expect(page.locator('#terminos')).toBeInViewport();
      await expect(page.locator('#terminos')).toBeFocused();
      await waitForIdle(page);
      const hashFrames = await page.evaluate(() => window.curtainProbe.frames);
      assert.ok(hashFrames.every((f) => f.left === null && !f.native && f.event === 'frame'));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('#terminos')).toBeInViewport();
      await waitForIdle(page);
      const reloadFrames = await page.evaluate(() => window.curtainProbe.frames);
      assert.ok(reloadFrames.every((f) => f.left === null && !f.native && f.event === 'frame'));
    });
    await visit(phone, 'reduce', async (page) => {
      await openBar(page, phone);
      await expect(page.locator('#contenido')).toBeFocused();
      await page.goBack();
      await expect(page.locator('#terminos')).toBeVisible();
      await waitForIdle(page);
      const frames = await page.evaluate(() => window.curtainProbe.frames);
      const swaps = frames.filter((f) => f.event === 'astro:after-swap').map((f) => f.page);
      assert.deepEqual(swaps, ['bar', 'legal']);
      assert.ok(frames.every((f) => f.left === null && !f.native));
      console.log(`${device} preserve: hash focus, reload position, two same-document reduced-motion swaps, no curtain`);
    });
  });
}

test('Back in the first reveal frame cannot leave an outgoing plate over the restored page', async () => {
  await visit(false, 'no-preference', async (page) => {
    await page.evaluate(() => {
      document.addEventListener('astro:after-swap', () => requestAnimationFrame(() => history.back()), { once: true });
    });
    await barLink(page).click();
    await page.waitForFunction(() => window.curtainProbe.frames.filter((f) => f.event === 'astro:after-swap').length === 2);
    await expect(page).toHaveURL(legal.href);
    await expect(page.locator('#contenido')).toBeFocused();
    await waitForIdle(page);
    const frames = await page.evaluate(() => window.curtainProbe.frames);
    assert.deepEqual(frames.filter((f) => f.event === 'astro:after-swap').map((f) => [f.page, f.full]), [['bar', true], ['legal', true]]);
    assert.equal(frames.at(-1).left, null);
    assert.ok(frames.every((f) => !f.native));
  });
});

test('a second link during cover supersedes the first destination', async () => {
  await visit(false, 'no-preference', async (page) => {
    const services = new URL('servicios/', home);
    const selector = `.gg-studio-header a[href="${services.pathname}"]`;
    await page.evaluate((selector) => {
      function replaceDuringCover() {
        const frame = window.curtainProbe.frames.at(-1);
        if (frame?.opaque && frame.left > -0.85 && frame.left < -0.2) {
          document.querySelector(selector).click();
        } else {
          requestAnimationFrame(replaceDuringCover);
        }
      }
      document.addEventListener('astro:before-preparation', () => requestAnimationFrame(replaceDuringCover), { once: true });
    }, selector);
    await barLink(page).click();
    await expect(page).toHaveURL(services.href);
    await expect(page.locator(selector)).toHaveAttribute('aria-current', 'page');
    await waitForIdle(page);
    const frames = await page.evaluate(() => window.curtainProbe.frames);
    assert.equal(frames.filter((f) => f.event === 'astro:before-preparation').length, 2);
    assert.deepEqual(frames.filter((f) => f.event === 'astro:after-swap').map((f) => [f.page, f.full]), [['other', true]]);
    assert.equal(frames.at(-1).left, null);
  });
});

test('a non-HTML fetch falls back to a full navigation without lowering the curtain', async () => {
  await visit(false, 'no-preference', async (page) => {
    await page.evaluate(() => {
      window.addEventListener('beforeunload', () => {
        const overlay = document.querySelector('[data-gg-sweep]');
        sessionStorage.setItem('curtainFallback', JSON.stringify({
          frames: window.curtainProbe.frames,
          hidden: getComputedStyle(overlay).visibility === 'hidden',
        }));
      }, { once: true });
    });
    await page.context().route(bar.href, (route) => route.request().isNavigationRequest()
      ? route.continue()
      : route.fulfill({ contentType: 'text/plain', body: 'Not HTML' }));
    await barLink(page).click();
    await expect(page.locator('#bar-title')).toBeVisible();
    await expect(page).toHaveURL(bar.href);
    await waitForIdle(page);
    const old = await page.evaluate(() => JSON.parse(sessionStorage.getItem('curtainFallback')));
    assert.equal(old?.hidden, true);
    assert.ok(old.frames.some((f) => f.event === 'astro:before-preparation'));
    assert.ok(old.frames.every((f) => f.left === null && !f.native && f.event !== 'astro:after-swap'));
    const frames = await page.evaluate(() => window.curtainProbe.frames);
    assert.ok(frames.every((f) => f.left === null && !f.native && f.event === 'frame'));
  });
});
