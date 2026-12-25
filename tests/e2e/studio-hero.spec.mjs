import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const scope = inventory();

test('hero scene code is only loaded on the studio home', async ({ page, baseURL }) => {
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  const bundleBase = new URL('/_astro/', baseURL).href;
  const heroScripts = async (path) => {
    const responses = [];
    const capture = (response) => {
      if (response.request().resourceType() === 'script' && response.url().startsWith(bundleBase)) {
        responses.push(response);
      }
    };
    page.on('response', capture);
    try {
      expect((await page.goto(path)).status()).toBe(200);
      const scripts = await Promise.all(responses.map(async (response) => [response.url(), await response.text()]));
      const inline = await page.locator('script:not([src])').allTextContents();
      scripts.push(...inline.map((code) => ['inline script', code]));
      // Identify the scene by its resume action rather than a generated chunk name.
      return scripts.filter(([, code]) => code.includes('Reanudar escena')).map(([url]) => url);
    } finally {
      page.off('response', capture);
    }
  };

  expect(await heroScripts('/')).not.toEqual([]);
  expect(await heroScripts('/soluciones/')).toEqual([]);
});

async function leaveHero(hero) {
  // Clear fractional edge pixels as well as the visible section.
  await hero.evaluate((node) => window.scrollTo({ top: node.getBoundingClientRect().bottom + scrollY + 2, behavior: 'instant' }));
  await expect(hero).not.toBeInViewport();
}

for (const short of [false, true]) {
  test(`studio hero: orbital depth follows scroll (${short ? 'short' : 'regular'})`, async ({ page }, info) => {
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    const mobile = info.project.name === 'mobile';
    await page.setViewportSize(mobile
      ? (short ? { width: 320, height: 420 } : { width: 390, height: 844 })
      : (short ? { width: 1280, height: 520 } : { width: 1440, height: 900 }));
    expect((await page.goto('/')).status()).toBe(200);
    const hero = page.locator('#hero');
    const title = hero.getByRole('heading', { level: 1 });
    await expect(title).toHaveCSS('opacity', '1');
    await expect(hero.locator('svg.hero-symbol')).toHaveCSS('opacity', '1');
    const geometry = () => hero.evaluate((node) => {
      const rect = (selector) => node.querySelector(selector).getBoundingClientRect();
      const projected = rect('.arc');
      const dot = rect('.sat');
      const edge = document.querySelector('#enfoque').getBoundingClientRect().top;
      const matrix = (selector) => new DOMMatrix(getComputedStyle(node.querySelector(selector)).transform);
      const arc = matrix('.arc');
      return { clearance: edge - Math.max(projected.bottom, dot.bottom),
        angle: Math.atan2(arc.b, arc.a) * 180 / Math.PI, depth: arc.m33,
        brandRotation: matrix('.wordmark-mark').b, height: node.offsetHeight,
        title: rect('h1').toJSON(), kicker: rect('.kicker'), mark: rect('.wordmark-mark').toJSON(),
        symbol: rect('.hero-symbol').toJSON(), headerBottom: document.querySelector('[data-wm-header]').getBoundingClientRect().bottom,
        scrollWidth: document.documentElement.scrollWidth };
    });
    const before = await geometry();
    expect(before.symbol.top).toBeGreaterThanOrEqual(before.headerBottom);
    expect(before.symbol.bottom).toBeLessThan(before.kicker.top);
    expect(before.symbol.left).toBeGreaterThanOrEqual(0);
    expect(before.symbol.right).toBeLessThanOrEqual(page.viewportSize().width);
    expect(before.scrollWidth).toBeLessThanOrEqual(page.viewportSize().width);
    expect(before.kicker.bottom).toBeLessThan(before.title.top);
    expect(before.mark.left).toBeGreaterThanOrEqual(before.title.left);
    if (short) expect(before.title.bottom, 'short hero shows the entire title on load').toBeLessThanOrEqual(page.viewportSize().height);
    await page.screenshot({ path: info.outputPath('hero-entry.png') });
    const journey = Math.round(before.height * .55);
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), journey);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(journey);
    // ScrollTrigger paints on its own tick. Capture the same settled
    // compositor pose used as visual evidence before comparing geometry.
    await page.screenshot({ path: info.outputPath('hero-scroll.png') });
    const moving = await geometry();
    expect(moving.symbol.bottom).toBeLessThan(moving.kicker.top);
    expect(moving.kicker.bottom).toBeLessThan(moving.title.top);
    expect(moving.mark.left).toBeGreaterThanOrEqual(moving.title.left);
    await expect(title).toHaveCSS('opacity', '1');
    await leaveHero(hero);
    const end = await geometry();
    expect(end.angle - before.angle).toBeCloseTo(20, 1);
    expect(moving.angle).toBeGreaterThan(before.angle);
    expect(moving.angle).toBeLessThan(end.angle);
    for (const frame of [before, moving, end]) {
      expect(frame.clearance, 'even the projected bounding box clears Enfoque').toBeGreaterThan(0);
      expect(frame.depth).toBeCloseTo(before.depth, 2);
      expect(frame.brandRotation).toBeCloseTo(0, 3);
    }
  });
}

