import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as hold } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const given = args.filter((arg) => arg !== '--dry-run');
if (given.length === 1 && given[0] === '--help') {
  console.log(`Usage: node scripts/demo-videos/mobile-wall.mjs [--dry-run] [local demo URL ending in /]
Records the real demo on a phone viewport (home -> stock with a live filter ->
ficha with the test-drive turn) as ONE journey, then builds the three-phone
wall composition with HyperFrames 0.9.98. Each phone plays its beat of the same
capture via data-media-start, so the project is renderable as-is.

  --dry-run   Playwright capture + cue/dimension validation + "hyperframes
              check" only: no ffmpeg, no render. The renderable project and
              the raw capture stay in the work directory; run the same command
              without --dry-run on a machine with ffmpeg to record, render and
              publish, or just "hyperframes render" the prepared project.

Full mode needs ffmpeg (libx264, libwebp) and ffprobe on PATH, or their
absolute paths in HYPERFRAMES_FFMPEG_PATH / HYPERFRAMES_FFPROBE_PATH (the same
vars the HyperFrames CLI honors), plus TMPDIR=/var/tmp. Keep the preview
server running on the demo URL.`);
  process.exit(0);
}
const base = new URL(given[0] ?? 'http://127.0.0.1:4321/demos/concesionario/');
if (given.length > 1 || !['http:', 'https:'].includes(base.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || !base.pathname.endsWith('/')) {
  throw new Error('Provide the local demo URL, ending in /. See --help.');
}

const FRAME = { width: 1152, height: 720 };
const PHONE = { width: 390, height: 780 }; // 1:2, the same aspect as the wall screens.
const output = fileURLToPath(new URL('../../apps/wm-portfolio/public/media/', import.meta.url));
const work = await mkdtemp(join(process.env.TMPDIR ?? '/var/tmp', 'wm-wall-'));
const basename = 'concesionario-recorrido-wall';
// Beat budget (s), all measured on the wall clock of the live journey:
// home 3.1-4.1 (hero hold + scroll to the stock link + tap), stock 4.2-5.4
// (filter tap + counter + full grid pass + ficha tap), ficha 3.6-4.6 (cuota a
// la vista + ficha tecnica + turno tap + step 2). Close 2.7. Total 13-16.
const HERO_HOLD = 2100;
const TO_STOCK_SCROLL_SETTLE = 800;
const AFTER_STOCK_TAP = 900;
const STOCK_LAND_HOLD = 800;
const FILTER_SETTLE = 500;
const AFTER_FILTER_TAP = 400;
const CARD_HOLD = 700;
const TO_FICHA_SETTLE = 500;
const AFTER_FICHA_TAP = 900;
const FICHA_HEAD_HOLD = 1100;
const FICHA_TECH_HOLD = 850;
const FICHA_FORM_HOLD = 600;
const AFTER_TURNO_TAP = 1050;
const CLOSE_SECONDS = 2.7;
const TOTAL_MIN = 13;
const TOTAL_MAX = 16;
const RIP_LEN = 1.45; // press-ripple envelope: arrival lead + press + rings + exit.
const BUDGET_BYTES = 2_000_000;

const ffmpegPath = process.env.HYPERFRAMES_FFMPEG_PATH ?? 'ffmpeg';
const ffprobePath = process.env.HYPERFRAMES_FFPROBE_PATH ?? 'ffprobe';
const MISSING = (name) =>
  `${name} was not found at "${name === 'ffmpeg' ? ffmpegPath : ffprobePath}". Install FFmpeg ` +
  `(with libx264 and libwebp) and ffprobe on PATH, or set HYPERFRAMES_${name.toUpperCase()}_PATH ` +
  `to its absolute path. The raw capture and the renderable project stay in ${work}. See --help.`;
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

async function pngSize(path) {
  const buf = await readFile(path);
  if (buf.length < 24 || buf.toString('latin1', 1, 4) !== 'PNG') {
    throw new Error(`Expected a PNG poster: ${path}`);
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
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

// Marks are wall-clock seconds of the single live journey; each beat's clip
// seeks the raw capture to its start mark (data-media-start), so no ffmpeg is
// needed to build a renderable project.
async function record() {
  const browser = await chromium.launch();
  const marks = { presses: [] };
  try {
    const phone = await browser.newContext({
      viewport: PHONE, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
      recordVideo: { dir: work, size: PHONE },
    });
    try {
      const started = performance.now();
      const elapsed = () => (performance.now() - started) / 1000;
      const page = await phone.newPage();
      page.setDefaultTimeout(10_000);
      page.setDefaultNavigationTimeout(15_000);
      const video = page.video();
      // Clock calibration flash A: the only magenta frames in the capture,
      // burned at a known wall-clock moment before the journey starts.
      const flash = async (color) => {
        const at = elapsed();
        await page.evaluate((fill) => {
          const card = document.createElement('div');
          card.id = 'wm-clock-flash';
          card.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:${fill}`;
          document.body.appendChild(card);
        }, color);
        await hold(320);
        await page.evaluate(() => document.getElementById('wm-clock-flash')?.remove());
        return at;
      };
      marks.wA = await flash('#ff00ff');
      const tapMark = (x, y) => marks.presses.push({ x, y, at: elapsed() });
      const boxOf = async (locator) => {
        const box = await locator.boundingBox();
        if (!box) throw new Error('A tap target vanished before the tap.');
        return box;
      };

      // Beat 1: the real home on a phone viewport, then the real tap that
      // navigates to the stock.
      await goto(page, './');
      await waitForHero(page);
      await hold(400);
      marks.poster1 = join(work, 'poster-1.png');
      await page.screenshot({ path: marks.poster1 });
      marks.starts = [elapsed()];
      await hold(HERO_HOLD);
      const stockLink = page.getByRole('link', { name: 'Ver el stock', exact: true });
      await stockLink.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await hold(TO_STOCK_SCROLL_SETTLE);
      {
        const { x, y, width, height } = await boxOf(stockLink);
        await stockLink.click();
        await tapMark(x + width / 2, y + height / 2);
      }
      await hold(AFTER_STOCK_TAP);
      marks.ends = [elapsed()];

      // Beat 2: the unfiltered stock landing, a REAL price-filter tap (the
      // counter and the grid react live, never collapsing to one car), a
      // scroll through the remaining cards, then the real tap into the ficha.
      await page.locator('astro-island[component-url*="StockFilters"]:not([ssr])')
        .waitFor({ state: 'attached' });
      await expect(page.getByText('4 unidades coinciden')).toBeVisible();
      const photo = page.locator('astro-island article img').first();
      await expect.poll(() => photo.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
      marks.poster2 = join(work, 'poster-2.png');
      await page.screenshot({ path: marks.poster2 });
      marks.starts.push(elapsed());
      await hold(STOCK_LAND_HOLD);
      const slider = page.locator('astro-island aside input[type="range"]').first();
      await slider.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await hold(FILTER_SETTLE);
      {
        // A tap at this ratio keeps 3 of the 4 units on screen (the Ford
        // Expedition drops off): the filter visibly reacts while "varios
        // autos" still hold.
        const box = await boxOf(slider);
        const { min, max } = await slider.evaluate((el) => ({ min: Number(el.min), max: Number(el.max) }));
        const ratio = Math.min(0.9, Math.max(0.12, (19_500_000 - min) / (max - min)));
        const px = box.width * ratio;
        await slider.click({ position: { x: px, y: box.height / 2 } });
        tapMark(box.x + px, box.y + box.height / 2);
      }
      await expect(page.getByText('3 unidades coinciden')).toBeVisible();
      await hold(AFTER_FILTER_TAP);
      const cards = page.locator('astro-island article');
      for (const index of [1, 2]) {
        await cards.nth(index)
          .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await hold(CARD_HOLD);
      }
      const fichaLink = page.getByRole('link', { name: 'Ver la ficha' }).nth(2);
      await fichaLink.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await hold(TO_FICHA_SETTLE);
      {
        const { x, y, width, height } = await boxOf(fichaLink);
        await fichaLink.click();
        await tapMark(x + width / 2, y + height / 2);
      }
      await hold(AFTER_FICHA_TAP);
      marks.ends.push(elapsed());

      // Beat 3: the ficha with the cuota a la vista and the real booking.
      // The form is filled off-beat (trimmed away by the clip window), so the
      // on-camera tap lands the step-2 swap on its own.
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Tucson');
      await page.locator('astro-island[component-url*="TestDriveBooking"]:not([ssr])')
        .waitFor({ state: 'attached' });
      const heroShot = page.locator('article img').first();
      await expect.poll(() => heroShot.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
      await page.getByPlaceholder('Ana Gomez').scrollIntoViewIfNeeded();
      await page.getByPlaceholder('Ana Gomez').fill('Ana Gomez');
      await page.getByPlaceholder('11 1234 5678').fill('11 3456 7890');
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await hold(300);
      marks.poster3 = join(work, 'poster-3.png');
      await page.screenshot({ path: marks.poster3 });
      marks.starts.push(elapsed());
      await hold(FICHA_HEAD_HOLD);
      await page.locator('dl').first()
        .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await hold(FICHA_TECH_HOLD);
      const submit = page.getByRole('button', { name: 'El turno', exact: true });
      await submit.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await hold(FICHA_FORM_HOLD);
      {
        const { x, y, width, height } = await boxOf(submit);
        await submit.click();
        await tapMark(x + width / 2, y + height / 2);
      }
      await expect(page.getByText('2 · El turno')).toBeVisible();
      await hold(AFTER_TURNO_TAP);
      marks.ends.push(elapsed());
      // Clock calibration flash B: cyan, at a known moment after the journey.
      marks.wB = await flash('#00ffff');

      marks.footage = await video.path();
    } finally {
      // Flush the WebM recording before any encode.
      await phone.close();
    }
  } finally {
    await browser.close();
  }
  return marks;
}

// Playwright's WebM clock drifts a few percent off the wall clock, so every
// video-time cue must ride the VIDEO's own clock. During the capture the
// recorder flashes two full-screen color cards at known wall-clock moments
// (magenta right before the journey starts, cyan right after it ends). This
// step finds both flashes inside the raw WebM and solves the exact linear
// wall->video mapping, with no ffmpeg and no frame ambiguity: the flashes
// are the only frames of their color in the whole capture.
async function measureVideoClock(journey) {
  const name = journey.footage.split('/').pop();
  const probe = join(work, 'clock-probe.html');
  await writeFile(probe, `<!doctype html><video id="v" src="${name}" muted playsinline></video>`);
  // A loopback origin with Range support keeps the canvas untainted (file://
  // pages cannot be read back from a canvas) and lets Chrome stream the WebM.
  const types = { '.html': 'text/html', '.webm': 'video/webm', '.png': 'image/png' };
  const serve = createServer(async (req, res) => {
    try {
      const file = join(work, decodeURIComponent(req.url.split('?')[0].slice(1)));
      const { size } = await stat(file);
      const type = types[file.slice(file.lastIndexOf('.'))] ?? 'application/octet-stream';
      const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
      if (range) {
        const start = Number(range[1]);
        const end = range[2] ? Number(range[2]) : size - 1;
        res.writeHead(206, {
          'content-type': type,
          'content-range': `bytes ${start}-${end}/${size}`,
          'content-length': end - start + 1,
          'accept-ranges': 'bytes',
        });
        createReadStream(file, { start, end }).pipe(res);
      } else {
        res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes' });
        createReadStream(file).pipe(res);
      }
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  const listening = new Promise((resolve) => serve.listen(0, '127.0.0.1', resolve));
  await listening;
  const { port } = serve.address();
  // The system Chrome paints media frames in headless mode; Playwright's
  // bundled build draws them blank, which would defeat the flash search.
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome' });
  } catch {
    browser = await chromium.launch();
  }
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/clock-probe.html`);
    await page.waitForFunction(() => document.getElementById('v').duration > 0);
    const { duration, tA, tB } = await page.evaluate(async () => {
      const v = document.getElementById('v');
      const duration = v.duration;
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 48;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const seek = (t) => new Promise((resolve, reject) => {
        v.onseeked = () => resolve();
        v.onerror = () => reject(new Error('seek failed'));
        v.currentTime = Math.min(Math.max(t, 0.02), Math.max(0.02, duration - 0.02));
      });
      // A flash counts when a clear majority of sampled pixels match its
      // color; the 50ms step lands inside the ~320ms the card stays up.
      const flashAt = async (t, test) => {
        await seek(t);
        ctx.drawImage(v, 0, 0, 24, 48);
        const frame = ctx.getImageData(0, 0, 24, 48).data;
        let hits = 0;
        for (let i = 0; i < frame.length; i += 4) if (test(frame[i], frame[i + 1], frame[i + 2])) hits += 1;
        return hits > (frame.length / 4) * 0.6;
      };
      const magenta = (r, g, b) => r > 180 && g < 90 && b > 180;
      const cyan = (r, g, b) => r < 90 && g > 180 && b > 180;
      const findFlash = async (from, to, test) => {
        for (let t = from; t <= to; t += 0.05) {
          if (await flashAt(t, test)) return Number(t.toFixed(3));
        }
        return null;
      };
      const tA = await findFlash(0.05, Math.min(3, duration - 0.1), magenta);
      const tB = await findFlash(Math.max((tA ?? 0) + 1, duration - 4), duration - 0.05, cyan);
      return { duration: Number(duration.toFixed(3)), tA, tB };
    });
    const scale = (tB - tA) / (journey.wB - journey.wA);
    if (!(tA !== null && tB !== null && scale > 0.9 && scale < 1.1)) {
      throw new Error(`The clock calibration flashes were not found in the capture (magenta ${tA}s, cyan ${tB}s, scale ${scale}). The raw capture stays in ${work}.`);
    }
    return { duration, tA, tB, wA: journey.wA, wB: journey.wB, scale: Number(scale.toFixed(5)) };
  } finally {
    await browser.close();
    serve.close();
  }
}

// Cue math runs before any asset is written so a stalled capture fails fast.
function planCues({ starts, ends, presses }, clock) {
  const t = (seconds) => Math.floor(seconds * 100) / 100;
  // The exact wall->video mapping solved from the calibration flashes: every
  // video-time cue (clip seeks, tap moments) rides the video's own clock.
  const videoTime = (wall) => clock.tA + (wall - clock.wA) * clock.scale;
  const anchors = starts.map(videoTime);
  const spans = [0, 1, 2].map((i) => t(ends[i] - starts[i]));
  const [S1, S2] = spans;
  // The last clip must end inside the capture, whatever the recorder drift.
  const S3 = t(Math.min(spans[2], Math.max(2.2, clock.duration - anchors[2] - 0.06)));
  const allSpans = [S1, S2, S3];
  if (!(S1 >= 2.9 && S2 >= 3.9 && S3 >= 3.3)) {
    throw new Error(`A beat came up short; spans were ${allSpans.join('s / ')}s`);
  }
  const B2 = S1;
  const B3 = t(S1 + S2);
  const CTA_AT = t(S1 + S2 + S3);
  const LENGTH = t(CTA_AT + CLOSE_SECONDS);
  if (!(LENGTH >= TOTAL_MIN && LENGTH <= TOTAL_MAX)) {
    throw new Error(`Expected a ${TOTAL_MIN}-${TOTAL_MAX}s film; the journey measured ${LENGTH}s`);
  }
  // The taps ride the video's own clock so each ripple lands on the exact
  // frame where the real tap happened (taps 2 and 3 both live in the stock
  // beat: the price filter, then the ficha link).
  const beatStarts = [0, B2, B3];
  const ripBeats = [0, 1, 1, 2];
  const rips = presses.map((press, i) => {
    const beat = ripBeats[i];
    const pressVideo = videoTime(press.at);
    const pressAt = t(beatStarts[beat] + (pressVideo - anchors[beat]));
    const beatEnd = beatStarts[beat] + allSpans[beat];
    if (!(pressAt - 0.65 >= beatStarts[beat] && pressAt + 0.83 <= beatEnd)) {
      throw new Error(`Tap ${i + 1} does not fit its beat (press ${pressAt}s of [${beatStarts[beat]}, ${beatEnd.toFixed(2)}s])`);
    }
    return {
      X: t((press.x / PHONE.width) * 100),
      Y: t((press.y / PHONE.height) * 100),
      PRESS: pressAt,
      START: t(pressAt - 0.65),
      LEN: RIP_LEN,
    };
  });
  const cues = {
    LENGTH,
    S1_LEN: S1,
    B2_AT: B2,
    S2_LEN: S2,
    B3_AT: B3,
    S3_LEN: S3,
    CTA_AT,
    CTA_LEN: CLOSE_SECONDS,
    // Measured video-clock anchors the clips seek to (no trim pass needed).
    M1: t(anchors[0]),
    M2: t(anchors[1]),
    M3: t(anchors[2]),
    // The 01 label is on screen from frame 0 (it is part of the social
    // thumbnail, like lineage A's address pill); 02/03 pop in with their beats.
    L1_AT: 0,
    L1_LEN: t(B2 - 1.05),
    L2_AT: t(B2 + 0.55),
    L2_LEN: t(S2 - 1.15),
    L3_AT: t(B3 + 0.55),
    L3_LEN: t(S3 - 1.15),
  };
  for (const [i, rip] of rips.entries()) {
    for (const [key, value] of Object.entries(rip)) {
      cues[`R${i + 1}_${key}`] = value;
    }
  }
  if (cues.L1_AT < 0 ||
      Object.entries(cues).some(([key, value]) => key !== 'L1_AT' && !(value > 0))) {
    throw new Error(`Every cue window must be positive; got ${JSON.stringify(cues)}`);
  }
  return cues;
}

async function prepareProject(journey, cues) {
  const project = join(work, 'composition');
  const media = join(project, 'assets');
  await mkdir(media, { recursive: true });
  // The whole journey is one capture: each phone's clip seeks into it with
  // data-media-start, so the project is renderable without a trim pass.
  await copyFile(journey.footage, join(media, 'journey.webm'));
  for (const n of [1, 2, 3]) {
    const poster = journey[`poster${n}`];
    const size = await pngSize(poster);
    if (size.width !== PHONE.width || size.height !== PHONE.height) {
      throw new Error(`Poster ${n} must be ${PHONE.width}x${PHONE.height}; got ${size.width}x${size.height}`);
    }
    await copyFile(poster, join(media, `poster-${n}.png`));
  }
  const template = await readFile(new URL('./hyperframes/concesionario-wall.html', import.meta.url), 'utf8');
  await writeFile(join(project, 'index.html'),
    template.replace(/@@([A-Z0-9_]+)@@/g, (_, key) => cues[key].toFixed(2)));
  return project;
}

async function runCheck(project) {
  let report;
  try {
    report = JSON.parse(execFileSync(process.env.HYPERFRAMES ?? 'hyperframes',
      ['check', project, '--json'], {
        encoding: 'utf8',
        env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' },
      }));
  } catch (error) {
    if (typeof error.stdout === 'string' && error.stdout.trim().startsWith('{')) {
      report = JSON.parse(error.stdout);
    } else {
      throw error;
    }
  }
  const errors = report.errors ?? report.findings?.filter((f) => f.severity === 'error') ?? [];
  if ((Array.isArray(errors) ? errors.length : Number(errors) ?? 1) !== 0) {
    throw new Error(`hyperframes check reported errors: ${JSON.stringify(report).slice(0, 2000)}`);
  }
  return report;
}

let finished = false;
try {
  const journey = await record();
  const clock = await measureVideoClock(journey);
  const cues = planCues(journey, clock);
  const project = await prepareProject(journey, cues);
  console.log(`Cues: ${JSON.stringify(cues)}`);
  console.log(`Video clock: duration ${clock.duration}s; scale ${clock.scale}; anchors M1 ${cues.M1}s / M2 ${cues.M2}s / M3 ${cues.M3}s (wall ${journey.starts.join('s / ')}s).`);
  await runCheck(project);
  console.log('hyperframes check: 0 errors.');
  if (DRY_RUN) {
    // Keep everything: the raw capture and the renderable project are the
    // handoff for the machine with ffmpeg.
    console.log(`Dry run OK. Project (renderable as-is): ${project}`);
    console.log(`Raw capture: ${journey.footage}`);
    console.log(`Projected duration: ${cues.LENGTH.toFixed(2)}s of ${TOTAL_MIN}-${TOTAL_MAX}s.`);
    console.log(`Full render on a machine with ffmpeg:`);
    console.log(`  hyperframes render ${project} --strict --no-best-effort --quality standard --fps 30 -o ${basename}.mp4`);
    finished = true;
  } else {
    const clip = join(work, `${basename}.mp4`);
    const still = join(work, `${basename}.webp`);
    hyperframes('render', project, '--strict', '--no-best-effort', '--quality', 'standard',
      '--fps', '30', '-o', clip);
    const { streams, format } = inspectVideo(clip);
    const seconds = Number(format.duration);
    const [videoStream] = streams;
    if (streams.length !== 1 || videoStream.codec_name !== 'h264' ||
        videoStream.width !== FRAME.width || videoStream.height !== FRAME.height ||
        !(seconds >= TOTAL_MIN && seconds <= TOTAL_MAX)) {
      throw new Error(`HyperFrames must produce a silent ${TOTAL_MIN}-${TOTAL_MAX}s ${FRAME.width}x${FRAME.height} H.264 tour`);
    }
    ffmpeg('-i', journey.poster1, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '83', still);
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
    console.log(`HyperFrames mobile wall: ${seconds.toFixed(1)}s; MP4 ${clipBytes} B; poster ${stillBytes} B.`);
    finished = true;
  }
} finally {
  if (finished && !DRY_RUN) await rm(work, { recursive: true, force: true });
  else console.error(`Capture and project kept in: ${work}`);
}
