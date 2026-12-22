import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const origin = process.env.HOME_TEST_URL ?? 'http://localhost:3031/';
const evidence = process.env.HOME_EVIDENCE;
const tourTitle = 'Etapas del detailing';
let browser;

before(async () => {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
});
after(async () => browser?.close());

async function visit(run, options = {}, setup = async () => {}) {
  const context = await browser.newContext({ viewport: { width: 1152, height: 720 }, ignoreHTTPSErrors: true, ...options });
  await context.route('**/*', (route) => {
    const request = route.request();
    const host = new URL(request.url()).hostname;
    if (/whatsapp|^wa\.me$/.test(host) || !['GET', 'HEAD'].includes(request.method())) return route.abort();
    return route.continue();
  });
  try {
    await setup(context);
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    const faults = [];
    page.on('pageerror', (error) => faults.push(error.message));
    const response = await page.goto(origin);
    assert.equal(response?.status(), 200);
    await run(page);
    assert.deepEqual(faults, []);
  } finally {
    await context.close();
  }
}

async function screenshot(page, name) {
  if (evidence) await page.screenshot({ path: `${evidence}/home-${name}.jpg`, quality: 91 });
}

async function seek(locator, y) {
  await locator.evaluate((element, top) => window.scrollBy(0, element.getBoundingClientRect().top - top), y);
}

async function frameDifference(page, a, b) {
  return page.evaluate(async ([first, second]) => {
    const sampler = new OffscreenCanvas(160, 100).getContext('2d', { willReadFrequently: true });
    const sample = async (encoded) => {
      const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes]));
      sampler.clearRect(0, 0, 160, 100);
      sampler.drawImage(image, 0, 0, 160, 100);
      image.close();
      return sampler.getImageData(0, 0, 160, 100).data;
    };
    const left = await sample(first);
    const right = await sample(second);
    let delta = 0;
    for (let i = 0; i < left.length; i += 4) {
      delta += Math.abs(left[i] - right[i]) + Math.abs(left[i + 1] - right[i + 1]) + Math.abs(left[i + 2] - right[i + 2]);
    }
    return delta / (160 * 100 * 3);
  }, [a.toString('base64'), b.toString('base64')]);
}

function studioCanvas(page) { return page.locator('[data-studio="home"][data-status="ready"] canvas'); }

async function rendered(page) {
  await expect(studioCanvas(page)).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('canvas')).toHaveCount(1);
}

