import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const scope = inventory();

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
      const dx = (dot.x + dot.width / 2 - projected.x - projected.width / 2) / projected.width;
      const dy = (dot.y + dot.height / 2 - projected.y - projected.height / 2) / projected.height;
      return { dx, dy, foreshortening: projected.width / projected.height, height: node.offsetHeight,
        title: rect('h1').toJSON(), mark: rect('.orbit').toJSON() };
    });
    const before = await geometry();
    expect(before.mark.bottom).toBeLessThan(before.title.top);
    if (short) expect(before.title.bottom, 'short hero shows the entire title on load').toBeLessThanOrEqual(page.viewportSize().height);
    await page.screenshot({ path: `/tmp/contrapeso-v2/${info.project.name}-${short ? 'short' : 'regular'}-hero-entry.png` });
    const journey = Math.round(before.height * .55);
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), journey);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(journey);
    // ScrollTrigger paints on its own tick. Capture the same settled
    // compositor pose used as visual evidence before comparing geometry.
    await page.screenshot({ path: `/tmp/contrapeso-v2/${info.project.name}-${short ? 'short' : 'regular'}-hero-scroll.png` });
    const moving = await geometry();
    const result = JSON.stringify({ before, moving });
    const depth = Math.abs(moving.foreshortening - before.foreshortening);
    const horizontal = Math.abs(moving.dx - before.dx);
    const vertical = Math.abs(moving.dy - before.dy);
    console.log(`${info.project.name} ${short ? 'short' : 'regular'} orbit at ${journey}px: depth ${depth.toFixed(3)}, horizontal ${horizontal.toFixed(3)}, vertical ${vertical.toFixed(3)}`);
    expect(depth, `projected ellipse changes depth: ${result}`).toBeGreaterThan(.12);
    expect(horizontal, `satellite travels around the rim, not just with tilt: ${result}`).toBeGreaterThan(.35);
    expect(vertical, `satellite crosses the near and far sides: ${result}`).toBeGreaterThan(.14);
    expect(moving.mark.bottom).toBeLessThan(moving.title.top);
    await expect(title).toHaveCSS('opacity', '1');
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
  await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'instant' }));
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
