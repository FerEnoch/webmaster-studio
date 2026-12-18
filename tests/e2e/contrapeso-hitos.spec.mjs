import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const portfolioSelected = inventory().selected.some((app) => app.name === 'wm-portfolio');
const evidence = '/tmp/contrapeso-hitos';
const scrollTo = (page, top) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);

async function sampleVideo(page, video, screenshotPath) {
  const clip = await video.evaluate((node) => {
    const r = node.getBoundingClientRect();
    return { x: Math.floor(r.right - r.width * 0.16), y: Math.floor(r.top + r.height * 0.17), width: 32, height: 20 };
  });
  const png = await page.screenshot({ clip, path: screenshotPath });
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, image.width, image.height);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    return sum / (data.length / 4);
  }, png.toString('base64'));
}

test('Enfoque renders the same video brightness while scrolling and after stopping', async ({ page }, info) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#enfoque');
  const video = section.locator('video');
  const top = await section.evaluate((node) => node.getBoundingClientRect().top + scrollY);
  await scrollTo(page, top - 80);
  await expect.poll(() => video.evaluate((node) => !node.paused && node.currentTime > 0)).toBe(true);
  const frame = await video.evaluate((node) => {
    // Freeze the current decoded frame; do not depend on seek support in the preview server.
    node.pause();
    node.play = async () => {};
    return node.currentTime;
  });
  await expect(section.getByRole('heading')).toHaveCSS('opacity', '1');
  const run = (state) => `${evidence}/${info.project.name}-enfoque-stable-${state}.png`;
  const idleBefore = await sampleVideo(page, video, run('before'));
  const moving = [];
  for (let offset = 1; offset <= 4; offset++) {
    await scrollTo(page, top - 80 + 8 * offset);
    moving.push(await sampleVideo(page, video, run(`scroll-${offset}`)));
  }
  expect(await video.evaluate((node) => node.currentTime)).toBe(frame);
  // Cover the original report's idle recovery window, including scrub or delayed compositing.
  await page.waitForTimeout(650);
  const idleAfter = await sampleVideo(page, video, run('after'));
  console.log(`${info.project.name} Enfoque luma: ${JSON.stringify({ idleBefore, moving, idleAfter })}`);
  expect(idleBefore).toBeGreaterThan(5);
  expect(Math.max(...moving.map((value) => Math.abs(value - idleAfter)), Math.abs(idleBefore - idleAfter))).toBeLessThan(2);
  await page.screenshot({ path: run('viewport') });
});