test('PRESERVE: public home, real recording targets, commerce and embedded simulated booking', async () => {
  await visit(async (page) => {
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Detailing y café de especialidad');
    await expect(page.getByRole('heading', { name: tourTitle, exact: true })).toBeVisible();
    for (const stop of ['Recepción', 'Lavado y protección', 'Revisión y entrega']) {
      await expect(page.locator('#tour').getByText(stop, { exact: true })).toBeVisible();
    }
    const live = page.locator('[data-wm-live]').first();
    await expect(live).toHaveAttribute('data-min', '2');
    await expect(live).toHaveAttribute('data-max', '6');
    await expect(live).toHaveAttribute('data-interval', '4200');
    await expect(live).toHaveText(/Abierto ahora\s*·\s*4\s*mesas libres/);
    await expect(live.locator('[data-wm-live-value]')).toHaveText(/^[2-6]$/);
    for (const id of ['lavados', 'espera', 'paquetes', 'faq', 'reserva']) await expect(page.locator(`#${id}`)).toBeAttached();

    const booking = page.locator('#reserva');
    await expect(page.locator('astro-island[component-url*="LavadoBooking"]:not([ssr])')).toBeAttached({ timeout: 12_000 });
    await booking.locator('label:has(input[value="camioneta"])').click();
    await booking.getByRole('button', { name: 'Elegir el lavado', exact: true }).click();
    await expect(booking.getByText('Total del lavado', { exact: true })).toBeVisible();
    await booking.getByRole('button', { name: 'Elegir el turno', exact: true }).click();
    await booking.getByRole('button', { name: /Jueves 20 11:30/ }).click();
    await booking.getByLabel('Nombre y apellido', { exact: true }).fill('Cliente de prueba');
    await booking.getByLabel('Teléfono', { exact: true }).fill('00 0000 0000');
    await booking.getByLabel('Patente del auto', { exact: true }).fill('MUESTRA');
    await expect(booking.getByText('Seña (20%)', { exact: true })).toBeVisible();
    await booking.getByRole('button', { name: 'Confirmar y ver mi pase', exact: true }).click();
    await expect(booking.getByText('Reservado (demo)', { exact: true })).toBeVisible();
    await expect(booking.locator('.wm-ticket')).toContainText(/GG-\d{5}/);

    await page.locator('header').getByRole('link', { name: 'Servicios', exact: true }).click();
    await expect(page).toHaveURL(new URL('servicios/', origin).href);
    const configurator = page.locator('.gg-configurator');
    await expect(configurator.locator('.gg-fieldset legend').first()).toContainText('Tu vehículo');
    await configurator.locator('label:has(input[value="camioneta"])').click();
    const summary = configurator.locator('.gg-summary');
    await expect(summary.locator('.gg-breakdown dt').first()).toContainText('Camioneta o SUV');
    await expect(summary.locator('.gg-total dd')).toHaveText('$ 44.900');
    await expect(summary.locator('.gg-deposit dd')).toHaveText('$ 9.000');
    await page.goBack();
    await expect(page).toHaveURL(origin);
  }, { reducedMotion: 'reduce' });
});