const pose = (page) => page.locator('#hero').evaluate((hero) => {
  const dot = hero.querySelector('.sat').getBoundingClientRect();
  const orbit = new DOMMatrix(getComputedStyle(hero.querySelector('.sat-orbit')).transform);
  return {
    time: performance.now(), angle: Math.atan2(orbit.b, orbit.a) * 180 / Math.PI,
    x: dot.x, y: dot.y + scrollY,
  };
});

test('studio hero: continuous 40-second orbit pauses outside the hero', async ({ page }) => {
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  await page.goto('/');
  await expect(page.locator('#hero h1')).toHaveCSS('opacity', '1');
  const start = await pose(page);
  await expect.poll(async () => (await pose(page)).angle - start.angle).toBeGreaterThan(8);
  const next = await pose(page);
  const period = 360 * (next.time - start.time) / (next.angle - start.angle) / 1000;
  expect(period).toBeGreaterThan(37);
  expect(period).toBeLessThan(43);
  expect(Math.hypot(next.x - start.x, next.y - start.y)).toBeGreaterThan(1);
  await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'instant' }));
  const scrolled = await pose(page);
  expect(Math.abs(scrolled.angle - next.angle)).toBeLessThan(15);
  await expect.poll(async () => (await pose(page)).angle - scrolled.angle).toBeGreaterThan(2);
  await leaveHero(page.locator('#hero'));
  const paused = await pose(page);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect((await pose(page)).angle).toBe(paused.angle);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(async () => (await pose(page)).angle - paused.angle).toBeGreaterThan(2);
});

// Track painted points, not the fixed background's bounding box.
const points = (field) => field.locator('svg circle:first-child').evaluateAll((nodes) =>
  nodes.map((node) => {
    const { x, y } = node.getBoundingClientRect();
    return { x, y };
  }));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

async function expectDrift(field) {
  await expect(field).toBeVisible();
  await expect(field).toHaveCSS('pointer-events', 'none');
  await expect(field).toHaveAttribute('aria-hidden', 'true');
  const [far, near] = await points(field);
  await expect(field.locator('svg circle:first-child').last()).toBeInViewport();
  await expect.poll(async () => {
    const [a, b] = await points(field);
    return Math.min(distance(far, a), distance(near, b),
      Math.hypot((a.x - far.x) - (b.x - near.x), (a.y - far.y) - (b.y - near.y)));
  }, { timeout: 2500, intervals: [300] }).toBeGreaterThan(7);
}

// Compare points relative to their own field: Enfoque travels with the video band.
async function expectAmbientScroll(field, pixels) {
  const { travel, elapsed, scrolled } = await field.evaluate(async (node, pixels) => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const positions = () => {
      const origin = node.getBoundingClientRect();
      return [...node.querySelectorAll('svg circle:first-child')].map((point) => {
        const box = point.getBoundingClientRect();
        return { x: box.x - origin.x, y: box.y - origin.y };
      });
    };
    const start = await frame();
    const before = positions();
    const previous = scrollY;
    window.scrollBy({ top: pixels, behavior: 'instant' });
    let now = await frame();
    while (now - start < 200) now = await frame();
    const travel = positions().map((p, i) => Math.hypot(p.x - before[i].x, p.y - before[i].y));
    return { travel, elapsed: (now - start) / 1000, scrolled: scrollY - previous };
  }, pixels);
  expect(scrolled).toBe(pixels);
  // Allow ongoing drift, including rotation of the near field, but no scroll jump.
  expect.soft(travel[0]).toBeLessThan(12 * elapsed + 2);
  expect.soft(travel[1]).toBeLessThan(40 * elapsed + 2);
}

