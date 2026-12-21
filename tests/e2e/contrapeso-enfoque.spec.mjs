import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const portfolioSelected = inventory().selected.some((app) => app.name === 'wm-portfolio');
const videoFor = (page) => page.locator('#enfoque video');
const canvasFor = (page) => page.locator('#enfoque .video-band canvas');
const visibleFrames = (page) => page.evaluate(() => new Promise((resolve) => {
  let remaining = 4;
  const frame = () => --remaining ? requestAnimationFrame(frame) : resolve();
  requestAnimationFrame(frame);
}));

async function enterEnfoque(page) {
  await page.locator('#enfoque').evaluate((section) => section.scrollIntoView({ block: 'center', behavior: 'instant' }));
}

async function startEnfoque(page, url = '/') {
  expect((await page.goto(url)).status()).toBe(200);
  await enterEnfoque(page);
}

async function expectPlaying(page) {
  await expect.poll(() => videoFor(page).evaluate((video) => !video.paused && video.currentTime > 0)).toBe(true);
}

async function expectNative(page) {
  await expect(videoFor(page)).toHaveCSS('opacity', '1');
  await expect(canvasFor(page)).toBeHidden();
}

async function expectCanvas(page) {
  await expect(canvasFor(page)).toBeVisible();
  await expect(canvasFor(page)).toHaveCSS('opacity', '1');
  await expect(videoFor(page)).toHaveCSS('opacity', '0');
}

async function watchEnfoqueFrames(page) {
  await page.addInitScript(() => {
    const pending = new Set();
    const probe = { requests: 0, draws: [], pending: 0, peakPending: 0, failDraw: false };
    window.enfoqueProbe = probe;
    const isEnfoque = (video) => video.matches('#enfoque video');
    const request = HTMLVideoElement.prototype.requestVideoFrameCallback;
    const cancel = HTMLVideoElement.prototype.cancelVideoFrameCallback;
    let presented;
    HTMLVideoElement.prototype.requestVideoFrameCallback = function (callback) {
      if (!isEnfoque(this)) return request.call(this, callback);
      const id = request.call(this, (now, frame) => {
        pending.delete(id);
        probe.pending = pending.size;
        presented = frame.presentedFrames;
        try { callback(now, frame); } finally { presented = undefined; }
      });
      pending.add(id);
      probe.requests++;
      probe.pending = pending.size;
      probe.peakPending = Math.max(probe.peakPending, probe.pending);
      return id;
    };
    HTMLVideoElement.prototype.cancelVideoFrameCallback = function (id) {
      if (isEnfoque(this)) {
        pending.delete(id);
        probe.pending = pending.size;
      }
      return cancel.call(this, id);
    };
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
      if (source instanceof HTMLVideoElement && isEnfoque(source)) {
        probe.draws.push({ presented, nativeOpacity: getComputedStyle(source).opacity });
        if (probe.failDraw) throw new Error('Simulated Enfoque canvas draw failure');
      }
      return draw.call(this, source, ...args);
    };
  });
}

const frameProbe = (page) => page.evaluate(() => window.enfoqueProbe);

async function expectNoNewFrames(page) {
  await expect.poll(async () => (await frameProbe(page)).pending).toBe(0);
  const before = await frameProbe(page);
  await visibleFrames(page);
  const after = await frameProbe(page);
  expect(after.draws).toEqual(before.draws);
  expect(after.requests).toBe(before.requests);
}

test('Enfoque swaps only after a decoded frame, suspends offscreen and resumes one desktop loop', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'desktop', 'Desktop Canvas path');
  await watchEnfoqueFrames(page);
  expect((await page.goto('/')).status()).toBe(200);
  await expectNative(page);
  expect((await frameProbe(page)).requests).toBe(0);

  await enterEnfoque(page);
  await expectCanvas(page);
  await expectPlaying(page);
  await expect.poll(async () => (await frameProbe(page)).draws.length).toBeGreaterThan(3);
  const { draws, peakPending } = await frameProbe(page);
  expect(draws[0].nativeOpacity).toBe('1');
  expect(draws.every(({ presented }) => Number.isInteger(presented))).toBe(true);
  expect(new Set(draws.map(({ presented }) => presented)).size).toBe(draws.length);
  expect(peakPending).toBe(1);
  expect(await page.locator('canvas').evaluateAll((nodes) => nodes.every((node) => !node.closest('.sec--demos')))).toBe(true);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => videoFor(page).evaluate((video) => video.paused)).toBe(true);
  await expectNoNewFrames(page);
  const before = (await frameProbe(page)).draws.length;
  await enterEnfoque(page);
  await expectCanvas(page);
  await expect.poll(async () => (await frameProbe(page)).draws.length).toBeGreaterThan(before);
  expect((await frameProbe(page)).peakPending).toBe(1);
});

