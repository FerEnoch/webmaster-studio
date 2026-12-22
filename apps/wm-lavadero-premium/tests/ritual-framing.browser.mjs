import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const origin = new URL(process.env.RITUAL_TEST_URL ?? 'http://localhost:3031/');
const evidence = process.env.RITUAL_EVIDENCE;
const visualAssets = new Set(['images.unsplash.com', 'fonts.googleapis.com', 'fonts.gstatic.com']);
let browser;

before(async () => {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
});
after(async () => browser?.close());

async function visit(viewport, run) {
  const context = await browser.newContext({ viewport, ignoreHTTPSErrors: true, hasTouch: viewport.width < 600 });
  // Do not let live dev-server reloads interrupt a scroll sample.
  await context.routeWebSocket('**/*', () => {});
  await context.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    return request.method() === 'GET' && (url.origin === origin.origin || visualAssets.has(url.hostname))
      ? route.continue() : route.abort();
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    assert.ok((await page.goto(origin.href))?.ok());
    const car = page.locator('.gg-cinema canvas');
    await expect(page.getByRole('button', { name: 'Pausar giro' })).toBeEnabled();
    await page.getByRole('button', { name: 'Pausar giro' }).click();
    await expect(car).toHaveCount(1);
    await run(page, car);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function seek(page, selector, top) {
  await page.locator(selector).evaluate(async (element, y) => {
    window.scrollBy({ top: element.getBoundingClientRect().top - y, behavior: 'instant' });
    for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame);
  }, top);
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(500); // Let the scroll-following shot settle before visual comparison.
}

async function capture(page, name) {
  if (!evidence) return;
  await settle(page);
  await page.screenshot({ path: `${evidence}/${name}.jpg`, quality: 91 });
}

// Sample the composited viewport: a visible canvas alone says nothing about
// the camera pose, the CSS mask or how much bodywork is above the fold.
async function paintedGT(page, name) {
  // In headless Chromium the first composite can still present the previously
  // paused WebGL frame. Let the scroll-following shot settle after that composite.
  await page.screenshot();
  await settle(page);
  const shot = await page.screenshot({ path: evidence ? `${evidence}/${name}.png` : undefined });
  const dock = page.locator('.gg-cinema-dock');
  await dock.evaluate((element) => { element.style.visibility = 'hidden'; });
  let backdrop;
  try { backdrop = await page.screenshot(); }
  finally { await dock.evaluate((element) => { element.style.removeProperty('visibility'); }); }
  return page.evaluate(async ([shown, hidden]) => {
    const ctx = new OffscreenCanvas(innerWidth, innerHeight).getContext('2d');
    const decode = async (encoded) => {
      const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes]));
      ctx.drawImage(image, 0, 0);
      image.close();
      return ctx.getImageData(0, 0, innerWidth, innerHeight).data;
    };
    const [data, background] = [await decode(shown), await decode(hidden)];
    const width = innerWidth;
    let area = 0, first = innerHeight, edge = 0, changed = 0;
    for (let y = 90; y < innerHeight - 25; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (Math.max(Math.abs(data[i] - background[i]), Math.abs(data[i + 1] - background[i + 1]),
        Math.abs(data[i + 2] - background[i + 2])) >= 40) changed++;
    }
    if (width >= 1280) for (let y = 90; y < innerHeight - 25; y++) {
      let row = 0;
      // Inside the right column, away from the copy and comparison labels.
      for (let x = 640; x < 1280; x++) if (data[(y * width + x) * 4 + 1] > 60) row++;
      if (row > 40) first = Math.min(first, y);
      area += row;
      // The gutter between the longest line of copy and the hood.
      for (let x = 380; x < 410; x++) if (data[(y * width + x) * 4 + 1] > 60) edge++;
    }
    return { area, first, edge, coverage: changed / (width * innerHeight) };
  }, [shot, backdrop].map((image) => image.toString('base64')));
}

test('S3: the front clears the sidebar at the glass close-up', async () => {
  await visit({ width: 1440, height: 900 }, async (page) => {
    await seek(page, '#tour', 80);
    await settle(page);
    await page.evaluate(() => scrollTo({ top: 1352, behavior: 'instant' }));
    const { area, edge } = await paintedGT(page, 'desktop-hood-down');
    assert.ok(area > 60000, `missing close-up: ${area} bright pixels`);
    assert.ok(edge < 100, `hood cut at the copy gutter: ${edge} bright pixels`);
    await page.evaluate(() => scrollTo({ top: 1452, behavior: 'instant' }));
    await settle(page);
    await page.evaluate(() => scrollTo({ top: 1352, behavior: 'instant' }));
    const reverse = await paintedGT(page, 'desktop-hood-up');
    assert.ok(reverse.area > 60000, `missing close-up on return: ${reverse.area} bright pixels`);
    assert.ok(reverse.edge < 100, `hood cut at the copy gutter on return: ${reverse.edge} bright pixels`);
  });
});