test('T1: ritual link travels through actual mobile scroll positions and keeps fragment history', async () => {
  await visit(async (page) => {
    await rendered(page);
    const pause = page.getByRole('button', { name: 'Pausar giro' });
    await expect(pause).toBeInViewport({ ratio: 1 });
    await pause.tap();
    await page.getByRole('button', { name: 'Reanudar giro' }).tap();
    await expect(pause).toBeVisible();
    const probe = await page.evaluateHandle(() => {
      /** @type {number[]} */
      const positions = [];
      const state = { positions, settled: false, interruptedAt: 0 };
      addEventListener('scroll', () => positions.push(scrollY), { passive: true });
      document.addEventListener('scrollend', () => { state.settled = true; }, { once: true });
      return state;
    });
    const link = page.getByRole('link', { name: 'Recorré el ritual' });
    await link.tap();
    await expect(page).toHaveURL(/#tour$/);
    await expect.poll(() => probe.evaluate((state) => state.settled)).toBe(true);
    await expect(page.locator('[data-ritual-beat]').first().getByRole('heading')).toBeInViewport();
    const { y, samples } = await probe.evaluate((state) => ({ y: scrollY, samples: state.positions }));
    assert.ok(samples.some((position) => position > 0 && position < y), `real intermediate scroll positions: ${samples}`);
    await page.goBack();
    await expect(page).toHaveURL(origin);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await page.goForward();
    await expect(page).toHaveURL(/#tour$/);
    await expect(page.locator('[data-ritual-beat]').first()).toBeInViewport();
    assert.equal(await page.evaluate(() => scrollY), y);
    await expect(page.locator('[data-gg-sweep]')).not.toHaveAttribute('data-active', 'true');
    await expect(page.locator('canvas')).toHaveCount(1);

    await page.goBack();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await probe.evaluate((state) => {
      const interrupt = () => {
        if (scrollY <= 0) return;
        removeEventListener('scroll', interrupt);
        state.interruptedAt = scrollY;
        dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      };
      addEventListener('scroll', interrupt);
    });
    await link.press('Enter');
    await expect(page).toHaveURL(/#tour$/);
    await expect.poll(() => probe.evaluate((state) => state.interruptedAt)).toBeGreaterThan(0);
    await page.waitForTimeout(500);
    const stopped = await probe.evaluate((state) => [scrollY, state.interruptedAt]);
    assert.equal(stopped[0], stopped[1]);
    assert.ok(stopped[0] < y);
  }, { viewport: { width: 390, height: 720 }, hasTouch: true });
});

test('T1: paint comparison is direct and preserves inspector and following section geometry', async () => {
  for (const [width, height] of [[390, 720], [768, 768], [1152, 720], [1440, 900]]) {
    await visit(async (page) => {
      await rendered(page);
      await page.getByRole('link', { name: 'Estudio de pintura' }).click();
      const split = page.getByRole('slider', { name: 'Comparación de acabados' });
      await expect(split).toBeEnabled();
      await expect(split).toHaveValue('50');
      await expect(page.getByText('Antes', { exact: true })).toBeInViewport();
      await expect(page.getByText('Después', { exact: true })).toBeInViewport();
      const bounds = () => page.evaluate(() => [scrollY, ...['#inspeccion', '#espera', '.gg-studio-canvas'].flatMap((selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return [rect.top + scrollY, rect.height, rect.width];
      })]);
      await split.focus();
      const before = await bounds();
      await split.press('Home');
      await expect(split).toHaveValue('0');
      assert.deepEqual(await bounds(), before);
      await split.press('End');
      await expect(split).toHaveValue('100');
      assert.deepEqual(await bounds(), before);
    }, { viewport: { width, height } });
  }
});

test('PRESERVE: services still compares both finishes without moving the page or changing the quote', async () => {
  for (const [width, height] of [[390, 720], [1440, 900]]) {
    await visit(async (page) => {
      await page.locator('[data-wm-hero]').getByRole('link', { name: 'Armá tu tratamiento', exact: true }).click();
      const start = page.getByRole('button', { name: 'Inspeccionar pintura' });
      await start.click();
      const before = page.getByRole('button', { name: 'Sin tratamiento', exact: true });
      const after = page.getByRole('button', { name: 'Con tratamiento', exact: true });
      const measure = () => page.evaluate(() => ['.gg-studio', '.gg-studio-inspection', '.gg-config-section', '.gg-services-catalog']
        .map((selector) => {
          const rect = document.querySelector(selector).getBoundingClientRect();
          return [rect.top + scrollY, rect.height];
        }));
      const bounds = await measure();
      const total = await page.locator('.gg-total dd').textContent();
      await expect(before).toHaveAttribute('aria-pressed', 'true');
      await after.click();
      await expect(after).toHaveAttribute('aria-pressed', 'true');
      await expect(before).toHaveAttribute('aria-pressed', 'false');
      assert.deepEqual(await measure(), bounds);
      await expect(page.locator('.gg-total dd')).toHaveText(total);
      await expect(page.locator('canvas')).toHaveCount(1);
    }, { viewport: { width, height }, reducedMotion: 'reduce' });
  }
});

test('T4: one WebGL scene, native camera journey, explicit keyboard and pointer inspection, safe navigation', async (testContext) => {
  await visit(async (page) => {
    const hero = page.locator('[data-wm-hero]');
    const cta = hero.getByRole('link', { name: 'Armá tu tratamiento', exact: true });
    await expect(cta).toHaveAttribute('href', new URL('servicios/', origin).pathname);
    await expect(cta).toBeInViewport();
    await rendered(page);
    const firstLight = await studioCanvas(page).screenshot({ type: 'jpeg', quality: 91, path: evidence ? `${evidence}/home-hero-first-light.jpg` : undefined });
    await page.getByRole('button', { name: 'Pausar giro' }).press('Enter');
    await expect(page.getByRole('button', { name: 'Reanudar giro' })).toBeVisible();
    await page.waitForTimeout(2750);
    await screenshot(page, 'hero-1152');
    const poseA = await studioCanvas(page).screenshot({ type: 'jpeg', quality: 91 });
    const revealDelta = await frameDifference(page, firstLight, poseA);
    testContext.diagnostic(`Initial reveal mean RGB delta: ${revealDelta.toFixed(2)} / 255`);
    assert.ok(revealDelta > 1, 'the initial reveal materially changes the studio light');
    const heading = page.getByRole('heading', { name: tourTitle, exact: true });
    await seek(heading, 480);
    await page.mouse.move(320, 495);
    for (const delta of [240, 240, 240]) await page.mouse.wheel(0, delta);
    await page.waitForTimeout(950);
    await expect(page.locator('#tour')).toBeInViewport();
    await expect(page.getByRole('slider', { name: 'Posición de la luz' })).not.toBeInViewport();
    const poseB = await studioCanvas(page).screenshot({ type: 'jpeg', quality: 91 });
    const storyDelta = await frameDifference(page, poseA, poseB);
    testContext.diagnostic(`Hero to tour mean RGB delta: ${storyDelta.toFixed(2)} / 255`);
    assert.ok(storyDelta > 5, 'the canvas materially changes between hero and tour');
    await screenshot(page, 'story');

    await seek(page.locator('#inspeccion'), 80);
    const light = page.getByRole('slider', { name: 'Posición de la luz' });
    const split = page.getByRole('slider', { name: 'Comparación de acabados' });
    const paintFrame = () => studioCanvas(page).screenshot({ style: '.gg-paint-split { visibility: hidden !important }' });
    await expect(light).toBeVisible();
    await light.press('Home');
    await expect(light).toHaveValue('0');
    await light.press('ArrowRight');
    await expect(light).toHaveValue('1');
    await page.waitForTimeout(730);
    const beforeLight = await paintFrame();
    await light.press('End');
    await expect(light).toHaveValue('100');
    await page.waitForTimeout(730);
    const afterLight = await paintFrame();
    assert.ok(!beforeLight.equals(afterLight), 'moving the keyboard slider changes rendered paint');
    await light.fill('38');
    await split.press('Home');
    await expect(split).toHaveAttribute('aria-valuetext', 'Antes: 0 %. Después: 100 %.');
    await page.waitForTimeout(730);
    const polished = await paintFrame();
    await split.press('End');
    await expect(split).toHaveAttribute('aria-valuetext', 'Antes: 100 %. Después: 0 %.');
    await page.waitForTimeout(730);
    const difference = await frameDifference(page, polished, await paintFrame());
    testContext.diagnostic(`Finish-only mean RGB delta: ${difference.toFixed(2)} / 255`);
    assert.ok(difference > 1, 'the same surface visibly changes finish without the UI divider');
    await expect(page.getByText('Visualización ilustrativa de los acabados.')).toBeVisible();
    const bounds = await split.boundingBox();
    assert.ok(bounds);
    const y = bounds.y + bounds.height * 0.52;
    await page.mouse.move(bounds.x + bounds.width * 0.75, y);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width * 0.55, y, { steps: 6 });
    await page.mouse.up();
    await expect(split).toHaveValue(/^(5[0-9]|60)$/);
    await screenshot(page, 'inspection');
    const remembered = await split.inputValue();
    await seek(page.locator('#tour'), 75);
    await expect(split).not.toBeInViewport();
    await seek(page.locator('#inspeccion'), 80);
    await expect(split).toHaveValue(remembered);
    await rendered(page);

    const lounge = page.locator('#espera');
    await lounge.scrollIntoViewIfNeeded();
    await expect(lounge.getByText('Espresso doble', { exact: true })).toBeVisible();
    await expect(lounge.getByText('$ 4.200', { exact: true })).toBeVisible();
    await expect(lounge.getByRole('link', { name: 'Ver la carta del bar' })).toHaveAttribute('href', new URL('bar/', origin).pathname);
    await expect.poll(() => lounge.locator('img').evaluateAll((images) => images.every((img) => img.complete && img.naturalWidth > 0)), { timeout: 12_000 }).toBe(true);
    await seek(lounge, 75);
    await screenshot(page, 'lounge');
    await seek(lounge.locator('.gg-lounge-editorial'), 220);
    await screenshot(page, 'lounge-menu');

    for (let i = 0; i < 2; i += 1) {
      await cta.click();
      await expect(page.locator('.gg-configurator')).toBeVisible();
      await expect(page.locator('[data-studio="home"]')).toHaveCount(0);
      await page.goBack();
      await page.evaluate(() => window.scrollTo(0, 0));
      await rendered(page);
      await expect(page.locator('[data-gg-sweep]')).not.toHaveAttribute('data-active', 'true');
      await page.getByRole('button', { name: 'Pausar giro' }).press('Enter');
      const returnFrame = await studioCanvas(page).screenshot();
      await page.waitForTimeout(420);
      // SwiftShader rasterization can vary by a few subpixels between frames.
      const revisitDelta = await frameDifference(page, returnFrame, await studioCanvas(page).screenshot());
      testContext.diagnostic(`Revisit ${i + 1} mean RGB delta: ${revisitDelta.toFixed(3)} / 255`);
      assert.ok(revisitDelta < 0.55, 'returning does not replay the initial reveal');
    }
  });
});

test('T3: Astro route exits release both studios without forcing WebGL context loss', async (t) => {
  const startup = (context) => context.addInitScript(() => {
    const contexts = new WeakMap();
    const records = [];
    Reflect.set(window, Symbol.for('gg:test-webgl-lifecycle'), records);
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      const gl = getContext.call(this, kind, ...args);
      const studio = this.closest('[data-studio]')?.getAttribute('data-studio');
      if (kind === 'webgl2' && gl && studio && !contexts.has(gl)) {
        const record = { studio, draws: 0, detachedDraws: 0, buffers: 0, programs: 0, forcedLosses: 0 };
        contexts.set(gl, record);
        records.push(record);
      }
      return gl;
    };
    const proto = WebGL2RenderingContext.prototype;
    for (const [method, counter] of [['drawElements', 'draws'], ['drawArrays', 'draws'], ['deleteBuffer', 'buffers'], ['deleteProgram', 'programs']]) {
      const call = proto[method];
      proto[method] = function (...args) {
        const record = contexts.get(this);
        if (record) {
          record[counter]++;
          if (counter === 'draws' && !this.canvas.isConnected) record.detachedDraws++;
        }
        return call.apply(this, args);
      };
    }
    const instrumented = new WeakSet();
    const getExtension = proto.getExtension;
    proto.getExtension = function (name) {
      const extension = getExtension.call(this, name);
      const record = contexts.get(this);
      if (record && name === 'WEBGL_lose_context' && extension && !instrumented.has(extension)) {
        instrumented.add(extension);
        const lose = extension.loseContext;
        extension.loseContext = function () {
          record.forcedLosses++;
          return lose.call(this);
        };
      }
      return extension;
    };
  });
  await visit(async (page) => {
    const counts = () => page.evaluate(() => Reflect.get(window, Symbol.for('gg:test-webgl-lifecycle')));
    await rendered(page);
    const [first] = await counts();
    await expect.poll(async () => (await counts())[0].draws).toBeGreaterThan(first.draws);
    const lounge = page.locator('#espera .gg-lounge-editorial');
    await seek(lounge, 220);
    await expect(lounge).toBeInViewport();
    await page.locator('[data-wm-hero]').getByRole('link', { name: 'Armá tu tratamiento', exact: true }).click();
    await expect(page.locator('.gg-configurator')).toBeVisible();
    await expect(page).toHaveURL(new URL('servicios/', origin).href);
    await expect(page.locator('[data-studio="home"]')).toHaveCount(0);
    const config = page.locator('[data-studio="configurator"]');
    await config.locator('.gg-studio-image').scrollIntoViewIfNeeded();
    await expect(config).toHaveAttribute('data-status', 'ready');
    await expect(page.locator('canvas')).toHaveCount(1);
    const [departedHome, services] = await counts();
    await page.goBack();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page).toHaveURL(new URL(origin).href);
    await rendered(page);
    const records = await counts();
    assert.deepEqual(records.map(({ studio }) => studio), ['home', 'configurator', 'home']);
    const [oldHome, oldServices, returned] = records;
    t.diagnostic(JSON.stringify({ home: [first, oldHome], services: [services, oldServices], returned }));
    assert.ok(returned.draws > 0, 'Back activates a new, rendering home canvas');
    assert.deepEqual(oldHome, departedHome, 'the outgoing home does not resume after Back');
    for (const [before, after] of [[first, oldHome], [services, oldServices]]) {
      assert.ok(before.draws > 0, `${before.studio} drew a real frame`);
      assert.ok(after.buffers > before.buffers, `${before.studio} releases GPU buffers on exit`);
      assert.ok(after.programs > before.programs, `${before.studio} releases shader programs on exit`);
      assert.equal(after.detachedDraws, 0, `${before.studio} never draws after detachment`);
      assert.equal(after.forcedLosses, 0, `${before.studio} does not synchronously force context loss on exit`);
    }
  }, { reducedMotion: 'no-preference' }, startup);
});

