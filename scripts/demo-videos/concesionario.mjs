import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as hold } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log('Usage: node scripts/demo-videos/concesionario.mjs [local demo URL ending in /]\nRecords the real demo with Playwright and renders the walkthrough with HyperFrames 0.9.98.\nKeep ffmpeg and ffprobe on PATH. Set HYPERFRAMES to override the local CLI executable.');
  process.exit(0);
}
const base = new URL(args[0] ?? 'http://127.0.0.1:4321/demos/concesionario/');
if (args.length > 1 || !['http:', 'https:'].includes(base.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || !base.pathname.endsWith('/')) {
  throw new Error('Provide the local demo URL, ending in /. See --help.');
}

const viewport = { width: 1152, height: 720 };
const output = fileURLToPath(new URL('../../apps/wm-portfolio/public/media/', import.meta.url));
const work = await mkdtemp(join(tmpdir(), 'wm-dealership-tour-'));
const basename = 'concesionario-recorrido';
// The close card covers the last CLOSE_SECONDS of the film.
const CLOSE_SECONDS = 2.7;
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
  if (!response?.ok()) throw new Error(`Could not open the demo page: ${path}`);
}

async function showIsland(page, component, control) {
  // Astro's display:contents wrapper has no box to scroll into view.
  await control.evaluate((node) => {
    const top = window.scrollY + node.getBoundingClientRect().top - 120;
    window.scrollTo({ top, behavior: 'instant' });
  });
  await page.locator(`astro-island[component-url*="${component}"]:not([ssr])`).waitFor({ state: 'attached' });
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
      await goto(page, 'usados/');
      const brand = page.getByRole('combobox', { name: 'Marca', exact: true });
      const model = page.getByRole('combobox', { name: 'Modelo', exact: true });
      await showIsland(page, 'StockFilters', brand);
      await expect(brand).toBeEnabled();
      const from = elapsed();
      await hold(1300);
      await brand.selectOption('Volkswagen');
      await hold(600);
      await model.selectOption('Golf');
      await expect(page.getByText('1 unidad coincide')).toBeVisible();
      const details = page.getByRole('link', { name: 'Ver la ficha', exact: true });
      await hold(2300);

      await details.click();
      await expect(page.getByRole('heading', { level: 1, name: 'Golf 2021' })).toBeVisible();
      const photo = page.locator('.wm-ficha img').first();
      await expect.poll(() => photo.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
      const poster = join(work, 'poster.png');
      const detailAt = elapsed() - from;
      await page.screenshot({ path: poster });
      await hold(3500);

      await goto(page, 'financiacion/');
      const term = page.getByRole('combobox', { name: 'Plazo', exact: true });
      await showIsland(page, 'CuotaCalculator', term);
      await expect(term).toHaveValue('36');
      const financeAt = elapsed() - from;
      await hold(1500);
      await term.selectOption('12');
      await expect(page.getByText(/30% de anticipo · 12 cuotas/)).toBeVisible();
      await hold(3500);
      return { footage: await video.path(), poster, from, duration: elapsed() - from, detailAt, financeAt };
    } finally {
      await context.close(); // Flush the WebM recording before encoding.
    }
  } finally {
    await browser.close();
  }
}

async function prepareComposition({ footage, from, duration, detailAt, financeAt }) {
  const project = join(work, 'composition');
  const media = join(project, 'assets');
  await mkdir(media, { recursive: true });
  const input = join(media, 'recorrido.mp4');
  // The close card covers the final CLOSE_SECONDS, so trim a long capture to
  // keep the finished film inside 13–16s with the financing beat readable.
  const total = Math.min(duration, 16);
  if (total < 13 || !(detailAt < financeAt && financeAt + 1.7 <= total - CLOSE_SECONDS)) {
    throw new Error(`Expected a 13–16s capture with three ordered scenes and room for the close; got ${duration.toFixed(2)}s`);
  }
  ffmpeg('-ss', from.toFixed(3), '-i', footage, '-t', total.toFixed(3), '-an',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', input);

  const length = Number(inspectVideo(input).format.duration);
  if (length < 10 || length > 20 || !(detailAt < financeAt && financeAt < length)) {
    throw new Error(`Expected a 10–20s capture with three ordered scenes; got ${length}s`);
  }
  const t = (seconds) => Math.floor(seconds * 100) / 100;
  const cues = {
    LENGTH: t(length),
    DETAIL_AT: t(detailAt),
    DETAIL_LENGTH: t(financeAt) - t(detailAt),
    FINANCE_AT: t(financeAt),
    // The finance label cuts exactly when the close card lands on top.
    FINANCE_LENGTH: t(length) - CLOSE_SECONDS - t(financeAt),
    CTA_AT: t(length) - CLOSE_SECONDS,
    CTA_LENGTH: CLOSE_SECONDS,
  };
  const template = await readFile(new URL('./hyperframes/concesionario.html', import.meta.url), 'utf8');
  await writeFile(join(project, 'index.html'), template.replace(/@@([A-Z_]+)@@/g, (_, key) => cues[key].toFixed(2)));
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
  const [video] = streams;
  if (streams.length !== 1 || video.codec_name !== 'h264' || video.width !== viewport.width ||
      video.height !== viewport.height || !(seconds >= 10 && seconds <= 20)) {
    throw new Error('HyperFrames must produce a silent 1152×720 H.264 walkthrough of 10–20s');
  }
  ffmpeg('-i', capture.poster, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '83', still);
  const [clipBytes, stillBytes] = (await Promise.all([stat(clip), stat(still)])).map(({ size }) => size);
  if (clipBytes + stillBytes > 2_000_000) throw new Error(`Clip and poster exceed 2 MB (${clipBytes + stillBytes} B)`);
  await mkdir(output, { recursive: true });
  await copyFile(clip, join(output, `${basename}.mp4`));
  await copyFile(still, join(output, `${basename}.webp`));
  console.log(`HyperFrames dealership tour: ${seconds.toFixed(1)}s; MP4 ${clipBytes} B; poster ${stillBytes} B.`);
  finished = true;
} finally {
  if (finished) await rm(work, { recursive: true, force: true });
  else console.error(`Capture and render diagnostics: ${work}`);
}
