import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as hold } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log('Usage: node scripts/demo-videos/clicks-scroll.mjs [local demo URL ending in /]\nRecords the real demo (hero scroll, stock scroll + ficha click, financing click) and renders\nthe desktop scroll+clicks walkthrough with HyperFrames 0.9.98. Needs ffmpeg/ffprobe on PATH.');
  process.exit(0);
}
const base = new URL(args[0] ?? 'http://127.0.0.1:4321/demos/concesionario/');
if (args.length > 1 || !['http:', 'https:'].includes(base.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || !base.pathname.endsWith('/')) {
  throw new Error('Provide the local demo URL, ending in /. See --help.');
}

const viewport = { width: 1152, height: 720 };
const output = fileURLToPath(new URL('../../apps/wm-portfolio/public/media/', import.meta.url));
const work = await mkdtemp(join(process.env.TMPDIR ?? '/var/tmp', 'wm-clicks-tour-'));
const basename = 'concesionario-recorrido-clicks';
const CLOSE_SECONDS = 2.5;

// Composition device geometry (must match concesionario-clicks.html):
// device 1088px wide centered in 1152, bar ~55px, screen 1088x625, video cover.
const toComp = ({ x, y }) => ({
  x: Math.round(32 + (1088 / 1152) * x),
  y: Math.round(47.5 + (1088 / 1152) * y),
});

const ffmpeg = (...flags) => execFileSync('ffmpeg', [
  '-nostdin', '-hide_banner', '-loglevel', 'error', ...flags,
], { stdio: 'inherit' });
const hyperframes = (...flags) => execFileSync(process.env.HYPERFRAMES ?? 'hyperframes', flags, {
  stdio: 'inherit',
  env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' },
});
function inspectVideo(path) {
  return JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', path], { encoding: 'utf8' }));
}

async function goto(page, path) {
  const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' });
  if (!response?.ok) throw new Error(`Could not open the demo page: ${path}`);
}
async function showIsland(page, component, control) {
  await control.evaluate((node) => {
    const top = window.scrollY + node.getBoundingClientRect().top - 120;
    window.scrollTo({ top, behavior: 'instant' });
  });
  await page.locator(`astro-island[component-url*="${component}"]:not([ssr])`).waitFor({ state: 'attached' });
}
async function smoothScroll(page, distance, steps = 6) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, distance / steps);
    await hold(120);
  }
}
async function tapAt(page, locator, elapsed, from) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error('Tap target has no bounding box');
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const at = elapsed() - from;
  await page.mouse.move(point.x, point.y, { steps: 8 });
  await hold(250);
  return { at, ...toComp(point) };
}