test('T4: reduced-motion recording steps keep the journey and inspector separate', async () => {
  await visit(async (page) => {
    await rendered(page);
    const heading = page.getByRole('heading', { name: tourTitle, exact: true });
    await seek(heading, 480);
    await expect(heading).toBeInViewport();
    await screenshot(page, 'recording-intro');
    const stops = ['Recepción', 'Lavado y protección', 'Revisión y entrega'].map((name) => page.locator('#tour').getByText(name, { exact: true }));
    const visited = new Set();
    await page.mouse.move(300, 510);
    for (const [index, delta] of [240, 240, 240, 180].entries()) {
      const scroll = await page.evaluate(() => window.scrollY);
      await page.mouse.wheel(0, delta);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scroll + delta);
      for (const stop of stops) {
        if (await stop.evaluate((el) => el.getBoundingClientRect().top > 75 && el.getBoundingClientRect().bottom < innerHeight)) visited.add(await stop.textContent());
      }
      await expect(page.getByRole('slider', { name: 'Posición de la luz' })).not.toBeInViewport();
      await screenshot(page, `recording-${index + 1}`);
    }
    assert.equal(visited.size, 3, `stops seen at recording offsets: ${[...visited].join(', ')}`);
    await page.getByRole('link', { name: 'Recorré el ritual' }).click();
    await expect(page).toHaveURL(/#tour$/);
    await expect(heading).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Pausar giro' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Los cristales', exact: true }).click();
    await expect(page).toHaveURL(/#cristales$/);
    await expect(page.getByRole('heading', { name: 'Los cristales', exact: true })).toBeInViewport();
    await expect(page.locator('canvas')).toHaveCount(1);
  }, { reducedMotion: 'reduce' });
});