async function expectOrganicMouse(page, field) {
  // Translation and rotation preserve spacing. Changes here must come from
  // different responses within each depth, not the ambient animation.
  const spacing = () => field.locator('svg').evaluateAll((layers) => layers.map((layer) => {
    const center = (point) => {
      const rect = point.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    };
    const a = center(layer.querySelector('circle:first-child'));
    const b = center(layer.querySelector('circle:nth-child(5)'));
    return Math.hypot(a.x - b.x, a.y - b.y);
  }));
  const { width, height } = page.viewportSize();
  // Chromium reports zero movement on pointer entry. Start the gesture at rest.
  await page.mouse.move(width / 2, height / 2);
  const before = await spacing();
  await page.mouse.move(width - 32, height / 2);
  await expect.poll(async () => {
    const [far, near] = await spacing();
    return Math.min(Math.abs(far - before[0]), Math.abs(near - before[1]) / 2);
  }).toBeGreaterThan(7);
  const right = await spacing();
  await page.mouse.move(32, height / 2);
  await expect.poll(async () => {
    const [far, near] = await spacing();
    return Math.min(Math.abs(far - right[0]), Math.abs(near - right[1]) / 2);
  }).toBeGreaterThan(14);
}

for (const path of ['/', '/soluciones/']) {
  test(`studio stardust: depth, independent mouse responses and scroll-neutral drift on ${path}`, async ({ page }, info) => {
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    await page.goto(path);
    const field = page.locator('body > .stardust');
    await expect(field).toHaveCSS('position', 'fixed');
    await expectDrift(field);
    await expectAmbientScroll(field, 420);
    if (info.project.name === 'desktop') await expectOrganicMouse(page, field);
    if (path === '/') {
      await leaveHero(page.locator('#hero'));
      const band = page.locator('#enfoque .stardust');
      await expectDrift(band);
      await expectAmbientScroll(band, 240);
      await page.locator('#contacto').evaluate((node) => node.scrollIntoView({ behavior: 'instant' }));
    }
    await expectDrift(field);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(field.locator('svg').last()).toHaveCSS('transform', 'none');
    const still = await points(field);
    await page.mouse.move(80, 200);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('main h1')).toBeVisible();
    expect(await points(field)).toEqual(still);
  });
}

