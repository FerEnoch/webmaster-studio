import { execFileSync } from 'node:child_process';
import { chmod, copyFile, mkdir, mkdtemp, open, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as hold } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';

/**
 * RECORDER COMPARTIDO de walkthroughs del catálogo (linaje del piloto
 * Concesionario). Una captura continua de la
 * demo real con Playwright (1152x720, reduced motion, Chrome del sistema),
 * una composición browser-stage (hyperframes/walkthrough-host.html) con los
 * rótulos de beat y los rips de cada tap real, y el gate completo de
 * HyperFrames + ffprobe.
 *
 * Cada demo aporta solo sus escenas y cues en scripts/demo-videos/<id>.mjs
 * (ver lavadero.mjs); este runner es dueño de captura, matemática de cues,
 * gate, encode y presupuesto de 2 MB. Una demo puede declarar en su config
 * un gate de film propio (filmRange, p. ej. el piloto lavadero 18-20 s),
 * acentos de motion-graphics (motion + cues ctx.motion) y calidad de
 * portada (posterQuality, default 83) sin que el resto de las demos
 * cambie un byte. Si el par excede 2 MB, reintenta acotado: CRF 23 y
 * luego CRF 26.
 *
 * Usage: node scripts/demo-videos/walkthrough.mjs [--dry-run] <demo-id> [URL local terminada en /]
 *   --dry-run: captura + cues + composición + `hyperframes check --strict`
 *              (0 errores). Deja el proyecto renderizable y la captura cruda
 *              en TMPDIR=/var/tmp; no renderiza.
 *   Modo completo (ffmpeg/ffprobe en PATH o HYPERFRAMES_FFMPEG_PATH /
 *   HYPERFRAMES_FFPROBE_PATH, las mismas vars que honra el CLI): check +
 *   render --strict --no-best-effort + validación ffprobe (H.264 mudo
 *   1152x720, 10-18 s o el filmRange de la demo, faststart) + poster webp +
 *   tope de 2 MB con un retry a CRF 23. Salida:
 *   apps/wm-portfolio/public/media/<id>-recorrido.mp4/.webp.
 */

// Registro de demos con walkthrough: cada entrada es
// scripts/demo-videos/<id>.mjs (config + captura). concesionario entró al
// runner compartido en el rollout S8–S11 con el basename de su slot
// (concesionario-recorrido-mix); su recorder standalone quedó como linaje.
const REGISTRY = ['concesionario', 'lavadero', 'estetica', 'universidad', 'inmobiliaria', 'arquitectura', 'locales-catalogo', 'lavadero-premium', 'inmobiliaria-premium', 'arquitectura-premium', 'tiendas-ecommerce'];

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(`Usage: node scripts/demo-videos/walkthrough.mjs [--dry-run] <demo-id> [URL local terminada en /]\nRecords the real demo with Playwright and renders the walkthrough with HyperFrames 0.9.98.\nRegistered demos: ${REGISTRY.join(', ')}. Needs the preview server running on the demo URL,\nffmpeg (libx264, libwebp) and ffprobe on PATH (or HYPERFRAMES_FFMPEG_PATH /\nHYPERFRAMES_FFPROBE_PATH) for the full mode, and system Chrome for real video frames.`);
  process.exit(0);
}
const DRY_RUN = args[0] === '--dry-run';
const positional = (DRY_RUN ? args.slice(1) : args);
const [demoId, urlArg] = positional;
if (positional.length < 1 || positional.length > 2 || !REGISTRY.includes(demoId)) {
  throw new Error(`Provide a registered demo id (${REGISTRY.join(', ')}) and optionally its local URL. See --help.`);
}
const demo = (await import(`./${demoId}.mjs`)).default;
if (demo.id !== demoId) throw new Error(`${demoId}.mjs exports id "${demo.id}"; it must match the registry id.`);