test('T3: static ritual keeps the five beats without repeating the GT still', async () => {
  for (const [width, reducedMotion, fallback] of [[1152, 'reduce', false], [390, 'reduce', false], [390, 'no-preference', true]]) {
    await visit(async (page) => {
      if (fallback) await expect(page.locator('[data-studio="home"]')).toHaveAttribute('data-status', 'fallback');
      else await rendered(page);
      const tour = page.locator('#tour');
      await seek(tour, 80);
      await expect(tour.getByRole('navigation', { name: 'Escenas del recorrido' }).getByRole('link')).toHaveCount(5);
      await expect(tour.getByRole('heading', { level: 3 })).toHaveCount(3);
      await expect(tour.getByRole('heading', { level: 4 })).toHaveCount(5);
      const stillCopies = await tour.evaluate((section) => {
        const image = document.querySelector('.gg-studio-still');
        const file = image.getAttribute('src').split('/').at(-1);
        return [...section.querySelectorAll('*')].filter((element) => {
          const style = getComputedStyle(element);
          return style.visibility === 'visible' && style.display !== 'none' &&
            (style.backgroundImage.includes(file) || element.getAttribute('src')?.includes(file));
        }).length;
      });
      assert.ok(stillCopies <= 1, `${width}px ${fallback ? 'without WebGL' : 'reduced motion'}: ${stillCopies} GT stills in the tour`);
    }, { viewport: { width, height: 720 }, reducedMotion }, fallback ? withoutWebGL : undefined);
  }
});