test('Enfoque follows the live 900px breakpoint and reduced motion without stopping native mobile playback', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'desktop', 'Desktop live media-query changes');
  await watchEnfoqueFrames(page);
  await startEnfoque(page);
  await expectCanvas(page);

  await page.setViewportSize({ width: 900, height: 800 });
  await enterEnfoque(page);
  await expectNative(page);
  await expectPlaying(page);
  await expectNoNewFrames(page);
  await page.setViewportSize({ width: 901, height: 800 });
  await enterEnfoque(page);
  await expectCanvas(page);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expectNative(page);
  await expect.poll(() => videoFor(page).evaluate((video) => video.paused)).toBe(true);
  await expectNoNewFrames(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expectCanvas(page);
  await expectPlaying(page);
  expect((await frameProbe(page)).peakPending).toBe(1);
});

test('Enfoque keeps native playback on a touch-only device even above 900px', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'mobile', 'Touch-only browser');
  await page.setViewportSize({ width: 940, height: 720 });
  await watchEnfoqueFrames(page);
  await startEnfoque(page);
  expect(await page.evaluate(() => ({
    wide: matchMedia('(width > 900px)').matches,
    fine: matchMedia('(any-pointer: fine)').matches,
  }))).toEqual({ wide: true, fine: false });
  await expectPlaying(page);
  await expectNative(page);
  expect((await frameProbe(page)).requests).toBe(0);
});

test('Enfoque keeps native playback without the video-frame API', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'desktop', 'Desktop API fallback');
  await page.addInitScript(() => { delete HTMLVideoElement.prototype.requestVideoFrameCallback; });
  await startEnfoque(page);
  await expectPlaying(page);
  await expectNative(page);
});

test('Enfoque restores native playback after a draw error and does not retry every frame', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'desktop', 'Desktop runtime fallback');
  await watchEnfoqueFrames(page);
  await startEnfoque(page);
  await expectCanvas(page);
  await page.evaluate(() => { window.enfoqueProbe.failDraw = true; });
  await expectNative(page);
  await expectPlaying(page);
  await expectNoNewFrames(page);
});

test('Enfoque Chromium performance: visible Canvas versus native playback', async ({ page, browser }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'desktop' || process.env.ENFOQUE_PERF !== '1', 'Opt-in local measurement');
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    if (location.search === '?enfoque-native') delete HTMLVideoElement.prototype.requestVideoFrameCallback;
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]));
  const runs = { native: [], canvas: [] };
  for (const mode of ['native', 'canvas', 'canvas', 'native', 'native', 'canvas']) {
    await startEnfoque(page, mode === 'native' ? '/?enfoque-native' : '/');
    await expectPlaying(page);
    if (mode === 'native') await expectNative(page);
    else await expectCanvas(page);
    await page.waitForTimeout(600); // Do not benchmark the initial decoder/UI warmup.
    const before = await metrics();
    const result = await videoFor(page).evaluate(async (video) => {
      const start = performance.now();
      const before = video.getVideoPlaybackQuality();
      let frames = 0;
      const step = (time) => time - start >= 1800 ? end(time) : (frames++, requestAnimationFrame(step));
      let end;
      const time = await new Promise((resolve) => { end = resolve; requestAnimationFrame(step); });
      const after = video.getVideoPlaybackQuality();
      return { elapsedMs: time - start, rafHz: frames * 1000 / (time - start),
        videoFrames: after.totalVideoFrames - before.totalVideoFrames,
        droppedFrames: after.droppedVideoFrames - before.droppedVideoFrames };
    });
    const after = await metrics();
    const perSecond = (name) => (after[name] - before[name]) * 1_000_000 / result.elapsedMs;
    expect(result.videoFrames).toBeGreaterThan(0);
    runs[mode].push({ ...result, mainTaskMsPerSecond: perSecond('TaskDuration'), scriptMsPerSecond: perSecond('ScriptDuration') });
  }
  await cdp.detach();
  console.log(`Enfoque performance Chromium ${browser.version()} 1440x900: ${JSON.stringify(runs)}`);
});
