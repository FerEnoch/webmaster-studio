import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const home = new URL(process.env.HYDRATION_TEST_URL ?? 'http://localhost:3031/');
const bar = new URL('bar/', home);
const coffeeUrl = new URL('#carta-cafe', bar);

async function observeRoutes() {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ignoreHTTPSErrors: true,
    });
    const submissions = [];
    await context.route('**/*', (route) => {
      const request = route.request();
      if (/whatsapp|^wa\.me$/i.test(new URL(request.url()).hostname) || !['GET', 'HEAD'].includes(request.method())) {
        submissions.push(request.url());
        return route.abort();
      }
      return route.continue();
    });
    const page = await context.newPage();
    const faults = [];
    page.on('pageerror', ({ message }) => faults.push(message));
    page.on('console', (message) => {
      const { url } = message.location();
      if (message.type() === 'error' && (!url || new URL(url).origin === home.origin)) faults.push(message.text());
    });
    const cdp = await context.newCDPSession(page);
    // Amplify the window between loading the island and React committing its first render.
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    assert.equal((await page.goto(home.href, { waitUntil: 'domcontentloaded' }))?.status(), 200);
    const preview = page.getByRole('link', { name: 'Ver la carta del bar' });
    await preview.click();
    await expect(page).toHaveURL(bar.href);
    const coffee = page.getByRole('tab', { name: 'Café', exact: true });
    await coffee.click();
    await expect(page).toHaveURL(coffeeUrl.href);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(coffee).toHaveAttribute('aria-selected', 'true');
    await page.evaluate(() => { window.hydrationProbe = { returnFromHome: false, visits: 0 }; });
    await page.evaluate((pathname) => {
      document.addEventListener('astro:after-swap', () => {
        if (location.pathname !== pathname) return;
        window.hydrationProbe.visits++;
        if (window.hydrationProbe.returnFromHome) {
          window.hydrationProbe.returnFromHome = false;
          history.back();
        }
      });
    }, home.pathname);

    const nav = page.getByRole('navigation', { name: 'Principal' });
    const start = nav.getByRole('link', { name: 'Inicio', exact: true });
    for (let i = 0; i < 12; i++) {
      const backAtSwap = i % 2 === 0;
      if (backAtSwap) await page.evaluate(() => { window.hydrationProbe.returnFromHome = true; });
      await start.click();
      await page.waitForFunction((visits) => window.hydrationProbe?.visits === visits, i + 1);
      if (!backAtSwap) {
        await expect(page).toHaveURL(home.href);
        await page.goBack();
      }
      await expect(page).toHaveURL(coffeeUrl.href);
      await expect(coffee).toHaveAttribute('aria-selected', 'true');
      assert.deepEqual(await page.evaluate(() => window.hydrationProbe), { returnFromHome: false, visits: i + 1 });
    }

    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.goForward();
    await expect(page).toHaveURL(home.href);
    await expect(start).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Detailing y café de especialidad');
    const booking = page.locator('#reserva');
    await expect(booking.locator('astro-island[component-url*="LavadoBooking"]:not([ssr])')).toBeAttached();
    await booking.locator('label:has(input[value="camioneta"])').click();
    await booking.getByRole('button', { name: 'Elegir el lavado', exact: true }).click();
    await expect(booking.getByText('Total del lavado', { exact: true })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(coffeeUrl.href);
    await expect(coffee).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Sin alcohol', exact: true }).click();
    await expect(page.getByRole('tabpanel').getByText('Tónica de la casa 0.0')).toBeVisible();
    assert.deepEqual(submissions, []);
    assert.deepEqual(faults, []);
  } finally {
    await browser.close();
  }
}

test('rapid Astro Back restores the bar after visiting home while React islands hydrate', { timeout: 60_000 }, observeRoutes);
