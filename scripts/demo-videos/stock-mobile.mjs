import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as hold } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log('Usage: node scripts/demo-videos/stock-mobile.mjs [local demo URL ending in /]\nRecords the real demo (home hero, unfiltered stock, mobile hero) with Playwright and renders\nthe tour with HyperFrames 0.9.98. Needs ffmpeg (libx264, libwebp) and ffprobe on PATH, or\ntheir absolute paths in HYPERFRAMES_FFMPEG_PATH / HYPERFRAMES_FFPROBE_PATH (same vars the\nHyperFrames CLI honors). Keep the preview server running on the demo URL.');
  process.exit(0);
}
const base = new URL(args[0] ?? 'http://127.0.0.1:4321/demos/concesionario/');
if (args.length > 1 || !['http:', 'https:'].includes(base.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || !base.pathname.endsWith('/')) {
  throw new Error('Provide the local demo URL, ending in /. See --help.');
}

const DESKTOP = { width: 1152, height: 720 };
const MOBILE = { width: 390, height: 844 };
const output = fileURLToPath(new URL('../../apps/wm-portfolio/public/media/', import.meta.url));
const work = await mkdtemp(join(process.env.TMPDIR ?? '/var/tmp', 'wm-stock-tour-'));
const basename = 'concesionario-recorrido-stock';
// Beat budget (s): hero 2-3, stock 4-5 (plus the real navigation between hero
// and stock), mobile 3-4, close 2.5. The stock tail is the only elastic part.
const HERO_SECONDS = 2.9;
const STOCK_HOLD_BEFORE_SCROLL = 1.7;
const STOCK_HOLD_AFTER_SCROLL = 2.6;
const MOBILE_SECONDS = 3.4;
const CLOSE_SECONDS = 2.5;
const TOTAL_MIN = 13;
const TOTAL_MAX = 16;
const BUDGET_BYTES = 2_000_000;

const ffmpegPath = process.env.HYPERFRAMES_FFMPEG_PATH ?? 'ffmpeg';
const ffprobePath = process.env.HYPERFRAMES_FFPROBE_PATH ?? 'ffprobe';
const MISSING = (name) =>
  `${name} was not found at "${name === 'ffmpeg' ? ffmpegPath : ffprobePath}". Install FFmpeg ` +
  `(with libx264 and libwebp) and ffprobe on PATH, or set HYPERFRAMES_${name.toUpperCase()}_PATH ` +
  `to its absolute path. The raw captures and diagnostics stay in ${work}. See --help.`;
const ffmpeg = (...flags) => {
  try {
    execFileSync(ffmpegPath, ['-nostdin', '-hide_banner', '-loglevel', 'error', ...flags],
      { stdio: 'inherit' });
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(MISSING('ffmpeg'));
    throw error;
  }
};
const hyperframes = (...flags) => execFileSync(process.env.HYPERFRAMES ?? 'hyperframes', flags, {
  stdio: 'inherit',
  env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' },
});

function inspectVideo(path) {
  try {
    return JSON.parse(execFileSync(ffprobePath,
      ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', path], { encoding: 'utf8' }));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(MISSING('ffprobe'));
    throw error;
  }
}

async function goto(page, path) {
  const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' });
  if (!response?.ok()) throw new Error(`Could not open the demo page: ${path}`);
}

async function waitForHero(page) {
  // With reduced motion the line-mask titles land instantly; the wait that
  // matters is the background video actually rolling under the text.
  await expect(page.getByRole('heading', { level: 1 })).toContainText('buscando');
  const film = page.locator('[data-wm-hero] video').first();
  await expect.poll(() => film.evaluate((node) => node.readyState >= 2 && node.currentTime),
    { timeout: 20_000 }).toBeGreaterThan(0.4);
}

async function record() {
  const browser = await chromium.launch();
  const captures = {};
  try {
    const desktop = await browser.newContext({
      viewport: DESKTOP, reducedMotion: 'reduce', recordVideo: { dir: work, size: DESKTOP },
    });
    const phone = await browser.newContext({
      viewport: MOBILE, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
      recordVideo: { dir: work, size: MOBILE },
    });
    try {
      // Desktop beat: the real home hero, then the full stock. The stock is
      // never filtered down to one car: the counter reads every unit and one
      // scroll reveals the rest of the grid.
      {
        const started = performance.now();
        const elapsed = () => (performance.now() - started) / 1000;
        const page = await desktop.newPage();
        page.setDefaultTimeout(10_000);
        page.setDefaultNavigationTimeout(15_000);
        const video = page.video();
        await goto(page, './');
        await waitForHero(page);
        await hold(900);
        const from = elapsed();
        await hold(HERO_SECONDS * 1000);
        await page.getByRole('link', { name: 'Ver el stock', exact: true }).click();
        await page.locator('astro-island[component-url*="StockFilters"]:not([ssr])')
          .waitFor({ state: 'attached' });
        await expect(page.getByText('4 unidades coinciden')).toBeVisible();
        const photo = page.locator('astro-island article img').first();
        await expect.poll(() => photo.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
        const stockAt = elapsed() - from;
        const poster = join(work, 'poster.png');
        await page.screenshot({ path: poster });
        await hold(STOCK_HOLD_BEFORE_SCROLL * 1000);
        await page.evaluate(() => window.scrollTo({ top: 980, behavior: 'instant' }));
        await hold(STOCK_HOLD_AFTER_SCROLL * 1000);
        captures.desktop = { footage: await video.path(), poster, from, stockAt, end: elapsed() };
      }
      // Mobile beat: the same home on a narrow viewport, so the responsive
      // layout (mobile nav, stacked hero) is real footage, not a rescale.
      {
        const started = performance.now();
        const elapsed = () => (performance.now() - started) / 1000;
        const page = await phone.newPage();
        page.setDefaultTimeout(10_000);
        page.setDefaultNavigationTimeout(15_000);
        const video = page.video();
        await goto(page, './');
        await waitForHero(page);
        await hold(900);
        const from = elapsed();
        await hold(MOBILE_SECONDS * 1000);
        captures.mobile = { footage: await video.path(), from, end: elapsed() };
      }
    } finally {
      // Flush both WebM recordings before encoding.
      await desktop.close();
      await phone.close();
    }
  } finally {
    await browser.close();
  }
  return captures;
}

function planCues({ desktop, mobile }) {
  // Cue math runs before any encode so a stalled capture fails fast and the
  // trimmed tail never starves the stock beat.
  const desktopSpan = desktop.end - desktop.from;
  const mobileSpan = mobile.end - mobile.from;
  if (desktopSpan < HERO_SECONDS + 3 ||
      !(mobileSpan >= MOBILE_SECONDS - 0.4 && mobileSpan <= MOBILE_SECONDS + 0.8)) {
    throw new Error(`Expected a ~${(HERO_SECONDS + 4.5).toFixed(1)}s desktop capture and a ~${MOBILE_SECONDS}s mobile capture; got ${desktopSpan.toFixed(2)}s / ${mobileSpan.toFixed(2)}s`);
  }
  const mobileTarget = mobileSpan;
  const desktopTarget = Math.min(desktopSpan, TOTAL_MAX - CLOSE_SECONDS - mobileTarget);
  // A view-transition navigation lands the stock fast (a few hundred ms), so
  // the floor is hero + 0.15, not a full network round trip.
  if (!(desktop.stockAt > HERO_SECONDS + 0.15 && desktop.stockAt + 2.4 <= desktopTarget)) {
    throw new Error(`The stock beat landed at ${desktop.stockAt.toFixed(2)}s of a ${desktopTarget.toFixed(2)}s desktop capture; expected a readable hold after it`);
  }
  return { desktopTarget, mobileTarget, stockAt: desktop.stockAt };
}

async function prepareComposition(capture, plan) {
  const project = join(work, 'composition');
  const media = join(project, 'assets');
  await mkdir(media, { recursive: true });
  const desktopClip = join(media, 'hero-stock.mp4');
  const mobileClip = join(media, 'mobile.mp4');
  for (const [clip, beat, span] of [
    [desktopClip, capture.desktop, plan.desktopTarget],
    [mobileClip, capture.mobile, plan.mobileTarget],
  ]) {
    ffmpeg('-ss', beat.from.toFixed(3), '-i', beat.footage, '-t', span.toFixed(3), '-an',
      '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart', clip);
  }
  const [desktopInfo, mobileInfo] = [inspectVideo(desktopClip), inspectVideo(mobileClip)];
  const lengthOf = (info, viewport, what) => {
    const [video] = info.streams;
    const seconds = Number(info.format.duration);
    if (info.streams.length !== 1 || video.width !== viewport.width || video.height !== viewport.height ||
        !(seconds > 2)) {
      throw new Error(`The ${what} capture must encode to a silent ${viewport.width}x${viewport.height} clip; got ${JSON.stringify(info.streams.map(({ width, height }) => ({ width, height })))} ${seconds}s`);
    }
    return seconds;
  };
  // Probed durations are the ground truth the composition cues are cut from.
  const t = (seconds) => Math.floor(seconds * 100) / 100;
  const DESKTOP_END = t(lengthOf(desktopInfo, DESKTOP, 'desktop'));
  const MOBILE_LENGTH = t(lengthOf(mobileInfo, MOBILE, 'mobile'));
  const CTA_AT = t(DESKTOP_END + MOBILE_LENGTH);
  const STOCK_AT = t(plan.stockAt);
  const cues = {
    LENGTH: t(CTA_AT + CLOSE_SECONDS),
    DESKTOP_END,
    STOCK_AT,
    HERO_LABEL_LEN: t(STOCK_AT - 0.85),
    STOCK_LABEL_AT: t(STOCK_AT + 0.35),
    STOCK_LABEL_LEN: t(DESKTOP_END - (STOCK_AT + 0.35)),
    MOBILE_LENGTH,
    MOBILE_LABEL_AT: t(DESKTOP_END + 0.45),
    MOBILE_LABEL_LEN: t(CTA_AT - (DESKTOP_END + 0.45)),
    CTA_AT,
    CTA_LENGTH: CLOSE_SECONDS,
  };
  if (!(cues.LENGTH >= TOTAL_MIN && cues.LENGTH <= TOTAL_MAX) ||
      Object.values(cues).some((value) => !(value > 0))) {
    throw new Error(`Expected a ${TOTAL_MIN}-${TOTAL_MAX}s film with positive cue windows; got ${JSON.stringify(cues)}`);
  }
  const template = await readFile(new URL('./hyperframes/concesionario-stock.html', import.meta.url), 'utf8');
  await writeFile(join(project, 'index.html'),
    template.replace(/@@([A-Z_]+)@@/g, (_, key) => cues[key].toFixed(2)));
  console.log(`Cues: ${JSON.stringify(cues)}`);
  return project;
}

let finished = false;
try {
  const capture = await record();
  const plan = planCues(capture);
  const project = await prepareComposition(capture, plan);
  const clip = join(work, `${basename}.mp4`);
  const still = join(work, `${basename}.webp`);
  hyperframes('check', project, '--json');
  hyperframes('render', project, '--strict', '--no-best-effort', '--quality', 'standard',
    '--fps', '30', '-o', clip);
  const { streams, format } = inspectVideo(clip);
  const seconds = Number(format.duration);
  const [video] = streams;
  if (streams.length !== 1 || video.codec_name !== 'h264' || video.width !== DESKTOP.width ||
      video.height !== DESKTOP.height || !(seconds >= TOTAL_MIN && seconds <= TOTAL_MAX)) {
    throw new Error(`HyperFrames must produce a silent ${TOTAL_MIN}-${TOTAL_MAX}s ${DESKTOP.width}x${DESKTOP.height} H.264 tour`);
  }
  ffmpeg('-i', capture.desktop.poster, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '83', still);
  let [clipBytes, stillBytes] = (await Promise.all([stat(clip), stat(still)]))
    .map(({ size }) => size);
  if (clipBytes + stillBytes > BUDGET_BYTES) {
    // One bounded retry at a higher CRF keeps clip + poster inside 2 MB.
    hyperframes('render', project, '--strict', '--no-best-effort', '--crf', '23',
      '--fps', '30', '-o', clip);
    clipBytes = (await stat(clip)).size;
  }
  if (clipBytes + stillBytes > BUDGET_BYTES) {
    throw new Error(`Clip and poster exceed 2 MB (${clipBytes + stillBytes} B)`);
  }
  await mkdir(output, { recursive: true });
  await copyFile(clip, join(output, `${basename}.mp4`));
  await copyFile(still, join(output, `${basename}.webp`));
  console.log(`HyperFrames stock tour: ${seconds.toFixed(1)}s; MP4 ${clipBytes} B; poster ${stillBytes} B.`);
  finished = true;
} finally {
  if (finished) await rm(work, { recursive: true, force: true });
  else console.error(`Capture and render diagnostics: ${work}`);
}