async function checkTimeline(page, screenshotName) {
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('.sec--alcance');
  const timeline = section.locator('.alcance-timeline');
  const cards = section.locator('.milestone');
  // Cards stay in reading order for assistive tech while their visual state scrubs.
  const visibleCount = () => cards.evaluateAll((nodes) => nodes.filter((node) => getComputedStyle(node).opacity === '1').length);
  const travel = await section.locator('.balance').evaluate((node) => ({
    initialDistance: node.offsetHeight + innerHeight * 0.5,
    horizontalTravel: node.querySelector('.cw-track').getBoundingClientRect().width,
  }));
  console.log(`${screenshotName} Alcance travel reference: ${JSON.stringify(travel)}`);
  await expect(timeline).toHaveCount(1);
  const geometry = () => section.evaluate((node) => {
    const box = (selector) => node.querySelector(selector).getBoundingClientRect().toJSON();
    const rail = box('.balance');
    const dot = box('.counterweight');
    const left = rail.left + dot.width / 2;
    const width = rail.width - dot.width;
    const marks = [...node.querySelectorAll('.milestone-mark')].map((el) => {
      const mark = el.getBoundingClientRect();
      return (mark.left + mark.width / 2 - left) / width;
    });
    return { y: scrollY, section: node.getBoundingClientRect().toJSON(), rail,
      header: document.querySelector('.top').getBoundingClientRect().bottom,
      heading: box('h2'), intro: box('.body'), cta: box('.actions'), stage: box('.alcance-timeline'),
      top: rail.top, left, width, marks, progress: (dot.left + dot.width / 2 - left) / width };
  });
  const viewport = page.viewportSize();
  const initial = await geometry();
  const entry = Math.round(initial.section.top + initial.y - initial.header);
  let pinned;
  // Discover progress via the rendered dot, without assuming which DOM node pins.
  for (let y = entry - 4; y <= entry + initial.section.height; y += 16) {
    await scrollTo(page, y);
    await page.evaluate(() => new Promise(requestAnimationFrame));
    const view = await geometry();
    if (view.progress > .018) {
      pinned = view;
      break;
    }
  }
  expect(pinned, 'dot starts moving in Alcance').toBeTruthy();
  const movement = travel.initialDistance / 0.7;
  const start = Math.round(pinned.y - pinned.progress * movement);
  expect(pinned.stage.top).toBeGreaterThanOrEqual(pinned.header - 1);
  expect(pinned.stage.bottom, `${screenshotName}: timeline fits below the header`).toBeLessThanOrEqual(viewport.height + 1);
  const dotX = () => section.locator('.counterweight').evaluate((node) => {
    const { left, width } = node.getBoundingClientRect();
    return left + width / 2;
  });
  const closeTo = async (progress) => {
    await expect.poll(async () => Math.abs((await dotX()) - (pinned.left + pinned.width * progress))).toBeLessThan(2);
  };
  const stillPinned = async () => {
    await expect.poll(async () => Math.abs((await geometry()).rail.top - pinned.rail.top)).toBeLessThan(2);
    const view = await geometry();
    console.log(`${screenshotName} Alcance at native scroll ${view.y}: ${JSON.stringify(Object.fromEntries(['heading', 'intro', 'cta', 'rail'].map((key) => [key, view[key].top - pinned[key].top])))}`);
    for (const key of ['heading', 'intro', 'cta']) {
      expect.soft(Math.abs(view[key].top - pinned[key].top), `${screenshotName}: pinned ${key} at scroll ${view.y}; was ${pinned[key].top}, got ${view[key].top}`).toBeLessThan(2);
    }
    expect.soft(view.heading.top, 'heading clears sticky header').toBeGreaterThanOrEqual(view.header - 1);
    expect.soft(view.intro.bottom, 'introduction clears alternating cards').toBeLessThanOrEqual(view.stage.top);
    expect(view.stage.bottom, 'whole timeline fits beneath header').toBeLessThanOrEqual(viewport.height + 1);
  };
  await scrollTo(page, start - 4);
  const approach = await geometry();
  await scrollTo(page, start + 4);
  await page.evaluate(() => new Promise(requestAnimationFrame));
  const entered = await geometry();
  for (const key of ['heading', 'intro', 'rail']) {
    expect.soft(Math.abs(entered[key].top - approach[key].top), `${key} has no jump entering pin`).toBeLessThanOrEqual(9);
  }
  const labels = section.locator('.balance-legend span');
  await expect(labels).toHaveText(['Definición', 'Desarrollo', 'Entrega']);
  for (const label of await labels.all()) {
    const style = await label.evaluate((el) => {
      const css = getComputedStyle(el);
      return { visible: el.getBoundingClientRect().height > 0, weight: Number(css.fontWeight), size: parseFloat(css.fontSize) };
    });
    expect.soft(style.visible && style.weight >= 650 && style.size >= 10, 'prominent stage caption').toBe(true);
  }
  await scrollTo(page, start);
  const ticks = section.locator('.tick');
  await closeTo(0);
  await expect.poll(visibleCount).toBe(0);
  await expect(ticks.first()).toHaveCSS('opacity', '0.25');
  for (const [i, markProgress] of pinned.marks.entries()) {
    const markY = Math.round(start + movement * markProgress);
    const markX = pinned.left + markProgress * pinned.width;
    await scrollTo(page, markY - 3);
    await expect.poll(visibleCount).toBe(i);
    await expect.poll(dotX).toBeLessThan(markX);
    await scrollTo(page, markY + 3);
    await expect.poll(visibleCount).toBe(i + 1);
    await expect.poll(dotX).toBeGreaterThan(markX);
    await closeTo((markY + 3 - start) / movement);
    await expect(cards.nth(i)).toHaveCSS('animation-name', 'milestone-land');
    const style = await cards.nth(i).evaluate((el) => {
      const css = getComputedStyle(el);
      return { tilt: parseFloat(css.rotate) || 0, width: parseFloat(css.width) };
    });
    expect.soft(Math.abs(style.tilt), `card ${i + 1} has a visible resting tilt`).toBeGreaterThanOrEqual(2);
    const maxWidth = viewport.width > 760 ? 134 : pinned.rail.width / 3 * .93;
    expect.soft(style.width, `card ${i + 1} is compact`).toBeLessThanOrEqual(maxWidth);
    const card = await cards.nth(i).boundingBox();
    const line = await section.locator('.balance-line').boundingBox();
    if (i % 2 === 0) expect(card.y + card.height).toBeLessThan(line.y);
    else expect(card.y).toBeGreaterThan(line.y);
    if (i === 2) {
      await stillPinned();
      await page.screenshot({ path: `${evidence}/${screenshotName}-alcance-mid.png` });
    }
  }
  await expect(section.locator('.milestone-step')).toHaveCount(0);
  await scrollTo(page, Math.ceil(start + movement + 120));
  await stillPinned();
  await closeTo(1);
  await expect.poll(visibleCount).toBe(6);
  await expect(ticks.last()).toHaveCSS('opacity', '0.8');
  const finish = await section.locator('.balance').evaluate((node) => ({
    trace: node.querySelector('.balance-trace') ? getComputedStyle(node.querySelector('.balance-trace')).transform : 'none',
    halo: getComputedStyle(node, '::after').opacity,
  }));
  expect.soft(finish.trace).not.toBe('none');
  expect.soft(Number(finish.halo)).toBeGreaterThan(0);
  const overlap = await timeline.evaluate((node) => {
    const items = [...node.querySelectorAll('.milestone, .balance-legend span')].map((el) => el.getBoundingClientRect());
    return items.some((a, i) => items.slice(i + 1).some((b) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1));
  });
  expect.soft(overlap, 'cards and legible labels do not overlap').toBe(false);
  for (const note of await section.locator('.milestone-note').all()) {
    const textInsideCardAndViewport = await note.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const text = range.getBoundingClientRect();
      const card = node.closest('.milestone').getBoundingClientRect();
      const headerBottom = document.querySelector('.top').getBoundingClientRect().bottom;
      return text.width > 0 && text.height > 0 && text.left >= card.left && text.right <= card.right
        && text.top >= Math.max(card.top, headerBottom) && text.bottom <= Math.min(card.bottom, innerHeight);
    });
    expect(textInsideCardAndViewport, `${screenshotName}: ${await note.textContent()}`).toBe(true);
  }
  await page.screenshot({ path: `${evidence}/${screenshotName}-alcance-complete.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  await scrollTo(page, Math.ceil(start + movement + viewport.height));
  await expect.poll(async () => Math.abs((await geometry()).rail.top - pinned.rail.top), { message: 'pin releases into native scroll' }).toBeGreaterThan(20);
  await expect.poll(visibleCount).toBe(6);
  await scrollTo(page, Math.round(start + movement * 0.5));
  await stillPinned();
  await closeTo(0.5);
  await expect.poll(visibleCount).toBe(3);
  const beforeWheel = (await geometry()).y;
  await page.mouse.move(viewport.width / 2, Math.floor(viewport.height * .65));
  await page.mouse.wheel(0, 42);
  await expect.poll(async () => (await geometry()).y - beforeWheel).toBe(42);
  await stillPinned();
  await closeTo((beforeWheel + 42 - start) / movement);
  await scrollTo(page, start - 10);
  await expect.poll(visibleCount).toBe(0);
  await expect(ticks.last()).toHaveCSS('opacity', '0.25');
}

test('Alcance pins, crosses six alternating cards at 70% speed, holds and reverses', async ({ page }, info) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  if (info.project.name === 'desktop') await page.setViewportSize({ width: 1440, height: 900 });
  await checkTimeline(page, info.project.name);
});

test('Alcance remains fully in view on a short narrow viewport', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'mobile', 'Short mobile variant');
  await page.setViewportSize({ width: 320, height: 420 });
  await checkTimeline(page, 'mobile-short');
});

test('Alcance remains fully in view on a short wide viewport', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'desktop', 'Short desktop variant');
  await page.setViewportSize({ width: 1280, height: 520 });
  await checkTimeline(page, 'desktop-short');
});
