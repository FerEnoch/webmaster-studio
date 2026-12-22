import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const base = new URL(process.env.GG_APP_URL ?? 'http://localhost:3031/');
const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' };

async function openStudio(t, args, path, options = mobile) {
  const browser = await chromium.launch({ args });
  t.after(() => browser.close());
  const context = await browser.newContext(options);
  await context.route('**/*', (route) => {
    const { hostname } = new URL(route.request().url());
    const method = route.request().method();
    return hostname === 'wa.me' || hostname.endsWith('whatsapp.com') || !['GET', 'HEAD'].includes(method)
      ? route.abort() : route.continue();
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, [], `browser errors on ${path || '/'}`));
  const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' });
  assert.ok(response?.ok(), `served ${path}`);
  return { page, studio: page.locator('.gg-studio') };
}

async function expectStill(page, studio) {
  await expect(studio).toHaveAttribute('data-status', 'fallback');
  await expect(page.locator('canvas')).toHaveCount(0);
  const still = studio.locator('.gg-studio-still');
  await expect(still).toBeVisible();
  await expect.poll(() => still.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(studio.getByRole('status')).toContainText('La vista 3D no está disponible.');
}

test('Chromium with WebGL disabled shows the services fallback and transfers the live quote without browser errors', { timeout: 40_000 }, async (t) => {
  const { page, studio } = await openStudio(t, ['--disable-webgl'], 'servicios/');
  await expectStill(page, studio);
  const config = page.locator('.gg-configurator');
  await config.locator('label:has(input[value="camioneta"])').tap();
  await expect(config.locator('.gg-total dd')).toHaveText('$ 44.900');
  await expect(config.locator('.gg-deposit dd')).toHaveText('$ 9.000');
  await config.getByRole('link', { name: 'Seguir en la reserva' }).tap();
  await expect(page).toHaveURL(new URL('reservar/?vehiculo=camioneta&tratamiento=express', base).href);
  const booking = page.locator('#reserva');
  await expect(booking.locator('input[value="camioneta"]')).toBeChecked();
  await expect(booking.locator('aside')).toContainText('Gloss Signature');
  await expect(booking.locator('aside')).toContainText('$ 44.900');
  await expect(booking.locator('aside')).toContainText('$ 9.000');
});

test('home defers the offscreen WebGL attempt with WebGL disabled and falls back when visible', { timeout: 40_000 }, async (t) => {
  const { page, studio } = await openStudio(t, ['--disable-webgl'], '', { ...mobile, viewport: { width: 390, height: 165 } });
  await page.locator('astro-island[component-url*="Ritual"]:not([ssr])').waitFor({ state: 'attached' });
  const stage = studio.locator('.gg-studio-image');
  await expect(stage).not.toBeInViewport();
  await expect(studio).toHaveAttribute('data-status', 'loading');
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.setViewportSize(mobile.viewport);
  await expect(stage).toBeInViewport();
  await expectStill(page, studio);
  const hero = page.locator('[data-wm-hero]');
  await expect(hero.getByRole('heading', { level: 1 })).toContainText('Detailing y café de especialidad');
  await expect(hero.getByRole('link', { name: 'Armá tu tratamiento' })).toHaveAttribute('href', new URL('servicios/', base).pathname);
});

test('real WebGL keeps its transparent context, changes view, and recovers on the same canvas', { timeout: 40_000 }, async (t) => {
  const { page, studio } = await openStudio(t, ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'], 'servicios/');
  const canvas = studio.locator('canvas');
  await expect(studio).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('canvas')).toHaveCount(1);
  assert.deepEqual(await canvas.evaluate((element) => {
    const gl = element.getContext('webgl2');
    const options = gl.getContextAttributes();
    return [options.alpha, options.depth, options.premultipliedAlpha, options.preserveDrawingBuffer];
  }), [true, true, true, false]);
  const opening = await canvas.screenshot();
  const lateral = studio.getByRole('button', { name: 'Lateral', exact: true });
  await lateral.tap();
  await expect(lateral).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => opening.equals(await canvas.screenshot())).toBe(false);

  const original = await canvas.elementHandle();
  assert.ok(original);
  await original.evaluate((element) => {
    element.studioContextLoss = element.getContext('webgl2').getExtension('WEBGL_lose_context');
    element.studioContextLoss.loseContext();
  });
  await expect(studio).toHaveAttribute('data-status', 'fallback');
  await expect(page.locator('canvas')).toHaveCount(1);
  await original.evaluate((element) => element.studioContextLoss.restoreContext());
  await expect(studio).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('canvas')).toHaveCount(1);
  assert.equal(await original.evaluate((element) => element.isConnected && !element.getContext('webgl2').isContextLost()), true);
});
