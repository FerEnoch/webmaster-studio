import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const scope = inventory();

for (const width of [320, 390, 1440, 1920, 2560]) {
  test(`studio hero: satellite composition at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Viewport is set explicitly');
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    await page.setViewportSize({ width, height: width < 600 ? 900 : 1440 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const hero = page.locator('[data-wm-hero]');
    const mark = hero.locator('[data-hero-orbit]');
    const title = hero.locator('h1');
    const cta = hero.locator('a.wm-btn');
    await expect(mark).toBeVisible();
    await expect(cta).toHaveText('Solicitar cotización');
    await expect(cta).toHaveAttribute('href', '#demo');
    const boxes = await Promise.all([mark, title, cta].map((item) => item.boundingBox()));
    const [orbit, heading, action] = boxes;
    expect(orbit.y + orbit.height).toBeLessThan(heading.y);
    for (const box of boxes) {
      expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(3);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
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
    // Fonts and the line-reveal transform both shift geometry: settle both first.
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
    });
    const geo = await page.evaluate(() => {
      const hero = document.querySelector('[data-wm-hero]');
      const rect = (node) => node.getBoundingClientRect().toJSON();
      return { hero: rect(hero), title: rect(hero.querySelector('h1')), cta: rect(hero.querySelector('a.wm-btn')), vh: innerHeight };
    });
    if (size.width >= 1024) {
      // Desktop: the whole centered stack lives inside the first viewport.
      expect(geo.cta.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh);
      expect(geo.hero.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh + 8);
      expect(geo.title.top, JSON.stringify(geo)).toBeGreaterThanOrEqual(0);
    } else {
      // Mobile: the title region is visible on load; the CTA is at most a
      // minimal scroll away (full fit preferred, small tolerance allowed).
      expect(geo.title.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh);
      expect(geo.cta.bottom, JSON.stringify(geo)).toBeLessThanOrEqual(geo.vh + 160);
    }
  });
}

test('studio hero: touch CTA reaches the existing contact section', async ({ browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'Single touch check');
  const context = await browser.newContext({ viewport: { width: 320, height: 900 }, hasTouch: true, isMobile: true, baseURL: 'http://127.0.0.1:4173', reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  await page.locator('[data-wm-hero] a.wm-btn').tap();
  await expect(page).toHaveURL(/#demo$/);
  await expect(page.locator('#demo')).toBeVisible();
  await context.close();
});

test('studio hero: reduced motion keeps the complete content', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Single reduced-motion check');
  test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-hero-orbit]')).toBeVisible();
  await expect(page.locator('[data-wm-hero] h1')).toBeVisible();
  await expect(page.locator('[data-wm-hero] a.wm-btn')).toBeVisible();
  await expect(page.locator('[data-wm-hero] h1 .wm-lines > span > span').first()).toHaveCSS('animation-name', 'none');
});

for (const width of [1920, 2560]) {
  test(`studio hero: Desarrollo fits its real reveal mask at ${width}px`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Wide desktop geometry only');
    test.skip(!scope.selected.some((app) => app.name === 'wm-portfolio'), 'Portfolio unchanged');
    await page.setViewportSize({ width, height: 1440 });
    await page.goto('/');
    const word = page.locator('[data-wm-hero] h1 .wm-lines > span > span').filter({ hasText: /^Desarrollo$/ });
    await expect(word).toBeVisible();
    await word.evaluate(async (node) => {
      await document.fonts.ready;
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
    });
    const geometry = await word.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const text = range.getBoundingClientRect();
      const mask = node.parentElement.getBoundingClientRect();
      return { word: node.textContent.trim(), text: { left: text.left, right: text.right, width: text.width },
        mask: { left: mask.left, right: mask.right, width: mask.width },
        overflow: getComputedStyle(node.parentElement).overflowX,
        animation: getComputedStyle(node).animationName };
    });
    expect(geometry.word).toBe('Desarrollo');
    expect(geometry.overflow, 'keep the actual reveal mask').toBe('hidden');
    expect(geometry.animation, 'keep the line reveal').toBe('wm-line-in');
    expect(geometry.text.width).toBeGreaterThan(0);
    expect(geometry.text.left, JSON.stringify(geometry)).toBeGreaterThanOrEqual(geometry.mask.left - 1);
    expect(geometry.text.right, JSON.stringify(geometry)).toBeLessThanOrEqual(geometry.mask.right + 1);
    await expect(page.locator('[data-wm-hero] a.wm-btn')).toHaveText('Solicitar cotización');
    await expect(page.locator('[data-wm-hero] a.wm-btn')).toHaveAttribute('href', '#demo');
    expect(await page.locator('[data-wm-hero] h1 + p').evaluate((node) => node.getBoundingClientRect().width)).toBeLessThanOrEqual(576);
  });
}
