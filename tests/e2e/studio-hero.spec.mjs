import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const scope = inventory();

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
    const geometry = () => hero.evaluate((node) => {
      const rect = (selector) => node.querySelector(selector).getBoundingClientRect();
      const projected = rect('.arc');
      const dot = rect('.sat');
      const edge = document.querySelector('#enfoque').getBoundingClientRect().top;
      const matrix = (selector) => new DOMMatrix(getComputedStyle(node.querySelector(selector)).transform);
      const arc = matrix('.arc');
      return { clearance: edge - Math.max(projected.bottom, dot.bottom),
        angle: Math.atan2(arc.b, arc.a) * 180 / Math.PI, depth: arc.m33,
        brandRotation: matrix('.orbit').b, height: node.offsetHeight,
        title: rect('h1').toJSON(), mark: rect('.orbit').toJSON() };
    });
    const before = await geometry();
    expect(before.mark.bottom).toBeLessThan(before.title.top);
    if (short) expect(before.title.bottom, 'short hero shows the entire title on load').toBeLessThanOrEqual(page.viewportSize().height);
    await page.screenshot({ path: info.outputPath('hero-entry.png') });
    const journey = Math.round(before.height * .55);
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), journey);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(journey);
    // ScrollTrigger paints on its own tick. Capture the same settled
    // compositor pose used as visual evidence before comparing geometry.
    await page.screenshot({ path: info.outputPath('hero-scroll.png') });
    const moving = await geometry();
    expect(moving.mark.bottom).toBeLessThan(moving.title.top);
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
    const mark = hero.locator('.orbit');
    const title = hero.locator('h1');
    const cta = hero.locator('a.btn').first();
    const secondary = hero.getByRole('link', { name: 'Soluciones a medida', exact: true });
    await expect(mark).toBeVisible();
    await expect(cta).toHaveText('Solicitar cotización');
    await expect(cta).toHaveAttribute('href', '#contacto');
    await expect(secondary).toHaveAttribute('href', '#demos');
    const actions = hero.locator('.actions');
    const boxes = await Promise.all([mark, title, actions].map((item) => item.boundingBox()));
    const [orbit, heading, action] = boxes;
    expect(orbit.y + orbit.height).toBeLessThan(heading.y);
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

for (const size of [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 320, height: 720 },
  { width: 390, height: 844 },
]) {
  test(`studio hero: composition fits the first viewport at ${size.width}x${size.height}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Viewport is set explicitly');
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    await page.setViewportSize(size);
    await page.goto('/');
    // Fonts and the hero intro reveal both shift geometry: settle both first.
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
    });
    const geo = await page.evaluate(() => {
      const hero = document.querySelector('#hero');
      const header = document.querySelector('[data-wm-header]');
      const rect = (node) => node.getBoundingClientRect().toJSON();
      return {
        hero: rect(hero),
        header: rect(header),
        title: rect(hero.querySelector('h1')),
        orbit: rect(hero.querySelector('.orbit')),
        cta: rect(hero.querySelector('a.btn')),
        vh: innerHeight,
      };
    });
    if (size.width >= 1024) {
      // Approved 02 board: the orbit and headline are visible on load. The
      // full stack fits at 1920x1080; at 1440x900 the closing CTA sits just
      // below the fold, as on the artboard.
      expect(geo.orbit.top, JSON.stringify(geo)).toBeGreaterThanOrEqual(geo.header.bottom);
      expect(geo.title.top, JSON.stringify(geo)).toBeGreaterThanOrEqual(geo.header.bottom);
      expect(geo.title.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh);
      if (size.height >= 1080) {
        expect(geo.cta.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh);
        expect(geo.hero.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh + 8);
      } else {
        expect(geo.cta.top, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh + 100);
      }
    } else {
      // Mobile: the title region is visible on load; the CTA is at most a
      // minimal scroll away (full fit preferred, small tolerance allowed).
      expect(geo.title.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh);
      expect(geo.cta.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh + 160);
    }
  });
}

test('studio hero: touch CTA reaches the closing contact section', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'Single touch check');
  const context = await browser.newContext({ viewport: { width: 320, height: 900 }, hasTouch: true, isMobile: true, baseURL: 'http://127.0.0.1:4173', reducedMotion: 'reduce' });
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
  await expect(page.locator('#hero .orbit')).toBeVisible();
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
  test(`studio hero: wide desktop composition keeps the three-line title contained at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Wide desktop geometry only');
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    await page.setViewportSize({ width, height: 1440 });
    await page.goto('/');
    const title = page.locator('#hero h1');
    await expect(title).toBeVisible();
    await expect(title).toHaveText('Estudio de Desarrollo de Software');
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
    await expect(page.locator('#hero h1')).toContainText('Desarrollo');
    await expect(page.locator('#hero a.btn').first()).toHaveText('Solicitar cotización');
    await expect(page.locator('#hero a.btn').first()).toHaveAttribute('href', '#contacto');
    expect(await page.locator('#hero .hero-sub').evaluate((node) => node.getBoundingClientRect().width)).toBeLessThanOrEqual(576);
  });
}