for (const width of [320, 390, 1440, 1920, 2560]) {
  test(`studio hero: satellite composition at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Viewport is set explicitly');
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    await page.setViewportSize({ width, height: width < 600 ? 900 : 1440 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const hero = page.locator('#hero');
    const mark = hero.getByRole('button', { name: 'Activar el destello orbital' });
    const kicker = hero.getByText('Estudio de desarrollo de software', { exact: true });
    const title = hero.locator('h1');
    const cta = hero.locator('a.btn').first();
    const secondary = hero.getByRole('link', { name: 'Soluciones a medida', exact: true });
    await expect(mark).toBeVisible();
    await expect(cta).toHaveText('Solicitar cotización');
    await expect(cta).toHaveAttribute('href', '#contacto');
    await expect(secondary).toHaveAttribute('href', '#demos');
    const actions = hero.locator('.actions');
    const boxes = await Promise.all([kicker, title, actions].map((item) => item.boundingBox()));
    const [eyebrow, heading, action] = boxes;
    expect(eyebrow.y + eyebrow.height).toBeLessThan(heading.y);
    const letter = await mark.boundingBox();
    expect(letter.x).toBeGreaterThanOrEqual(heading.x);
    expect(letter.y + letter.height).toBeLessThanOrEqual(heading.y + heading.height + 1);
    for (const box of [...boxes, await cta.boundingBox()]) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    for (const box of boxes) {
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(3);
    }
    expect(action.height).toBeGreaterThanOrEqual(44);
    await cta.focus();
    await expect(cta).toBeFocused();
    const focus = await cta.evaluate((node) => ({ outline: getComputedStyle(node).outlineStyle, shadow: getComputedStyle(node).boxShadow }));
    expect(focus.outline !== 'none' || focus.shadow !== 'none').toBeTruthy();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  });
}

for (const { width, height, widerFont } of [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 320, height: 720 },
  { width: 320, height: 720, widerFont: true },
  { width: 390, height: 844 },
]) {
  test(`studio hero: composition fits the first viewport at ${width}x${height}${widerFont ? ' with wider system font metrics' : ''}`, async ({ page, baseURL }, info) => {
    test.skip(info.project.name !== 'desktop', 'Viewport is set explicitly');
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    await page.setViewportSize({ width, height });
    if (widerFont) {
      await page.route((url) => url.origin === new URL(baseURL).origin && url.pathname.endsWith('.css'), async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, body: `${await response.text()}\nhtml body { font-family: "DejaVu Sans", system-ui, sans-serif; }` });
      });
    }
    await page.goto('/');
    // Fonts and the hero intro reveal both shift geometry: settle both first.
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
    });
    await expect(page.locator('#hero svg.hero-symbol')).toHaveCSS('opacity', '1');
    const geo = await page.evaluate(() => {
      const hero = document.querySelector('#hero');
      const header = document.querySelector('[data-wm-header]');
      const rect = (node) => node.getBoundingClientRect().toJSON();
      return {
        hero: rect(hero),
        header: rect(header),
        symbol: rect(hero.querySelector('.hero-symbol')),
        title: rect(hero.querySelector('h1')),
        kicker: rect(hero.querySelector('.kicker')),
        rail: rect(hero.querySelector('.orbit-rail')),
        cta: rect(hero.querySelector('a.btn')),
        vh: innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(geo.symbol.top, JSON.stringify(geo)).toBeGreaterThanOrEqual(geo.header.bottom);
    expect(geo.symbol.bottom).toBeLessThan(geo.kicker.top);
    expect(geo.symbol.left).toBeGreaterThanOrEqual(0);
    expect(geo.symbol.right).toBeLessThanOrEqual(width);
    expect(Math.abs(geo.symbol.left + geo.symbol.width / 2 - width / 2)).toBeLessThan(3);
    expect(geo.scrollWidth).toBeLessThanOrEqual(width);
    expect(geo.kicker.top, JSON.stringify(geo)).toBeGreaterThanOrEqual(geo.header.bottom);
    expect(geo.kicker.bottom).toBeLessThan(geo.title.top);
    expect(geo.title.bottom).toBeLessThanOrEqual(geo.cta.top);
    expect(geo.cta.bottom).toBeLessThanOrEqual(geo.rail.top);
    expect(geo.rail.bottom).toBeLessThanOrEqual(geo.vh + 1);
    expect(geo.hero.bottom).toBeLessThanOrEqual(geo.vh + 1);
  });
}

test('studio hero: touch CTA reaches the closing contact section', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop', 'Single touch check');
  const context = await browser.newContext({ viewport: { width: 320, height: 900 }, hasTouch: true, isMobile: true, baseURL, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  await page.locator('#hero a.btn').first().tap();
  await expect(page).toHaveURL(/#contacto$/);
  await expect(page.locator('#contacto')).toBeVisible();
  await context.close();
});

test('studio hero: reduced motion keeps the complete content', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Single reduced-motion check');
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#hero svg.hero-symbol')).toBeVisible();
  await expect(page.locator('#hero .wordmark-mark')).toBeVisible();
  await expect(page.locator('#hero h1')).toBeVisible();
  await expect(page.locator('#hero a.btn').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.classList.contains('anim'))).toBe(false);
  for (const reveal of await page.locator('#hero [data-reveal]').all()) {
    await expect(reveal).toHaveCSS('opacity', '1');
  }
  const reducedArc = await page.locator('#hero .arc').evaluate((node) => getComputedStyle(node).transform);
  const field = page.locator('body > .stardust');
  await expect(field).toBeVisible();
  const fixed = await points(field);
  const still = await pose(page);
  await page.mouse.move(100, 320);
  await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'instant' }));
  const after = await pose(page);
  expect(after.angle).toBe(still.angle);
  expect(await points(field)).toEqual(fixed);
  expect(await page.locator('#hero .arc').evaluate((node) => getComputedStyle(node).transform)).toBe(reducedArc);
});

for (const width of [1920, 2560]) {
  test(`studio hero: wide desktop composition keeps the wordmark contained at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Wide desktop geometry only');
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    await page.setViewportSize({ width, height: 1440 });
    await page.goto('/');
    const title = page.locator('#hero h1');
    await expect(title).toBeVisible();
    await expect(title).toHaveAccessibleName('Orbital Dev');
    const geometry = await title.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const header = document.querySelector('[data-wm-header]').getBoundingClientRect();
      return {
        left: box.left, right: box.right, width: box.width,
        scrollWidth: node.scrollWidth, clientWidth: node.clientWidth,
        centerDelta: Math.abs(box.left + box.width / 2 - innerWidth / 2),
        headerBottom: header.bottom,
      };
    });
    expect(geometry.left).toBeGreaterThanOrEqual(0);
    expect(geometry.right).toBeLessThanOrEqual(width);
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth + 1);
    expect(geometry.centerDelta).toBeLessThan(3);
    await expect(page.locator('#hero .kicker')).toHaveText('Estudio de desarrollo de software');
    await expect(page.locator('#hero a.btn').first()).toHaveText('Solicitar cotización');
    await expect(page.locator('#hero a.btn').first()).toHaveAttribute('href', '#contacto');
    expect(await page.locator('#hero .hero-sub').evaluate((node) => node.getBoundingClientRect().width)).toBeLessThanOrEqual(576);
  });
}

