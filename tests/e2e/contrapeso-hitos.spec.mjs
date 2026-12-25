import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect } from './browser.mjs';
import { inventory } from './inventory.mjs';

const portfolioSelected = inventory().selected.some((app) => app.name === 'wm-portfolio');
const evidence = '/tmp/contrapeso-v2';
const scrollTo = (page, top) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);

async function measureBrightness({ selections, width, height, source }) {
  const response = await fetch(source);
  if (!response.ok) throw new Error(`Could not load video reference: HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  const file = new DataView(buffer);
  const u32 = (at) => file.getUint32(at);
  const fourCC = (at) => String.fromCharCode(...new Uint8Array(buffer, at, 4));
  // The fixture is a single-track, constant-rate AVC MP4 with 32-bit chunk
  // offsets. Read its sample tables rather than seeking/redecoding each GOP.
  const box = ({ start, end }, type, skip = 0) => {
    for (let at = start + skip; at + 8 <= end;) {
      const size = u32(at);
      if (size < 8 || at + size > end) throw new Error('Invalid video reference box');
      if (fourCC(at + 4) === type) return { start: at + 8, end: at + size };
      at += size;
    }
    throw new Error(`Missing video reference box: ${type}`);
  };
  const moov = box({ start: 0, end: buffer.byteLength }, 'moov');
  const media = box(box(moov, 'trak'), 'mdia');
  const mdhd = box(media, 'mdhd').start;
  const table = box(box(media, 'minf'), 'stbl');
  const avcC = box(box(box(table, 'stsd'), 'avc1', 8), 'avcC', 78);
  const description = new Uint8Array(buffer, avcC.start, avcC.end - avcC.start);
  const codec = `avc1.${[...description.subarray(1, 4)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const sizes = box(table, 'stsz').start;
  const count = u32(sizes + 8);
  const timing = box(table, 'stts').start;
  const ticks = u32(timing + 12);
  const step = ticks / u32(mdhd + 12);
  if (file.getUint8(mdhd) !== 0 || u32(timing + 4) !== 1 || u32(timing + 8) !== count || !(step > 0)) {
    throw new Error('Expected constant-rate video reference');
  }
  // The fixture's ctts table stores signed offsets (as described by cslg),
  // including negative offsets for B-frames even though ctts is version 0.
  const ctts = box(table, 'ctts').start;
  const presentation = [];
  for (let run = 0; run < u32(ctts + 4); run++) {
    const at = ctts + 8 + run * 8;
    const offset = file.getInt32(at + 4);
    for (let i = 0; i < u32(at); i++) presentation.push(presentation.length + offset / ticks);
  }
  if (presentation.length !== count || new Set(presentation).size !== count ||
      presentation.some((index) => !Number.isInteger(index) || index < 0 || index >= count)) {
    throw new Error('Invalid video reference presentation order');
  }
  const sync = box(table, 'stss').start;
  const keys = new Set(Array.from({ length: u32(sync + 4) }, (_, i) => u32(sync + 8 + i * 4) - 1));
  const chunks = box(table, 'stco').start;
  const layout = box(table, 'stsc').start;
  const indexOf = ({ time }) => Math.round(time / step);
  const observedAt = ({ references, t }) => {
    const submitted = references.filter((candidate) => candidate.submitted <= t);
    return submitted.length ? submitted : references;
  };
  const neighbor = (index, offset) => (index + offset + count) % count;
  const cropKey = ({ crop, patches }) => `${crop.width}:${crop.height}:${patches[0].y - crop.y}`;
  const required = new Map();
  for (const sample of selections.flat()) {
    for (const reference of observedAt(sample)) {
      const index = indexOf(reference);
      for (let offset = -4; offset <= 4; offset++) {
        const candidate = neighbor(index, offset);
        if (!required.has(candidate)) required.set(candidate, new Map());
        required.get(candidate).set(cropKey(reference), reference);
      }
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 12;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const read = (image, x, y, w, h) => {
    ctx.drawImage(image, x, y, w, h, 0, 0, canvas.width, canvas.height);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    return Array.from({ length: canvas.width * canvas.height }, (_, i) =>
      .2126 * rgba[4 * i] + .7152 * rgba[4 * i + 1] + .0722 * rgba[4 * i + 2]);
  };
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const signature = (pixels) => {
    const offset = mean(pixels);
    const spread = Math.max(3, Math.sqrt(mean(pixels.map((value) => (value - offset) ** 2))));
    return pixels.map((value) => (value - offset) / spread);
  };
  const witnesses = ({ adjacent, broad }) => [...adjacent, ...broad];

  const cache = new Map();
  const raster = document.createElement('canvas');
  const rasterCtx = raster.getContext('2d', { willReadFrequently: true });
  let decodeError;
  const decoder = new VideoDecoder({
    output(frame) {
      try {
        const index = Math.round(frame.timestamp / (step * 1_000_000));
        const crops = required.get(index);
        if (!crops) return;
        if (raster.width !== frame.displayWidth || raster.height !== frame.displayHeight) {
          raster.width = frame.displayWidth;
          raster.height = frame.displayHeight;
        }
        // Convert the native frame to RGB once, not once per witness/patch.
        rasterCtx.drawImage(frame, 0, 0);
        for (const [key, reference] of crops) {
          const { crop, patches } = reference;
          const scale = Math.max(crop.width / frame.displayWidth, crop.height / frame.displayHeight);
          const left = (frame.displayWidth * scale - crop.width) / 2 - crop.x;
          const top = (frame.displayHeight * scale - crop.height) / 2 - crop.y;
          const pixels = (p) => read(raster, (p.x + left) / scale, (p.y + top) / scale, p.w / scale, p.h / scale);
          cache.set(`${index}:${key}`, {
            detail: witnesses(reference).map((p) => signature(pixels(p))), luma: patches.map((p) => mean(pixels(p))),
          });
        }
      } catch (error) {
        decodeError ??= error;
      } finally {
        frame.close();
      }
    },
    error(error) { decodeError ??= error; },
  });
  try {
    decoder.configure({ codec, description });
    let sample = 0;
    let run = 0;
    for (let chunk = 1; chunk <= u32(chunks + 4); chunk++) {
      if (run + 1 < u32(layout + 4) && chunk === u32(layout + 8 + (run + 1) * 12)) run++;
      let at = u32(chunks + 8 + (chunk - 1) * 4);
      const samplesPerChunk = u32(layout + 12 + run * 12);
      for (let i = 0; i < samplesPerChunk; i++, sample++) {
        const size = u32(sizes + 4) || u32(sizes + 12 + sample * 4);
        decoder.decode(new EncodedVideoChunk({ type: keys.has(sample) ? 'key' : 'delta',
          timestamp: Math.round(presentation[sample] * step * 1_000_000), data: new Uint8Array(buffer, at, size) }));
        at += size;
      }
    }
    await decoder.flush();
    if (decodeError) throw decodeError;
  } finally {
    if (decoder.state !== 'closed') decoder.close();
  }
  const decodedAt = (reference, index) => {
    const decoded = cache.get(`${index}:${cropKey(reference)}`);
    if (!decoded) throw new Error(`Missing decoded video reference frame ${index}`);
    return decoded;
  };

  const metrics = [];
  for (const selected of selections) {
    // Decode the PNGs as a batch; canvas reads after bitmap.decode are synchronous.
    metrics.push(await Promise.all(selected.map(async ({ data, y, t, references }) => {
      const bitmap = new Image();
      bitmap.src = 'data:image/png;base64,' + data;
      await bitmap.decode();
      const sx = bitmap.width / width;
      const sy = bitmap.height / height;
      const rendered = (p) => read(bitmap, p.x * sx, (p.y - y) * sy, p.w * sx, p.h * sy);
      const detail = witnesses(references[0]).map((p) => signature(rendered(p)));
      const distance = (decoded) => mean(decoded.detail.map((pixels, i) =>
        mean(pixels.map((value, j) => (value - detail[i][j]) ** 2))));
      let anchor;
      for (const reference of observedAt({ references, t })) {
        const index = indexOf(reference);
        const decoded = decodedAt(reference, index);
        const cost = distance(decoded) + Math.abs(reference.t - t) * 0.00025;
        if (!anchor || cost < anchor.cost) anchor = { reference, index, decoded, cost };
      }
      // Under CI load, the captured pixels can precede even the oldest
      // eligible rVFC decode by several clip frames. Search every adjacent
      // source frame in this neighborhood, not only observed callbacks.
      const { reference } = anchor;
      let matched = { ...anchor, score: distance(anchor.decoded) };
      for (let offset = -4; offset <= 4; offset++) {
        const index = neighbor(anchor.index, offset);
        const decoded = decodedAt(reference, index);
        const score = distance(decoded);
        if (score < matched.score) matched = { index, decoded, score };
      }
      const samples = reference.patches.map((patch, i) => ({ source: matched.decoded.luma[i], rendered: mean(rendered(patch)) }));
      // Progress and continuity still come from live callbacks, not seeks.
      return { y, time: reference.time, presented: reference.presented, matchMs: reference.t - t,
        submittedMs: reference.submitted - t, decodedTime: matched.index * step, score: matched.score, samples };
    })));
  }
  return metrics;
}

test('Enfoque renders the same video brightness while scrolling and after stopping', async ({ page }, info) => {
  test.skip(!portfolioSelected, 'Portfolio unchanged');
  expect((await page.goto('/')).status()).toBe(200);
  const section = page.locator('#enfoque');
  const video = section.locator('video');
  const top = await section.evaluate((node) => node.getBoundingClientRect().top + scrollY - document.querySelector('.top').getBoundingClientRect().height);
  await scrollTo(page, top - 103);
  await expect(section.getByRole('heading')).toHaveCSS('opacity', '1');
  // Start the brightness capture after playback is established, not while the
  // decoder is starting up or desktop is still showing the native video.
  if (info.project.name === 'desktop') await expect(section.locator('canvas.enfoque-frame')).toBeVisible();
  await expect.poll(() => video.evaluate((node) => {
    const { totalVideoFrames, droppedVideoFrames } = node.getVideoPlaybackQuality();
    return !node.paused && node.currentTime > 0 && node.readyState === HTMLMediaElement.HAVE_ENOUGH_DATA &&
      totalVideoFrames - droppedVideoFrames >= 4;
  })).toBe(true);

  // Read the actual compositor output, not a screenshot that stops/moves the scroll.
  // Independently sample the same playing decode at two fixed points in the clip's
  // cover crop: one under the text scrim, and one in the exposed right-hand image.
  const compositor = await page.context().newCDPSession(page);
  const frames = [];
  const phases = [];
  const stamp = () => page.evaluate(() => Date.now());
  const layers = () => section.evaluate((node) => {
    const selectors = ['video', '.video-band', '.video-shade', '.enfoque-copy, [data-reveal-group]', '.wrap'];
    const nodes = [
      ...selectors.map((selector) => node.querySelector(selector)),
      node, node.parentElement, document.body, document.documentElement,
      ...document.querySelectorAll('.canvas-grid, .canvas-wash, .canvas-glow, .grain, .grain rect, .top'),
    ];
    return Object.fromEntries(nodes.filter(Boolean).map((el) => {
      const s = getComputedStyle(el);
      return [`${el.tagName}.${el.className.baseVal ?? el.className}`, {
        opacity: s.opacity, filter: s.filter, backdrop: s.backdropFilter, blend: s.mixBlendMode,
        isolation: s.isolation, transform: s.transform, mask: s.maskImage, background: s.backgroundImage,
        clip: s.overflow, z: s.zIndex, visibility: s.visibility, display: s.display,
      }];
    }));
  });
  await video.evaluate((node) => {
    const state = { references: [], media: [], callback: 0, listeners: [] };
    const r0 = node.getBoundingClientRect();
    // Stay above the kicker and its shadow; text pixels are not video dimming.
    const y = Math.max(4, Math.floor(node.closest('section').querySelector('.kicker').getBoundingClientRect().top - r0.top - 40));
    const sample = (_, frame) => {
      const r = node.getBoundingClientRect();
      const crop = { x: r.x, y: r.y + scrollY, width: r.width, height: r.height };
      const patch = (x, y, w, h) => ({ x: crop.x + r.width * x, y: crop.y + y, w, h });
      const patches = [.035, .915].map((x) => patch(x, y, 24, 16));
      const broad = [.16, .35, .54].map((x) => patch(x, 4, r.width * .18, y + 12));
      // Disjoint strips above/below each measurement cross the same moving edge.
      const adjacent = patches.flatMap((p) => [-p.h, p.h].map((dy) => ({ ...p, y: p.y + dy })));
      state.references.push({ t: performance.timeOrigin + frame.expectedDisplayTime,
        submitted: performance.timeOrigin + frame.presentationTime, y: scrollY,
        time: frame.mediaTime, paused: node.paused, presented: frame.presentedFrames, crop, patches, broad, adjacent });
      state.callback = node.requestVideoFrameCallback(sample);
    };
    for (const type of ['pause', 'waiting', 'stalled', 'seeking', 'ratechange', 'emptied', 'playing', 'ended', 'error']) {
      const fn = () => state.media.push({ type, time: node.currentTime, scroll: scrollY });
      node.addEventListener(type, fn);
      state.listeners.push([type, fn]);
    }
    node.__brightnessProbe = state;
    state.callback = node.requestVideoFrameCallback(sample);
  });
  const pendingAcks = new Set();
  const captureErrors = [];
  const recordError = (error) => { captureErrors.push(error); };
  const onFrame = ({ data, metadata, sessionId }) => {
    frames.push({ data, t: metadata.timestamp * 1000, y: metadata.scrollOffsetY });
    const ack = compositor.send('Page.screencastFrameAck', { sessionId });
    pendingAcks.add(ack);
    void ack.then(() => pendingAcks.delete(ack), (error) => {
      recordError(error);
      pendingAcks.delete(ack);
    });
  };
  compositor.on('Page.screencastFrame', onFrame);
  let before;
  let moving;
  let capture;
  let started = false;
  try {
    before = await layers();
    await compositor.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
    started = true;
    phases.push(await stamp());
    await page.waitForTimeout(350);
    phases.push(await stamp());
    await page.mouse.move(page.viewportSize().width / 2, Math.floor(page.viewportSize().height * .75));
    for (let i = 0; i < 22; i++) {
      await page.mouse.wheel(0, 4);
      if (i === 10) moving = await layers();
      await page.waitForTimeout(18);
    }
    phases.push(await stamp());
    // Cover the original report's idle recovery window.
    await page.waitForTimeout(650);
    phases.push(await stamp());
  } catch (error) {
    recordError(error);
  } finally {
    if (started) await compositor.send('Page.stopScreencast').catch(recordError);
    // The stop response can arrive before the last frame's ack response.
    compositor.off('Page.screencastFrame', onFrame);
    await Promise.allSettled(pendingAcks);
    await compositor.detach().catch(recordError);
    capture = await video.evaluate((node) => {
      const { callback, listeners, ...samples } = node.__brightnessProbe;
      node.cancelVideoFrameCallback(callback);
      for (const [type, fn] of listeners) node.removeEventListener(type, fn);
      delete node.__brightnessProbe;
      return { ...samples, source: node.currentSrc, width: innerWidth, height: innerHeight,
        header: document.querySelector('.top').getBoundingClientRect().bottom };
    }).catch(recordError);
  }
  if (captureErrors.length > 1) throw new AggregateError(captureErrors, 'Enfoque capture and cleanup failed');
  if (captureErrors.length) throw captureErrors[0];
  const after = await layers();
  const run = (state) => `${evidence}/${info.project.name}-enfoque-${state}.png`;
  await page.screenshot({ path: run('viewport') });
  const usable = frames.map((frame) => {
    const phase = phases.findIndex((t) => t > frame.t) - 1;
    if (phase < 0 || Math.abs(frame.t - phases[phase]) < 20) return null;
    const references = capture.references.filter((candidate) =>
      Math.abs(candidate.t - frame.t) <= 95 && Math.abs(candidate.y - frame.y) <= 16);
    if (!references.length) return null;
    const { patches, broad, adjacent } = references[0];
    const clipped = (p) => p.y - frame.y < capture.header || p.y - frame.y + p.h > capture.height;
    if ([...patches, ...broad].some(clipped)) return null;
    expect(adjacent.some(clipped), 'adjacent video reference strips are unobstructed').toBe(false);
    return { ...frame, phase, references };
  }).filter(Boolean);
  const selections = [];
  for (const phase of [0, 1, 2]) {
    const group = usable.filter((frame) => frame.phase === phase);
    expect(group.length, `composited frames in phase ${phase}`).toBeGreaterThanOrEqual(3);
    const selected = group.filter((_, i) => i % Math.max(1, Math.floor(group.length / 8)) === 0).slice(0, 12);
    // Preserve actual screencast frames while the wheel is active, as well as idle.
    await mkdir(evidence, { recursive: true });
    await writeFile(run(['before', 'wheel', 'after'][phase]), Buffer.from(selected[Math.floor(selected.length / 2)].data, 'base64'));
    selections.push(selected);
  }
  const { width, height, source } = capture;
  const metrics = await page.evaluate(measureBrightness, { selections, width, height, source });
  const [idle, wheel, settled] = metrics;
  console.log(`${info.project.name} Enfoque compositor: ${JSON.stringify({ metrics, media: capture.media, layers: { before, moving, after } })}`);
  expect(capture.references.every((r) => !r.paused)).toBe(true);
  expect(capture.media).toEqual([]);
  expect(wheel.at(-1).y - wheel[0].y).toBeGreaterThan(35);
  expect(wheel.at(-1).time).toBeGreaterThan(wheel[0].time);
  expect(wheel.at(-1).presented - wheel[0].presented).toBeGreaterThan(2);
  expect(settled.at(-1).presented).toBeGreaterThan(wheel.at(-1).presented);
  const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  for (const [patch, label] of ['under scrim', 'exposed'].entries()) {
    // Estimate the fixed shade's mixing from idle frames at the same point,
    // then subtract it from wheel and settled frames before comparing.
    const background = 23.4; // sRGB luma of --bg (#0e1a1c).
    const baseline = idle.map(({ samples }) => samples[patch]);
    const weights = baseline.filter(({ source }) => Math.abs(source - background) > 8);
    const alpha = weights.length ? median(weights.map(({ source, rendered }) => (rendered - source) / (background - source))) : 0;
    const residual = ({ samples }) => {
      const { source, rendered } = samples[patch];
      return rendered - (source * (1 - alpha) + background * alpha);
    };
    expect(median(baseline.map(({ rendered }) => rendered)), label).toBeGreaterThan(5);
    const recovery = median(settled.map(residual));
    const idleDrift = Math.abs(median(idle.map(residual)) - recovery);
    const wheelDrift = Math.max(...wheel.map((sample) => Math.abs(residual(sample) - recovery)));
    console.log(`${info.project.name} Enfoque ${label}: idle delta ${idleDrift.toFixed(3)}, peak wheel delta ${wheelDrift.toFixed(3)}, wheel excursion ${wheel.at(-1).y - wheel[0].y}px`);
    expect(idleDrift, `${label}: idle recovery`).toBeLessThan(3);
    expect(wheelDrift, `${label}: drift during wheel`).toBeLessThan(4);
  }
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

async function useWiderSystemFont(page, baseURL) {
  // Apply the Linux fallback before the homepage measures whether to pin.
  await page.route((url) => url.origin === new URL(baseURL).origin && url.pathname.endsWith('.css'), async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: `${await response.text()}\nhtml body { font-family: "DejaVu Sans", system-ui, sans-serif; }` });
  });
}

test('Alcance fits on a short narrow viewport with wider system font metrics', async ({ page, baseURL }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'mobile', 'Short mobile variant');
  await page.setViewportSize({ width: 320, height: 420 });
  await useWiderSystemFont(page, baseURL);
  await checkTimeline(page, 'mobile-short-wide-font');
});

test('Alcance remains fully in view on a short wide viewport', async ({ page }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'desktop', 'Short desktop variant');
  await page.setViewportSize({ width: 1280, height: 520 });
  await checkTimeline(page, 'desktop-short');
});

test('Alcance remains fully in view on a short wide viewport with wider system font metrics', async ({ page, baseURL }, info) => {
  test.skip(!portfolioSelected || info.project.name !== 'desktop', 'Short desktop variant');
  await page.setViewportSize({ width: 1280, height: 520 });
  await useWiderSystemFont(page, baseURL);
  await checkTimeline(page, 'desktop-short-wide-font');
});