const base = new URL(urlArg ?? `http://127.0.0.1:4321/demos/${demoId}/`);
if (!['http:', 'https:'].includes(base.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || !base.pathname.endsWith('/')) {
  throw new Error('Provide the local demo URL, ending in /. See --help.');
}

const FRAME = { width: 1152, height: 720 };
// Gate de duración, S5 + S8: sin filmRange, cada demo sigue en 10-18 s
// exactamente como antes (el +2 s del S5 se reparte en las pausas de settle
// al llegar y en el reposo final del pase). Una demo piloto puede declarar
// su propio rango (lavadero: 18-20 s) sin relajar el gate de las demás.
const FILM_MIN = demo.filmRange?.[0] ?? 10;
const FILM_MAX = demo.filmRange?.[1] ?? 18;
// El cierre de cta-close tapa la cola de la captura (modelo del piloto): la
// demo define su hold final con holdUntil() para que el film cierre con el
// último beat a la vista, y el clip se recorta con un colchón para no pasar
// de FILM_MAX.
const CLOSE_SECONDS = demo.closeSeconds ?? 2.5;
const BUDGET_BYTES = 2_000_000;
const output = fileURLToPath(new URL('../../apps/wm-portfolio/public/media/', import.meta.url));
const work = await mkdtemp(join(process.env.TMPDIR ?? '/var/tmp', `wm-${demoId}-tour-`));
const basename = demo.basename;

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

// El render local de HyperFrames usa Puppeteer y rechaza un ~/.cache
// group-writable; si el entorno no trae un cache privado ni un Chrome
// explícito, proveemos uno estable y privado bajo TMPDIR y el Chrome del
// sistema (variables que el CLI documenta: HYPERFRAMES_CACHE_DIR / CHROME_PATH).
const hfCache = process.env.HYPERFRAMES_CACHE_DIR ??
  join(process.env.TMPDIR ?? '/var/tmp', 'hf-cache');
await mkdir(hfCache, { recursive: true });
await chmod(hfCache, 0o700);
const systemChrome = [
  process.env.CHROME_PATH,
  process.env.PUPPETEER_EXECUTABLE_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find((candidate) => candidate && existsSync(candidate));
const hyperframesEnv = () => ({
  ...process.env,
  HYPERFRAMES_NO_TELEMETRY: '1',
  HYPERFRAMES_CACHE_DIR: hfCache,
  ...(systemChrome ? { CHROME_PATH: systemChrome } : {}),
});
const hyperframes = (...flags) => execFileSync(process.env.HYPERFRAMES ?? 'hyperframes', flags, {
  stdio: 'inherit',
  env: hyperframesEnv(),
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

// Geometría del host (debe calzar con walkthrough-host.html): device 1088px
// centrado en 1152, mapeo de la captura al stage del composition.
const toComp = ({ x, y }) => ({
  x: Math.round(32 + (1088 / 1152) * x),
  y: Math.round(47.5 + (1088 / 1152) * y),
});

/**
 * Una sola captura continua de la sesión real. El módulo de la demo maneja
 * las escenas; el runner mide begin/mark/tap (cues en tiempo de película) y
 * devuelve el metraje crudo con su reloj.
 */
async function record() {
  let browser;
  try {
    // Chrome del sistema: el bundled de Playwright no pinta frames de video
    // en headless y los heroes de las demos son video real.
    browser = await chromium.launch({ channel: 'chrome' });
  } catch {
    browser = await chromium.launch();
    console.error('Warning: system Chrome not found; falling back to the bundled Chromium.');
  }
  const marks = [];
  const rips = [];
  const motions = [];
  let poster = null;
  let from = null;
  try {
    const context = await browser.newContext({
      viewport: FRAME, reducedMotion: 'reduce', recordVideo: { dir: work, size: FRAME },
    });
    try {
      const started = performance.now();
      const elapsed = () => (performance.now() - started) / 1000;
      const page = await context.newPage();
      page.setDefaultTimeout(10_000);
      page.setDefaultNavigationTimeout(15_000);
      const video = page.video();
      const ctx = {
        page, base, expect,
        goto: async (path) => {
          const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded' });
          if (!response?.ok()) throw new Error(`Could not open the demo page: ${path}`);
        },
        hold: (seconds) => hold(Math.max(0, seconds) * 1000),
        holdUntil: (seconds, floor = 0.5) => {
          if (from === null) throw new Error('holdUntil() was called before begin().');
          return hold(Math.max(floor, seconds - (elapsed() - from)) * 1000);
        },
        begin: () => {
          if (from !== null) throw new Error('begin() must be called once, when the first scene is ready to be on film.');
          from = elapsed();
        },
        mark: (label, { wow = false } = {}) => {
          if (from === null) throw new Error(`mark("${label}") was called before begin().`);
          marks.push({ at: elapsed() - from, label, wow });
        },
        // S10: cue de acento de motion-graphics; el diseño (posición,
        // tamaño, hold) lo declara la demo en su config `motion`.
        motion: (kind) => {
          if (from === null) throw new Error(`motion("${kind}") was called before begin().`);
          motions.push({ at: elapsed() - from, kind });
        },
        tap: async (locator) => {
          if (from === null) throw new Error('tap() was called before begin().');
          await locator.scrollIntoViewIfNeeded();
          const box = await locator.boundingBox();
          if (!box) throw new Error('Tap target has no bounding box.');
          const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
          await page.mouse.move(point.x, point.y, { steps: 8 });
          await hold(250);
          const at = elapsed() - from;
          rips.push({ at, ...toComp(point) });
          await locator.click();
          return { at };
        },
        poster: async () => {
          if (poster) throw new Error('poster() must be called once, at the representative frame.');
          poster = join(work, 'poster.png');
          await page.screenshot({ path: poster });
        },
        // S4 + S5: vuelo de rueda fluido y llegada legible. La duración es
        // proporcional a la distancia (≈2,2 px/ms, piso 320 ms, techo 1,3 s)
        // con easing senoidal ease-in-out (pendiente suave, sin picos de
        // velocidad) y deltas chicos (un tick cada ~40 ms), no más saltos
        // discretos de steps fijos; y settle de 600 ms tras la llegada para
        // que el ojo lea el destino antes del próximo gesto. Los movimientos
        // de transición (vueltas arriba, descensos por escena) pasan
        // { settle: 0 } y dosifican su propia pausa.
        smoothScroll: async (distance, { settle = 0.6 } = {}) => {
          const flight = Math.min(1300, Math.max(320, Math.abs(distance) / 2.2));
          const ticks = Math.max(6, Math.ceil(flight / 40));
          const ease = (t) => (1 - Math.cos(Math.PI * t)) / 2;
          let reached = 0;
          for (let tick = 1; tick <= ticks; tick += 1) {
            const at = Math.round(ease(tick / ticks) * distance);
            await page.mouse.wheel(0, at - reached);
            reached = at;
            await hold(40);
          }
          await hold(settle);
        },
        scrollOffsetOf: (locator, offset = 120) => locator.evaluate(
          (node, top) => Math.max(0, window.scrollY + node.getBoundingClientRect().top - top), offset),
      };
      await demo.capture(ctx);
      if (from === null) throw new Error(`${demo.id}: capture() never called begin().`);
      if (!marks.length) throw new Error(`${demo.id}: capture() never called mark().`);
      if (!poster) throw new Error(`${demo.id}: capture() never called poster().`);
      return { footage: await video.path(), poster, from, duration: elapsed() - from, marks, rips, motions };
    } finally {
      // Flush the WebM recording before encoding.
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

/**
 * Cue math antes de encodear: los beats tienen que quedar ordenados con holds
 * legibles y el cierre no le come el final al último beat.
 */
function planCapture(capture) {
  const timeline = `duration ${capture.duration.toFixed(2)}s, marks ${JSON.stringify(capture.marks.map((m) => ({ at: +m.at.toFixed(2), label: m.label })))}, taps ${JSON.stringify(capture.rips.map((r) => +r.at.toFixed(2)))}`;
  // Colchón del recorte: sin filmRange se conserva el colchón histórico
  // (techo - cierre - 0,1 s), idéntico al comportamiento previo; con
  // filmRange declarado el cierre ya vive dentro del film, así que el techo
  // del metraje útil es el techo del film menos el redondeo.
  const usableCap = demo.filmRange ? FILM_MAX - 0.1 : FILM_MAX - CLOSE_SECONDS - 0.1;
  const usable = Math.min(capture.duration, usableCap);
  if (!(usable >= FILM_MIN - CLOSE_SECONDS)) {
    throw new Error(`The capture is too short: ${usable.toFixed(2)}s usable of a ${capture.duration.toFixed(2)}s session; the film needs at least ${FILM_MIN - CLOSE_SECONDS}s before the close. Timeline: ${timeline}`);
  }
  const [first] = capture.marks;
  if (!(first.at >= -0.05 && first.at <= 0.05)) {
    throw new Error(`The first beat must be marked at the start of the film; it landed at ${first.at.toFixed(2)}s. Timeline: ${timeline}`);
  }
  for (let i = 1; i < capture.marks.length; i += 1) {
    const prev = capture.marks[i - 1].at;
    if (!(capture.marks[i].at > prev + 0.8)) {
      throw new Error(`Beats must be ordered with a readable hold: beat ${i + 1} landed at ${capture.marks[i].at.toFixed(2)}s, only ${(capture.marks[i].at - prev).toFixed(2)}s after beat ${i}. Timeline: ${timeline}`);
    }
  }
  const ctaAt = usable - CLOSE_SECONDS;
  const lastMark = capture.marks[capture.marks.length - 1].at;
  if (!(lastMark + 1.0 <= ctaAt)) {
    throw new Error(`The last beat has no readable hold before the close: ${lastMark.toFixed(2)}s + 1.0s > ${ctaAt.toFixed(2)}s. Timeline: ${timeline}`);
  }
  for (const rip of capture.rips) {
    // El rip completo (0,9 s) tiene que verse antes de que el cierre tape.
    if (!(rip.at >= 0.3) || !(rip.at + 0.9 <= ctaAt)) {
      throw new Error(`A tap cue fell outside the film: ${rip.at.toFixed(2)}s of a ${usable.toFixed(2)}s usable capture. Timeline: ${timeline}`);
    }
  }
  // S10: los cues de motion-graphics viven en el último beat, legibles
  // antes del cierre.
  for (const cue of capture.motions) {
    if (!(cue.at >= 0.3) || !(cue.at + 0.6 <= ctaAt)) {
      throw new Error(`A motion cue fell outside the film: ${cue.at.toFixed(2)}s of a ${usable.toFixed(2)}s usable capture. Timeline: ${timeline}`);
    }
  }
  return { usable, ctaAt };
}

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Recorta la captura al metraje usable, valida el clip y materializa el
 * proyecto HyperFrames desde el host compartido con los cues de la demo.
 */
async function prepareComposition(capture, plan) {
  const project = join(work, 'composition');
  const media = join(project, 'assets');
  await mkdir(media, { recursive: true });
  const input = join(media, 'recorrido.mp4');
  ffmpeg('-ss', capture.from.toFixed(3), '-i', capture.footage, '-t', plan.usable.toFixed(3), '-an',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', input);
  const info = inspectVideo(input);
  const [clip] = info.streams;
  const seconds = Number(info.format.duration);
  if (info.streams.length !== 1 || clip.codec_name !== 'h264' || clip.width !== FRAME.width ||
      clip.height !== FRAME.height || !(seconds >= FILM_MIN - CLOSE_SECONDS - 0.3)) {
    throw new Error(`The trimmed capture must be a silent ${FRAME.width}x${FRAME.height} H.264 clip; got ${JSON.stringify(info.streams.map(({ codec_name, width, height }) => ({ codec_name, width, height })))} ${seconds}s`);
  }
  // Duración probeada = ground truth de donde se cortan los cues.
  const t = (s) => Math.floor(s * 100) / 100;
  const LENGTH = t(seconds);
  const CTA_AT = t(LENGTH - CLOSE_SECONDS);
  // S7 anti-pisado: cada rótulo corta STEP_GAP antes del límite de su beat
  // (y el último, antes del cierre), así dos cues nunca conviven en pantalla;
  // el host suma la salida temprana del rótulo y el anclaje alternado.
  const STEP_GAP = 0.3;
  // S10+S7: cuando la demo emite cue de motion en el último beat, su rótulo
  // le cede el carril al acento (corta justo antes del cue); sin cues, la
  // ventana del último rótulo llega al cierre como siempre.
  const lastMarkAt = capture.marks[capture.marks.length - 1].at;
  const firstMotion = capture.motions.find((cue) => cue.at > lastMarkAt) ?? null;
  const steps = capture.marks.map((mark, index, all) => ({
    at: t(mark.at),
    length: t((index + 1 < all.length ? all[index + 1].at
      : (firstMotion ? firstMotion.at : CTA_AT)) - mark.at - STEP_GAP),
    label: mark.label,
    wow: mark.wow === true,
  }));
  if (steps.some((step) => !(step.length > 0))) {
    throw new Error(`Every beat needs a positive window; got ${JSON.stringify(steps)}`);
  }
  const stepsHtml = steps.map((step, index) => `
    <div id="step${index + 1}" class="clip feature${index % 2 === 1 ? ' feature--right' : ''}${step.wow ? ' feature--wow' : ''}" data-track-kind="graphics" data-start="${step.at.toFixed(2)}"
      data-duration="${step.length.toFixed(2)}" data-track-index="1">
      <span class="feature-label${step.wow ? ' feature-label--wow' : ''}"><span class="step">${String(index + 1).padStart(2, '0')}</span> ${escapeHtml(step.label)}</span>
    </div>`).join('');
  const ripsHtml = capture.rips.map((rip, index) => `
    <div id="rip${index + 1}" class="clip rip" data-start="${rip.at.toFixed(2)}" data-duration="0.9" data-track-index="2">
      <span class="rip-cursor" style="left:${rip.x}px;top:${rip.y}px"></span>
      <span class="rip-ring" style="left:${rip.x}px;top:${rip.y}px"></span>
      <span class="rip-ring" style="left:${rip.x}px;top:${rip.y}px"></span>
    </div>`).join('');
  // S10: fragmentos de motion-graphics — el sello de confirmación del
  // piloto (anillo + check + doble pulso + línea de sello), en la posición
  // estática que declaró la demo (coordenadas de captura, mismo mapeo que
  // los rips), en el carril de los rótulos que su cue despeja. Solo las
  // demos con config `motion` inyectan fragmentos; el resto no anima nada.
  const MOTION_SCALE = 1088 / 1152;
  const motionsHtml = capture.motions.map((cue, index, all) => {
    const design = demo.motion?.[cue.kind];
    if (!design) throw new Error(`${demo.id}: motion("${cue.kind}") has no design in the demo config.`);
    const end = Math.min(
      index + 1 < all.length ? all[index + 1].at : CTA_AT - 0.3,
      cue.at + (design.hold ?? 2.6),
    );
    if (!(end > cue.at + 0.6)) {
      throw new Error(`Every motion cue needs a positive window: ${cue.kind} at ${cue.at.toFixed(2)}s ends at ${end.toFixed(2)}s.`);
    }
    const point = toComp({ x: design.x, y: design.y });
    const size = Math.round(design.diameter * MOTION_SCALE);
    const badgeLeft = Math.round(point.x - size / 2);
    const badgeTop = Math.round(point.y - size / 2);
    const line = design.line ?? null;
    const lineWidth = line ? Math.round(line.length * MOTION_SCALE) : 0;
    const lineGap = line ? Math.round((line.gap ?? 18) * MOTION_SCALE) : 0;
    return `
    <div id="mg${index + 1}" class="clip mg" data-track-kind="graphics" data-start="${cue.at.toFixed(2)}"
      data-duration="${(end - cue.at).toFixed(2)}" data-track-index="1" aria-hidden="true">
      <svg class="mg-badge" viewBox="0 0 132 132" style="left:${badgeLeft}px;top:${badgeTop}px;width:${size}px;height:${size}px">
        <circle class="mg-ring" cx="66" cy="66" r="60" pathLength="100"/>
        <circle class="mg-pulse" cx="66" cy="66" r="60"/>
        <circle class="mg-pulse" cx="66" cy="66" r="60"/>
        <path class="mg-check" d="M42 68 L60 86 L92 50" pathLength="100"/>
      </svg>${line ? `
      <span class="mg-line" style="left:${Math.round(point.x - lineWidth / 2)}px;top:${point.y + size / 2 + lineGap}px;width:${lineWidth}px"></span>` : ''}
    </div>`;
  }).join('');
  const template = await readFile(new URL('./hyperframes/walkthrough-host.html', import.meta.url), 'utf8');
  const values = {
    COMPOSITION_ID: demo.compositionId,
    FILM_TITLE: demo.filmTitle,
    PILL: demo.pill,
    DEVICE_ARIA: demo.deviceAria,
    GROUND: demo.palette.ground, PANEL: demo.palette.panel, BAR: demo.palette.bar,
    SCREEN: demo.palette.screen, FG: demo.palette.fg, DIM: demo.palette.dim,
    ACCENT: demo.palette.accent, ACCENT_INK: demo.palette.accentInk,
    LENGTH: LENGTH.toFixed(2), CTA_AT: CTA_AT.toFixed(2), CTA_LENGTH: CLOSE_SECONDS.toFixed(2),
    STEPS_HTML: stepsHtml, RIPS_HTML: ripsHtml, MOTION_HTML: motionsHtml,
  };
  const missing = [...template.matchAll(/@@([A-Z_]+)@@/g)].map((m) => m[1]).filter((key) => values[key] === undefined);
  if (missing.length) throw new Error(`Composition cues missing: ${missing.join(', ')}`);
  await writeFile(join(project, 'index.html'),
    template.replace(/@@([A-Z_]+)@@/g, (_, key) => values[key]));
  console.log(`Cues: ${JSON.stringify({ LENGTH, CTA_AT, steps, rips: capture.rips, ...(capture.motions.length ? { motions: capture.motions } : {}) })}`);
  return { project, cues: { LENGTH, CTA_AT, CLOSE_SECONDS, steps } };
}

async function runCheck(project) {
  let report;
  try {
    report = JSON.parse(execFileSync(process.env.HYPERFRAMES ?? 'hyperframes',
      ['check', project, '--strict', '--json'], {
        encoding: 'utf8',
        env: hyperframesEnv(),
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
    throw new Error(`hyperframes check --strict reported errors: ${JSON.stringify(report).slice(0, 2000)}`);
  }
  return report;
}

/** Faststart real: el átomo moov debe llegar antes que el mdat. */
async function validateFaststart(path) {
  const handle = await open(path, 'r');
  try {
    const { size } = await handle.stat();
    const header = Buffer.alloc(16);
    let offset = 0;
    let seenMoov = false;
    while (offset + 8 <= size) {
      const { bytesRead } = await handle.read({ buffer: header, position: offset, length: 16 });
      if (bytesRead < 8) break;
      let atomSize = header.readUInt32BE(0);
      const type = header.toString('ascii', 4, 8);
      if (atomSize === 1) atomSize = Number(header.readBigUInt64BE(8));
      if (atomSize < 8 || offset + atomSize > size) break;
      if (type === 'moov') seenMoov = true;
      if (type === 'mdat') return seenMoov;
      offset += atomSize;
    }
    return false;
  } finally {
    await handle.close();
  }
}

async function validateDelivery(clip, still) {
  const { streams, format } = inspectVideo(clip);
  const [video] = streams;
  const seconds = Number(format.duration);
  if (streams.length !== 1 || video.codec_type !== 'video' || video.codec_name !== 'h264' ||
      video.pix_fmt !== 'yuv420p' || video.width !== FRAME.width || video.height !== FRAME.height ||
      !(seconds >= FILM_MIN && seconds <= FILM_MAX)) {
    throw new Error(`Expected one silent ${FILM_MIN}-${FILM_MAX}s ${FRAME.width}x${FRAME.height} H.264 yuv420p stream; got ${video?.codec_name}/${video?.pix_fmt}, ${seconds}s, ${streams.length} stream(s).`);
  }
  if (!(await validateFaststart(clip))) {
    throw new Error('The rendered MP4 is not faststart (expected moov before mdat).');
  }
  const { streams: images } = inspectVideo(still);
  const [image] = images;
  if (images.length !== 1 || image.codec_name !== 'webp' ||
      image.width !== FRAME.width || image.height !== FRAME.height) {
    throw new Error(`Expected a ${FRAME.width}x${FRAME.height} WebP poster.`);
  }
  return seconds;
}

let finished = false;
try {
  const capture = await record();
  const plan = planCapture(capture);
  const { project, cues } = await prepareComposition(capture, plan);
  await runCheck(project);
  console.log('hyperframes check --strict: 0 errors.');
  if (DRY_RUN) {
    // Deja todo: la captura cruda y el proyecto renderizable son el handoff.
    console.log(`Dry run OK. Project (renderable as-is): ${project}`);
    console.log(`Raw capture: ${capture.footage}`);
    console.log(`Projected film: ${cues.LENGTH.toFixed(2)}s total (the close covers the last ${cues.CLOSE_SECONDS}s) of ${FILM_MIN}-${FILM_MAX}s.`);
    console.log(`Full render:`);
    console.log(`  hyperframes render ${project} --strict --no-best-effort --quality standard --fps 30 -o ${basename}.mp4`);
    finished = true;
  } else {
    const clip = join(work, `${basename}.mp4`);
    const still = join(work, `${basename}.webp`);
    hyperframes('render', project, '--strict', '--no-best-effort', '--quality', 'standard',
      '--fps', '30', '-o', clip);
    // posterQuality por demo (default 83): los frames WebGL/foto densos
    // (inmobiliaria-premium) pesan ~180 KB a q83 y empujan el par fuera de
    // 2 MB; la portada se muestra reducida en la card, donde q60 no se nota.
    ffmpeg('-i', capture.poster, '-frames:v', '1', '-c:v', 'libwebp', '-quality',
      String(demo.posterQuality ?? 83), still);
    let [clipBytes, stillBytes] = (await Promise.all([stat(clip), stat(still)]))
      .map(({ size: fileBytes }) => fileBytes);
    if (clipBytes + stillBytes > BUDGET_BYTES) {
      // Un retry acotado a CRF 23 mantiene clip + poster dentro de 2 MB.
      hyperframes('render', project, '--strict', '--no-best-effort', '--crf', '23',
        '--fps', '30', '-o', clip);
      clipBytes = (await stat(clip)).size;
    }
    if (clipBytes + stillBytes > BUDGET_BYTES) {
      // Segundo retry acotado (rollout S8): las demos con foto/3D denso
      // (universidad, inmobiliaria-premium) escalan bitrate con la duración
      // del piloto; CRF 26 las devuelve al presupuesto sin tocar el gate.
      hyperframes('render', project, '--strict', '--no-best-effort', '--crf', '26',
        '--fps', '30', '-o', clip);
      clipBytes = (await stat(clip)).size;
    }
    if (clipBytes + stillBytes > BUDGET_BYTES) {
      throw new Error(`Clip and poster exceed 2 MB (${clipBytes + stillBytes} B)`);
    }
    // Validate the exact pair to be copied, including when CRF 23 replaces it.
    const seconds = await validateDelivery(clip, still);
    await mkdir(output, { recursive: true });
    await copyFile(clip, join(output, `${basename}.mp4`));
    await copyFile(still, join(output, `${basename}.webp`));
    console.log(`HyperFrames ${demoId} walkthrough: ${seconds.toFixed(1)}s; MP4 ${clipBytes} B; poster ${stillBytes} B.`);
    finished = true;
  }
} finally {
  if (finished && !DRY_RUN) await rm(work, { recursive: true, force: true });
  else console.error(`Capture and project kept in: ${work}`);
}