test('T3: inspector uses the live paint frame from its entry into the viewport', async () => {
  for (const [width, reducedMotion] of [[1152, 'reduce'], [390, 'reduce'], [1152, 'no-preference']]) {
    await visit(async (page) => {
      await rendered(page);
      const frame = page.locator('.gg-inspector-frame');
      await seek(frame, 635);
      await expect(frame).toBeInViewport();
      await expect(page.getByText('Antes', { exact: true })).toBeInViewport();
      const sameFrame = () => frame.evaluate((frame) => {
        const a = frame.getBoundingClientRect();
        const b = document.querySelector('.gg-studio-canvas').getBoundingClientRect();
        return ['x', 'y', 'width', 'height'].every((key) => a[key] === b[key]);
      });
      await expect.poll(sameFrame, { message: `${width}px ${reducedMotion}: the inspector must not display labels over an empty frame` }).toBe(true);
      await expect(page.locator('canvas')).toHaveCount(1);
    }, { viewport: { width, height: 720 }, reducedMotion });
  }
});

test('T4: dedicated sizes, visible hero action and touch inspection', async () => {
  for (const [width, height] of [[320, 640], [390, 720], [768, 768], [1024, 720], [1440, 900], [1920, 900]]) {
    await visit(async (page) => {
      await rendered(page);
      const hero = page.locator('[data-wm-hero]');
      await expect(hero.getByRole('link', { name: 'Armá tu tratamiento' })).toBeInViewport({ ratio: 1 });
      await expect(hero.getByRole('link', { name: 'Estudio de pintura' })).toBeInViewport({ ratio: 1 });
      await expect(hero.getByRole('link', { name: 'Recorré el ritual' })).toBeInViewport({ ratio: 1 });
      await expect(page.evaluate(() => document.documentElement.scrollWidth)).resolves.toBe(width);
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      const { lines, titleBottom, nextTop } = await hero.evaluate((section) => {
        const title = section.querySelector('h1');
        const frame = document.querySelector('.gg-cover-frame').getBoundingClientRect();
        const range = document.createRange();
        const lines = [...title.children].flatMap((part) => {
          range.selectNodeContents(part);
          return Array.from(range.getClientRects(), ({ top, bottom, left, right }) => ({ top, bottom, left, right }));
        });
        const nextTop = matchMedia('(min-width: 56rem)').matches
          ? section.querySelector('.gg-cover-actions').getBoundingClientRect().top : frame.top;
        return { lines, titleBottom: title.getBoundingClientRect().bottom, nextTop };
      });
      assert.equal(lines.length, 2, `hero heading uses two lines at ${width}px`);
      assert.ok(lines.every(({ left, right, top, bottom }) => left >= 0 && right <= width && top >= 0 && bottom <= height),
        `hero heading is fully in view at ${width}px: ${JSON.stringify(lines)}`);
      assert.ok(titleBottom <= nextTop, `hero heading clears the following content at ${width}px`);
      await screenshot(page, `hero-${width}`);
      if (width === 390) {
        await page.getByRole('link', { name: 'Estudio de pintura' }).tap();
        await expect(page).toHaveURL(/#inspeccion$/);
        const light = page.getByRole('slider', { name: 'Posición de la luz' });
        await light.scrollIntoViewIfNeeded();
        const box = await light.boundingBox();
        assert.ok(box);
        await page.touchscreen.tap(box.x + box.width * 0.8, box.y + box.height / 2);
        assert.ok(Number(await light.inputValue()) > 60);
        const split = page.getByRole('slider', { name: 'Comparación de acabados' });
        await split.scrollIntoViewIfNeeded();
        const surface = await split.boundingBox();
        assert.ok(surface);
        const session = await page.context().newCDPSession(page);
        const touch = (fraction) => ({ x: surface.x + surface.width * fraction, y: surface.y + surface.height / 2 });
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch(0.5)] });
        for (const point of [0.57, 0.65, 0.78]) {
          await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [touch(point)] });
        }
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await session.detach();
        assert.ok(Number(await split.inputValue()) > 65, 'dragging on the surface adjusts the split');
        await screenshot(page, 'inspection-390');
        await page.getByRole('button', { name: 'Menú' }).tap();
        await expect(page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Servicios', exact: true })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-expanded', 'false');
        await seek(page.locator('#espera'), 75);
        await expect.poll(() => page.locator('#espera img').first().evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
        await screenshot(page, 'lounge-390');
      }
    }, { viewport: { width, height }, hasTouch: width < 768, reducedMotion: width === 390 ? 'reduce' : 'no-preference' });
  }
});