const heroMark = (page) => page.getByRole('button', { name: 'Activar el destello orbital' });
const firstLight = { x: '60.3', y: '17.5', radius: '1.9' };
const light = (mark) => mark.locator('.trace-light').evaluate((node) => ({
  x: node.getAttribute('cx'), y: node.getAttribute('cy'), radius: node.getAttribute('r'),
}));

test('orbital wordmark glint traces on activation and returns to its resting point', async ({ page, isMobile }) => {
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  await page.goto('/');
  const mark = heroMark(page);
  await expect(page.getByRole('heading', { name: 'Orbital Dev', exact: true })).toBeVisible();
  await expect(mark).toBeEnabled();
  await expect.poll(() => light(mark)).toEqual(firstLight);
  if (isMobile) await mark.tap();
  else await mark.hover();
  await expect.poll(() => light(mark), { intervals: [50] }).not.toEqual(firstLight);
  await expect.poll(() => light(mark)).toEqual(firstLight);
  if (!isMobile) {
    // Keyboard focus and activation each work without pointer movement.
    const previous = page.getByRole('link', { name: 'Legal', exact: true }).first();
    await previous.focus();
    await page.keyboard.press('Tab');
    await expect(mark).toBeFocused();
    await expect.poll(() => light(mark), { intervals: [50] }).not.toEqual(firstLight);
    await expect.poll(() => light(mark)).toEqual(firstLight);
    await mark.press('Enter');
    await expect.poll(() => light(mark), { intervals: [50] }).not.toEqual(firstLight);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => light(mark)).toEqual(firstLight);
  await mark.press('Space');
  await nextPaint(page);
  expect(await light(mark)).toEqual(firstLight);
  await expect(page.getByRole('button', { name: /escena/ })).toBeHidden();
});

const nextPaint = (page) => page.evaluate(() => new Promise((resolve) =>
  requestAnimationFrame(() => requestAnimationFrame(resolve))));

const scenePose = (page) => page.evaluate(() => {
  const css = (selector) => getComputedStyle(document.querySelector(selector));
  return {
    arc: css('#hero .arc').transform,
    rim: css('#hero .arc-glint').strokeDashoffset,
    satellite: css('#hero .sat-orbit').transform,
    far: css('body > .stardust svg').transform,
    near: css('body > .stardust svg + svg').transform,
    grid: css('.canvas-grid').transform,
    wash: css('.canvas-wash').transform,
    glow: css('.canvas-glow').transform,
  };
});

test('pausing the scene freezes tilt, orbit, rim, dust and canvas without disabling content', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Scene control runs once on desktop');
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  await page.goto('/');
  const pause = page.getByRole('button', { name: 'Pausar escena' });
  const resume = page.getByRole('button', { name: 'Reanudar escena' });
  await expect(pause).toBeVisible();
  await pause.focus();
  await page.keyboard.press('Space');
  await expect(resume).toBeFocused();
  const stopped = await scenePose(page);
  await page.evaluate(() => window.scrollTo({ top: 180, behavior: 'instant' }));
  await page.mouse.move(200, 220);
  await nextPaint(page);
  expect(await scenePose(page)).toEqual(stopped);
  await expect(page.getByRole('link', { name: 'Solicitar cotización' }).first()).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(pause).toBeFocused();
  for (const key of Object.keys(stopped)) {
    await expect.poll(async () => (await scenePose(page))[key], { message: key }).not.toBe(stopped[key]);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(pause).toBeHidden();
  const reduced = await scenePose(page);
  expect(reduced).toMatchObject({ far: 'none', near: 'none', grid: 'none', wash: 'none', glow: 'none' });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await nextPaint(page);
  expect(await scenePose(page)).toEqual(reduced);
});
