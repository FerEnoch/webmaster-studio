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
  const top = await timeline.evaluate((node) => node.getBoundingClientRect().top + scrollY);
  await scrollTo(page, top + 28);
  await expect(timeline).toHaveCSS('position', 'fixed');
  const pinned = await timeline.evaluate((node) => {
    const stage = node.getBoundingClientRect();
    const rail = node.querySelector('.balance').getBoundingClientRect();
    const dot = node.querySelector('.counterweight').getBoundingClientRect();
    const marks = [...node.querySelectorAll('.milestone-mark')].map((el) => {
      const { left, width } = el.getBoundingClientRect();
      return (left + width / 2 - rail.left - dot.width / 2) / (rail.width - dot.width);
    });
    return {
      top: stage.top, bottom: stage.bottom, marks, left: rail.left + dot.width / 2, width: rail.width - dot.width,
      rows: getComputedStyle(node).gridTemplateRows,
    };
  });
  const viewport = page.viewportSize();
  expect(pinned.top).toBeGreaterThanOrEqual((await page.locator('.top').boundingBox()).height - 1);
  expect(pinned.bottom, `${screenshotName} pinned panel at ${pinned.top}px (grid rows: ${pinned.rows})`).toBeLessThanOrEqual(viewport.height + 1);
  const start = Math.round(top - pinned.top);
  const movement = travel.initialDistance / 0.7;
  const dotX = () => section.locator('.counterweight').evaluate((node) => {
    const { left, width } = node.getBoundingClientRect();
    return left + width / 2;
  });
  const closeTo = async (progress) => {
    await expect.poll(async () => Math.abs((await dotX()) - (pinned.left + pinned.width * progress))).toBeLessThan(2);
  };
  const stillPinned = async () => {
    await expect.poll(async () => Math.abs((await timeline.boundingBox()).y - pinned.top)).toBeLessThan(2);
    await expect(timeline).toHaveCSS('position', 'fixed');
  };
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
    const card = await cards.nth(i).boundingBox();
    const line = await section.locator('.balance-line').boundingBox();
    if (i % 2 === 0) expect(card.y + card.height).toBeLessThan(line.y);
    else expect(card.y).toBeGreaterThan(line.y);
    if (i === 2) await page.screenshot({ path: `${evidence}/${screenshotName}-alcance-mid.png` });
  }
  await expect(section.locator('.milestone-step')).toHaveCount(0);
  await scrollTo(page, Math.ceil(start + movement + 120));
  await stillPinned();
  await closeTo(1);
  await expect.poll(visibleCount).toBe(6);
  await expect(ticks.last()).toHaveCSS('opacity', '0.8');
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
  await expect(timeline).not.toHaveCSS('position', 'fixed');
  await expect.poll(visibleCount).toBe(6);
  await scrollTo(page, Math.round(start + movement * 0.5));
  await stillPinned();
  await closeTo(0.5);
  await expect.poll(visibleCount).toBe(3);
  await scrollTo(page, start - 10);
  await expect.poll(visibleCount).toBe(0);
  await expect(ticks.last()).toHaveCSS('opacity', '0.25');
}

test('Alcance pins, crosses six alternating cards at 70% speed, holds and reverses', async ({ page }, info) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  await checkTimeline(page, info.project.name);
});

test('Alcance remains fully in view on a short narrow viewport', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'mobile', 'Short mobile variant');
  await page.setViewportSize({ width: 320, height: 420 });
  await checkTimeline(page, 'mobile-short');
});