async function record() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce', recordVideo: { dir: work, size: viewport } });
    try {
      const started = performance.now();
      const elapsed = () => (performance.now() - started) / 1000;
      const page = await context.newPage();
      page.setDefaultTimeout(8_000);
      page.setDefaultNavigationTimeout(12_000);
      const video = page.video();

      await goto(page, '');
      await expect(page.getByRole('heading', { level: 1 })).toContainText('buscando');
      const heroFilm = page.locator('[data-wm-hero] video').first();
      await expect.poll(() => heroFilm.evaluate((node) => node.readyState >= 2 && node.currentTime),
        { timeout: 20_000 }).toBeGreaterThan(0.4);
      const from = elapsed();
      await hold(800);
      await smoothScroll(page, 900);
      await hold(500);
      await smoothScroll(page, -900);
      await hold(400);
      const heroCta = page.getByRole('link', { name: 'Ver el stock', exact: true });
      const tap1 = await tapAt(page, heroCta, elapsed, from);
      await heroCta.click();
      const stockAt = elapsed() - from;

      await showIsland(page, 'StockFilters', page.getByRole('combobox', { name: 'Marca', exact: true }));
      await expect(page.getByText(/unidades coinciden/)).toBeVisible();
      const grid = page.locator('[data-stock-grid], .wm-stock-grid, main').first();
      await smoothScroll(page, 700);
      await hold(800);
      const poster = join(work, 'poster.png');
      await page.screenshot({ path: poster });
      const details = page.getByRole('link', { name: 'Ver la ficha', exact: true }).first();
      const tap2 = await tapAt(page, details, elapsed, from);
      await details.click();
      const detailAt = elapsed() - from;

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await smoothScroll(page, 600);
      await hold(600);
      await smoothScroll(page, -600);
      await hold(400);

      await goto(page, 'financiacion/');
      const term = page.getByRole('combobox', { name: 'Plazo', exact: true });
      await showIsland(page, 'CuotaCalculator', term);
      await expect(term).toHaveValue('36');
      const financeAt = elapsed() - from;
      const tap3 = await tapAt(page, term, elapsed, from);
      await term.selectOption('12');
      await expect(page.getByText(/30% de anticipo · 12 cuotas/)).toBeVisible();
      await hold(1500);
      await hold(Math.max(0, 13.4 - (elapsed() - from)) * 1000);
      const duration = elapsed() - from;
      return { footage: await video.path(), poster, from, duration, stockAt, detailAt, financeAt, tap1, tap2, tap3 };
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

async function prepareComposition(c) {
  const project = join(work, 'composition');
  const media = join(project, 'assets');
  await mkdir(media, { recursive: true });
  const input = join(media, 'recorrido.mp4');
  const total = Math.min(c.duration, 16);
  if (total < 13 || !(c.stockAt < c.detailAt && c.detailAt < c.financeAt && c.financeAt + 1.2 <= total - CLOSE_SECONDS)) {
    throw new Error(`Expected a 13–16s capture with ordered scenes; got ${c.duration.toFixed(2)}s`);
  }
  ffmpeg('-ss', c.from.toFixed(3), '-i', c.footage, '-t', total.toFixed(3), '-an',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', input);
  const length = Number(inspectVideo(input).format.duration);
  const t = (s) => Math.floor(s * 100) / 100;
  const cues = {
    LENGTH: t(length),
    HERO_LENGTH: t(c.stockAt),
    STOCK_AT: t(c.stockAt), STOCK_LENGTH: t(c.detailAt) - t(c.stockAt),
    DETAIL_AT: t(c.detailAt), DETAIL_LENGTH: t(c.financeAt) - t(c.detailAt),
    FINANCE_AT: t(c.financeAt), FINANCE_LENGTH: t(length) - CLOSE_SECONDS - t(c.financeAt),
    TAP1_AT: t(c.tap1.at), TAP1_X: c.tap1.x, TAP1_Y: c.tap1.y,
    TAP2_AT: t(c.tap2.at), TAP2_X: c.tap2.x, TAP2_Y: c.tap2.y,
    TAP3_AT: t(c.tap3.at), TAP3_X: c.tap3.x, TAP3_Y: c.tap3.y,
    CTA_AT: t(length) - CLOSE_SECONDS, CTA_LENGTH: CLOSE_SECONDS,
  };
  const template = await readFile(new URL('./hyperframes/concesionario-clicks.html', import.meta.url), 'utf8');
  const missing = [...template.matchAll(/@@([A-Z_0-9]+)@@/g)].map((m) => m[1]).filter((k) => cues[k] === undefined);
  if (missing.length) throw new Error(`Composition cues missing: ${missing.join(', ')}`);
  await writeFile(join(project, 'index.html'),
    template.replace(/@@([A-Z_0-9]+)@@/g, (_, key) => Number(cues[key]).toFixed(key.endsWith('_X') || key.endsWith('_Y') ? 0 : 2)));
  return project;
}

let finished = false;
try {
  const capture = await record();
  const project = await prepareComposition(capture);
  const clip = join(work, `${basename}.mp4`);
  const still = join(work, `${basename}.webp`);
  hyperframes('check', project, '--json');
  hyperframes('render', project, '--strict', '--no-best-effort', '--quality', 'standard', '--fps', '30', '-o', clip);
  const { streams, format } = inspectVideo(clip);
  const seconds = Number(format.duration);
  const [v] = streams;
  if (streams.length !== 1 || v.codec_name !== 'h264' || v.width !== viewport.width ||
      v.height !== viewport.height || !(seconds >= 10 && seconds <= 20)) {
    throw new Error('HyperFrames must produce a silent 1152×720 H.264 walkthrough of 10–20s');
  }
  ffmpeg('-i', capture.poster, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '83', still);
  const [cb0, sb] = (await Promise.all([stat(clip), stat(still)])).map(({ size }) => size);
  let cb = cb0;
  if (cb + sb > 2_000_000) {
    ffmpeg('-i', clip, '-c:v', 'libx264', '-crf', '23', '-preset', 'medium',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${clip}.small.mp4`);
    await copyFile(`${clip}.small.mp4`, clip);
    cb = (await stat(clip)).size;
  }
  if (cb + sb > 2_000_000) throw new Error(`Clip and poster exceed 2 MB (${cb + sb} B)`);
  await mkdir(output, { recursive: true });
  await copyFile(clip, join(output, `${basename}.mp4`));
  await copyFile(still, join(output, `${basename}.webp`));
  console.log(`HyperFrames clicks tour: ${seconds.toFixed(1)}s; MP4 ${cb} B; poster ${sb} B.`);
  finished = true;
} finally {
  if (finished) await rm(work, { recursive: true, force: true });
  else console.error(`Capture and render diagnostics: ${work}`);
}