test('S3: painted bodywork stays substantial and crosses the comparison threshold in both directions', async (t) => {
  await visit({ width: 1440, height: 900 }, async (page) => {
    const sample = async (top, direction) => {
      await seek(page, '.gg-inspector-frame', top);
      const { area, first, coverage } = await paintedGT(page, `desktop-${direction}-${top}`);
      const frameTop = (await page.locator('.gg-inspector-frame').boundingBox()).y;
      return { top, frameTop, area, first, coverage };
    };
    await seek(page, '#resultado', 820);
    await settle(page);
    const down = [], up = [];
    const tops = [1044, 970, 900, 850, 810, 770, 750, 730, 680, 644, 640.27, 638.27, 636];
    for (const top of tops) down.push(await sample(top, 'down'));
    for (const top of tops.toReversed()) up.push(await sample(top, 'up'));
    t.diagnostic(JSON.stringify({ down, up }));
    for (const shots of [down, up]) {
      for (const [a, b, limit] of [[644, 636, 24], [640.27, 638.27, 12]]) {
        const before = shots.find(({ top }) => top === a);
        const after = shots.find(({ top }) => top === b);
        assert.ok(before.frameTop >= 640 && after.frameTop < 640, 'samples straddle the comparison dock');
        assert.ok(Math.abs(before.first - after.first) < limit, `the GT jumps vertically between ${a} and ${b}`);
        assert.ok(Math.abs(before.area / after.area - 1) < 0.25, `the hood pops into view between ${a} and ${b}`);
        assert.ok(Math.abs(before.coverage / after.coverage - 1) < 0.25, `the painted area jumps between ${a} and ${b}`);
      }
    }
    for (const shot of [...down, ...up]) {
      assert.ok(shot.area > 40000 && shot.coverage > 0.03, `only a sliver of the GT at ${shot.top}`);
    }
  });
});

test('S3: the desktop ritual copy does not cover the GT with a background panel', async () => {
  await visit({ width: 1440, height: 900 }, async (page) => {
    const tour = page.locator('#tour');
    await seek(page, '#tour', 80);
    await expect(tour.getByRole('heading', { name: 'Etapas del detailing' })).toBeInViewport();
    await capture(page, 'desktop-entry');
    await expect(tour).toHaveCSS('background-image', 'none');
    await expect(tour).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });
});

test('S3: the desktop GT remains on screen through the last beat and docks to the comparison', async () => {
  const height = 900;
  await visit({ width: 1440, height }, async (page, car) => {
    const sameCanvas = await car.evaluateHandle((element) => () => element === document.querySelector('.gg-cinema canvas'));
    const dock = page.locator('.gg-cinema-dock');
    const comparison = page.locator('.gg-inspector-frame');
    const measurements = [];
    for (const offset of [144, 90, 45, 2, -2, -90, -225]) {
      await seek(page, '.gg-inspector-frame', height + offset);
      const { y, height: size } = await car.boundingBox();
      const opacity = await dock.evaluate((element) => Number(getComputedStyle(element).opacity));
      measurements.push({ offset, y, opacity, visible: Math.min(height, y + size) - Math.max(0, y) });
      await capture(page, `desktop-handoff-${offset}`);
    }
    await seek(page, '.gg-inspector-frame', 270);
    await capture(page, 'desktop-comparison');
    await expect(page.getByText('Antes', { exact: true })).toBeInViewport();
    await expect(page.getByText('Después', { exact: true })).toBeInViewport();
    assert.ok(await sameCanvas.evaluate((check) => check()));
    const canvasBox = await car.boundingBox();
    const frameBox = await comparison.boundingBox();
    for (const axis of ['x', 'y', 'width', 'height']) assert.ok(Math.abs(canvasBox[axis] - frameBox[axis]) < 1, axis);
    const split = page.getByRole('slider', { name: 'Comparación de acabados' });
    await split.press('End');
    await expect(split).toHaveAttribute('aria-valuetext', 'Antes: 100 %. Después: 0 %.');
    const light = page.getByRole('slider', { name: 'Posición de la luz' });
    await light.press('Home');
    await expect(light).toHaveValue('0');
    const jumps = measurements.slice(1).map(({ offset, y }, index) => ({
      scroll: measurements[index].offset - offset, dock: Math.abs(y - measurements[index].y),
    }));
    assert.deepEqual({
      obscured: measurements.filter(({ opacity, visible }) => opacity < 0.85 || visible < 180),
      jumps: jumps.filter(({ scroll, dock }) => dock > 2 * scroll + 16),
    }, { obscured: [], jumps: [] });
  });
});

test('S3/PRESERVE: mobile inspection keeps the GT visible, aligned and both sliders operable', async () => {
  await visit({ width: 390, height: 844 }, async (page, car) => {
    await seek(page, '#tour', 78);
    await capture(page, 'mobile-entry');
    await seek(page, '#resultado', 250);
    await capture(page, 'mobile-result');
    const mobileCoverage = [];
    for (const top of [960, 880, 844, 800, 720, 620, 370]) {
      await seek(page, '.gg-inspector-frame', top);
      const { coverage } = await paintedGT(page, `mobile-${top}`);
      mobileCoverage.push({ top, coverage });
    }
    assert.ok(mobileCoverage.every(({ coverage }) => coverage > 0.025), JSON.stringify(mobileCoverage));
    await seek(page, '.gg-inspector-frame', 370);
    await capture(page, 'mobile-comparison');
    const comparison = page.locator('.gg-inspector-frame');
    assert.deepEqual(await car.boundingBox(), await comparison.boundingBox());
    const split = page.getByRole('slider', { name: 'Comparación de acabados' });
    await split.press('End');
    await expect(split).toHaveAttribute('aria-valuetext', 'Antes: 100 %. Después: 0 %.');
    const light = page.getByRole('slider', { name: 'Posición de la luz' });
    await light.press('Home');
    await expect(light).toHaveValue('0');
    assert.deepEqual(await car.boundingBox(), await comparison.boundingBox());
  });
});