test('T4: a lost WebGL context recovers on the same single canvas', async () => {
  await visit(async (page) => {
    await rendered(page);
    await studioCanvas(page).evaluate((canvas) => {
      const context = canvas.getContext('webgl2');
      if (!context) throw new Error('Expected the real WebGL2 context');
      const extension = context.getExtension('WEBGL_lose_context');
      if (!extension) throw new Error('Expected WEBGL_lose_context in Chromium');
      canvas.addEventListener('webglcontextlost', () => {
        canvas.dataset.contextLost = 'true';
        setTimeout(() => extension.restoreContext(), 900);
      }, { once: true });
      extension.loseContext();
    });
    const scene = page.locator('[data-studio="home"]');
    await expect(scene).toHaveAttribute('data-status', 'fallback');
    await expect(page.locator('.gg-studio-still')).toHaveCSS('opacity', '1');
    await rendered(page);
    await expect(studioCanvas(page)).toHaveAttribute('data-context-lost', 'true');
  }, { reducedMotion: 'reduce' });
});

test('T4: visible no-WebGL still, usable navigation, and designed lounge image-error state', async () => {
  await visit(async (page) => {
    await expect(page.locator('[data-studio="home"]')).toHaveAttribute('data-status', 'fallback', { timeout: 12_000 });
    await expect.poll(() => page.locator('.gg-studio-still').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByText(/La vista 3D no está disponible/).first()).toBeVisible();
    await screenshot(page, 'fallback');
    await page.getByRole('link', { name: 'Estudio de pintura' }).click();
    await expect(page.locator('#inspeccion input:disabled')).toHaveCount(2);
    await expect(page.getByRole('slider', { name: 'Posición de la luz' })).toHaveCount(0);
    await expect(page.getByRole('slider', { name: 'Comparación de acabados' })).toHaveCount(0);
    await expect(page.getByText('La comparación en vivo requiere una vista 3D disponible.')).toBeVisible();
    await page.locator('#espera .gg-lounge-plate').scrollIntoViewIfNeeded();
    await expect(page.locator('#espera').getByText('Salón · imagen no disponible')).toBeVisible({ timeout: 12_000 });
    await expect(page.locator('#espera').getByRole('link', { name: 'Ver la carta del bar' })).toBeVisible();
  }, {}, async (context) => {
    await withoutWebGL(context);
    await context.route('https://images.unsplash.com/**', (route) => route.abort());
  });
});

async function withoutWebGL(context) {
  await context.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /^webgl/.test(kind) ? null : native.call(this, kind, ...args);
    };
  });
}
