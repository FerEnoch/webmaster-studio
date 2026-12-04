/**
 * LAVADERO · preparación del piloto S8-S11 (T7) — checks deterministas SIN
 * navegador, SIN captura y SIN video: un ctx de recorder falso corre la
 * captura de `lavadero.mjs` contra una geometría fixture del sitio real y
 * un reloj virtual que replica la matemática de `walkthrough.mjs`
 * (flight = min(1300, max(320, px/2.2)) + settle; tap = 250 ms de posa),
 * y los fixtures del host compartido se leen como texto.
 *
 * Lo que se asserting acá es el comportamiento observable del guión y de la
 * composición, no storage interno:
 *   - S8  film en 18-20 s (objetivo ~19,7) solo para el piloto (filmRange).
 *   - S9  precios y café con hold legible; cada acción de la reserva con su
 *         beat; el ticket descansa encuadrado antes del cierre.
 *   - S11 cero movimiento de scroll hacia arriba (explícito o implícito) y
 *         cortes de ruta en vez de volver al header.
 *   - S10 un único acento de motion-graphics de confirmación, con layout
 *         estático fuera del ticket, dentro del último beat.
 *
 * Runner: node --test scripts/demo-videos/lavadero.test.mjs
 * Limitación honesta: este archivo no puede reproducir ni el render de
 * HyperFrames ni los costos reales de navegación/tipeo/screenshot; esos
 * restan verificados en la fase de captura (T8). La geometría fixture
 * refleja el layout documentado del sitio (columna de reserva a la
 * izquierda, ticket max-w-sm centrado en ella, aside a la derecha).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import demo from './lavadero.mjs';

const VIEWPORT = { width: 1152, height: 720 };
// Franja visible de la captura tras el recorte del composition stage
// (device 1088 alto 680 sobre pantalla 626,6: se recortan ~28,5 px arriba
// y abajo). Fuera de [28.5, 691.5] el frame no se ve en el video.
const VISIBLE = { top: 28.5, bottom: 691.5 };

/** Flight del recorder compartido (walkthrough.mjs), copiado a propósito. */
const flightMs = (distance) => Math.min(1300, Math.max(320, Math.abs(distance) / 2.2));

/**
 * Geometría fixture: docTop/height por locator, por ruta. Elegida para
 * reflejar el layout real documentado de la demo (ver cabecera). Los
 * elementos del header se modelan como chrome fijo (tappable siempre),
 * como haría Playwright revelándolo.
 */
const GEOMETRY = {
  'servicios/': {
    'heading:level=1': { docTop: 90, height: 130 },
    'heading:El precio depende del tamaño, no del humo': { docTop: 280, height: 70 },
    'heading:Elegí el lavado según el estado del auto': { docTop: 1400, height: 70 },
    'text:Brillo Premium': { docTop: 1500, height: 40 },
  },
  'bar/': {
    'heading:level=1': { docTop: 90, height: 130 },
    'text:Espresso doble': { docTop: 1800, height: 40 },
  },
  'reservar/': {
    'heading:level=1': { docTop: 90, height: 130 },
    'css:astro-island[component-url*="LavadoBooking"]:not([ssr])': { docTop: 1450, height: 1600 },
    'text:Camioneta o SUV': { docTop: 1900, height: 180 },
    'text:Nivel de lavado': { docTop: 1980, height: 30 },
    'text:Total del lavado': { docTop: 2380, height: 70 },
    'text:Elegí el turno': { docTop: 1980, height: 30 },
    'text:Reservado (demo)': { docTop: 1930, height: 30 },
    'button:Elegir el lavado': { docTop: 2320, height: 56 },
    'button:Elegir el turno': { docTop: 2430, height: 56 },
    'button:/Martes 21 11:30/': { docTop: 2060, height: 64 },
    'placeholder:Ana Gomez': { docTop: 2200, height: 52 },
    'placeholder:11 1234 5678': { docTop: 2260, height: 52 },
    'placeholder:AB 123 CD': { docTop: 2320, height: 52 },
    'button:Confirmar y ver mi pase': { docTop: 2560, height: 56 },
    'css:.wm-ticket': { docTop: 2010, height: 644, left: 147, width: 384 },
    'css:.wm-ticket :: text:Tu pase': { docTop: 2060, height: 40 },
  },
};

// Chrome fijo: el header real se auto-oculta al bajar y vuelve al subir;
// el guión del piloto nunca lo toca (cortes de ruta), así que acá basta
// modelarlo como fijo para que el guión VIEJO también corra y su transcripción
// se pueda comparar (su rebote queda evidenciado por los scrolls negativos).
const FIXED_CHROME = {
  'css:[data-wm-header]': { fixed: true, viewportTop: 24, height: 40 },
  'css:[data-wm-header] :: link:Bar': { fixed: true, viewportTop: 24, height: 40, navigate: 'bar/' },
  'css:[data-wm-header] :: link:Reservar': { fixed: true, viewportTop: 24, height: 40, navigate: 'reservar/' },
};

const locatorKey = (role, options = {}) =>
  `${role}:${'name' in options ? String(options.name) : `level=${options.level ?? ''}`}`;

/**
 * Recorder falso: implementa el contrato de capture(ctx) documentado en
 * lavadero.mjs con reloj virtual y scroll real acumulado. Regla de
 * estrictitud: todo locator debe existir en la geometría de su ruta, y
 * todo tap/tipeo debe quedar a la vista tras el scroll mínimo nativo
// (modelado igual que Playwright) — si el guión depende de un salto
// implícito hacia ARRIBA, la transcripción lo delata.
 */
function makeFakeRecorder() {
  const state = {
    route: null,
    scrollY: 0,
    from: null,
    elapsedMs: 0,
    transcript: {
      gotos: [], marks: [], motions: [], taps: [], scrolls: [], implicitScrolls: [],
      holds: [], typings: [], posters: [], expects: [],
    },
  };
  const filmSeconds = () => (state.elapsedMs - state.from) / 1000;

  const geometryFor = (key) => {
    const table = { ...FIXED_CHROME, ...GEOMETRY[state.route] };
    const rect = table[key];
    if (!rect) {
      throw new Error(`unmodeled locator on ${state.route}: ${key}`);
    }
    return rect;
  };

  const makeLocator = (key) => {
    const rect = () => geometryFor(key);
    const viewportTop = () => (rect().fixed ? rect().viewportTop : rect().docTop - state.scrollY);
    const ensureVisible = () => {
      const r = rect();
      if (r.fixed) return;
      const top = r.docTop - state.scrollY;
      const below = top + r.height - VIEWPORT.height;
      const above = -top;
      if (below > 0) {
        state.scrollY += below;
        state.transcript.implicitScrolls.push({ at: filmSeconds(), distance: below, key, route: state.route });
      } else if (above > 0) {
        state.scrollY -= above;
        state.transcript.implicitScrolls.push({ at: filmSeconds(), distance: -above, key, route: state.route });
      }
    };
    return {
      key,
      rect,
      waitFor: async () => { rect(); },
      scrollIntoViewIfNeeded: async () => { ensureVisible(); },
      boundingBox: async () => ({ x: 400, y: viewportTop(), width: 120, height: rect().height }),
      click: async () => { rect(); },
      pressSequentially: async (text, { delay = 0 } = {}) => {
        ensureVisible();
        state.elapsedMs += text.length * delay;
        state.transcript.typings.push({ at: filmSeconds(), text, delay, key, route: state.route });
      },
      getByText: (text, options = {}) => makeLocator(`${key} :: text:${text}`),
      getByRole: (role, options = {}) => makeLocator(`${key} :: ${locatorKey(role, options)}`),
    };
  };

  const page = {
    locator: (selector) => makeLocator(`css:${selector}`),
    getByRole: (role, options = {}) => makeLocator(locatorKey(role, options)),
    getByText: (text, options = {}) => makeLocator(`text:${text}`),
    getByPlaceholder: (text) => makeLocator(`placeholder:${text}`),
    evaluate: async (fn) => fn(),
  };
  globalThis.window = { get scrollY() { return state.scrollY; } };

  const expect = (locator) => ({
    toContainText: async (text) => {
      locator.rect();
      state.transcript.expects.push({ method: 'toContainText', key: locator.key, text, route: state.route });
    },
    toBeVisible: async () => {
      locator.rect();
      state.transcript.expects.push({ method: 'toBeVisible', key: locator.key, route: state.route });
    },
  });

  const ctx = {
    page,
    expect,
    goto: async (path) => {
      state.route = path;
      state.scrollY = 0;
      state.transcript.gotos.push({ path, at: state.from === null ? null : filmSeconds() });
    },
    hold: async (seconds) => {
      state.elapsedMs += Math.max(0, seconds) * 1000;
      state.transcript.holds.push({ at: filmSeconds(), seconds, route: state.route });
    },
    holdUntil: async (seconds, floor = 0.5) => {
      if (state.from === null) throw new Error('holdUntil() was called before begin().');
      const remain = Math.max(floor, seconds - filmSeconds());
      state.elapsedMs += remain * 1000;
      state.transcript.holds.push({ at: filmSeconds(), seconds: remain, holdUntil: seconds, route: state.route });
    },
    begin: () => {
      if (state.from !== null) throw new Error('begin() must be called once.');
      state.from = state.elapsedMs;
    },
    mark: (label, { wow = false } = {}) => {
      if (state.from === null) throw new Error(`mark("${label}") was called before begin().`);
      state.transcript.marks.push({ at: filmSeconds(), label, wow });
    },
    motion: (kind) => {
      if (state.from === null) throw new Error(`motion("${kind}") was called before begin().`);
      state.transcript.motions.push({ at: filmSeconds(), kind });
    },
    tap: async (locator) => {
      if (state.from === null) throw new Error('tap() was called before begin().');
      const r = locator.rect();
      locator.scrollIntoViewIfNeeded();
      state.elapsedMs += 250;
      state.transcript.taps.push({ at: filmSeconds(), key: locator.key, route: state.route });
      if (r.navigate) {
        state.route = r.navigate;
        state.scrollY = 0;
      }
    },
    poster: async () => {
      state.transcript.posters.push({ at: filmSeconds(), route: state.route });
    },
    smoothScroll: async (distance, { settle = 0.6 } = {}) => {
      state.elapsedMs += flightMs(distance) + settle * 1000;
      state.scrollY += distance;
      state.transcript.scrolls.push({ at: filmSeconds(), distance, settle, route: state.route, scrollYAfter: state.scrollY });
    },
    // La fórmula real (scrollY + rect.top - offset, con rect.top relativo al
    // viewport) se reduce a docTop - offset; se replica ese resultado.
    scrollOffsetOf: async (locator, offset = 120) => {
      const r = locator.rect();
      if (r.fixed) throw new Error(`scrollOffsetOf() on fixed chrome: ${locator.key}`);
      return Math.max(0, r.docTop - offset);
    },
  };

  return { ctx, state };
}

let runMemo = null;
async function runCapture() {
  if (!runMemo) {
    const { ctx, state } = makeFakeRecorder();
    let error = null;
    try {
      await demo.capture(ctx);
    } catch (caught) {
      error = caught;
    }
    runMemo = {
      error,
      transcript: state.transcript,
      duration: state.from === null ? 0 : (state.elapsedMs - state.from) / 1000,
      routes: state.transcript.gotos.map((g) => g.path),
    };
    delete globalThis.window;
  }
  return runMemo;
}

const CLOSE = demo.closeSeconds ?? 2.5;
const ctaAtOf = (usable) => usable - CLOSE;

test('la captura corre completa sobre el recorder falso y conserva los rótulos S7', async () => {
  const { error, transcript } = await runCapture();
  assert.equal(error, null, `capture() threw: ${error?.message}`);
  assert.equal(transcript.marks.length, 3);
  assert.deepEqual(
    transcript.marks.map((m) => m.label),
    ['Consultá servicios y precios', 'Explorá la carta del bar', 'Probá la reserva simulada'],
  );
  assert.equal(transcript.posters.length, 1);
  // El poster sale del frame de precios (servicios), no de un frame negro.
  assert.equal(transcript.posters[0].route, 'servicios/');
});

test('S8: el film del piloto cae en 18-20 s (~19,7) y solo el piloto declara filmRange', async () => {
  const { duration, transcript } = await runCapture();
  assert.deepEqual(demo.filmRange, [18, 20], 'filmRange del piloto');
  // Techo de metraje útil que aplica el recorder con filmRange declarado.
  const usableCap = demo.filmRange[1] - 0.1;
  const usable = Math.min(duration, usableCap);
  assert.ok(duration >= 19.5 && duration <= 19.9,
    `duración de captura ${duration.toFixed(2)}s fuera del objetivo ~19,7`);
  assert.ok(usable >= 18 && usable <= 20, `film proyectado ${usable.toFixed(2)}s fuera de 18-20`);
  const ctaAt = ctaAtOf(usable);
  // El último rótulo tiene hold legible antes del cierre (gate del runner).
  const lastMark = transcript.marks[transcript.marks.length - 1];
  assert.ok(lastMark.at + 1.0 <= ctaAt,
    ` último rótulo ${lastMark.at.toFixed(2)}s + 1,0 > cierre ${ctaAt.toFixed(2)}s`);
});

test('S8: el colchón del final absorbe la sobrecarga real de la sesión', async () => {
  const { duration, transcript } = await runCapture();
  const usable = Math.min(duration, demo.filmRange[1] - 0.1);
  const ctaAt = ctaAtOf(usable);
  const lastAction = transcript.scrolls[transcript.scrolls.length - 1];
  const allowance = ctaAt - lastAction.at;
  // Las cargas reales (2 navegaciones, tipeo por tecla, screenshot, expects)
  // suman ~3,5-5 s por encima del reloj virtual; el colchón deja ≥1,2 s de
  // ticket en reposo incluso en el peor caso.
  assert.ok(allowance >= 4.0 && allowance <= 6.5,
    `colchón ${allowance.toFixed(2)}s fuera del rango diseñado 4,0-6,5`);
});

test('S9: precios y café se sostienen legibles antes de moverse', async () => {
  const { transcript } = await runCapture();
  const holdAfter = (predicate) => {
    const index = transcript.holds.findIndex(predicate);
    return index === -1 ? null : transcript.holds[index].seconds;
  };
  const levelsScroll = transcript.scrolls.find((s) => s.route === 'servicios/');
  const espressoScroll = transcript.scrolls.find((s) => s.route === 'bar/');
  assert.ok(levelsScroll, 'falta el descenso a la grilla de niveles');
  assert.ok(espressoScroll, 'falta el descenso a la carta');
  const levelsHold = holdAfter((h) => h.route === 'servicios/' && h.at > levelsScroll.at);
  const espressoHold = holdAfter((h) => h.route === 'bar/' && h.at > espressoScroll.at);
  assert.ok(levelsHold >= 0.9, `hold de precios ${levelsHold}s < 0,9`);
  assert.ok(espressoHold >= 1.0, `hold de café ${espressoHold}s < 1,0`);
  const heroHold = transcript.holds[0];
  assert.ok(heroHold.seconds >= 0.7, `hold de portada ${heroHold.seconds}s < 0,7`);
});

test('S9: cada acción de la reserva tiene su beat', async () => {
  const { transcript } = await runCapture();
  const bookingTaps = transcript.taps.filter((t) => t.route === 'reservar/');
  assert.equal(bookingTaps.length, 5, '5 taps de la reserva (auto, lavado, turno, slot, confirmar)');
  for (let i = 0; i < bookingTaps.length - 1; i += 1) {
    const gap = bookingTaps[i + 1].at - bookingTaps[i].at;
    assert.ok(gap >= 0.3, `beat entre "${bookingTaps[i].key}" y "${bookingTaps[i + 1].key}": ${gap.toFixed(2)}s < 0,3`);
  }
  // Los tres campos dummy se tipean en cámara, con el mismo delay del piloto.
  const typings = transcript.typings.map((t) => t.text);
  assert.deepEqual(typings, ['Ana Gomez', '11 1234 5678', 'AB 123 CD']);
  assert.ok(transcript.typings.every((t) => t.delay === 20));
});

test('S11: ningún scroll hacia arriba (explícito ni implícito) y sin taps al header', async () => {
  const { transcript } = await runCapture();
  const negatives = transcript.scrolls.filter((s) => s.distance < 0);
  assert.deepEqual(negatives, [], 'el film no vuelve arriba: ningún smoothScroll negativo');
  const implicitUp = transcript.implicitScrolls.filter((s) => s.distance < 0);
  assert.deepEqual(implicitUp, [], 'ningún scroll implícito hacia arriba');
  const headerTaps = transcript.taps.filter((t) => t.key.includes('link:'));
  assert.deepEqual(headerTaps, [], 'los cortes de ruta reemplazan los taps al header');
  // Tres escenas, tres cortes de ruta, en orden.
  assert.deepEqual(
    transcript.gotos.map((g) => g.path),
    ['servicios/', 'bar/', 'reservar/'],
  );
});

test('S11/S9: la reserva baja sin rebotar y el ticket queda encuadrado de punta a punta', async () => {
  const { transcript } = await runCapture();
  const bookingScrolls = transcript.scrolls.filter((s) => s.route === 'reservar/');
  assert.ok(bookingScrolls.length >= 2, 'descenso inicial + reposo final del ticket');
  let scrollY = 0;
  for (const move of [...bookingScrolls, ...transcript.implicitScrolls.filter((s) => s.route === 'reservar/')]) {
    assert.ok(move.distance >= 0, `movimiento hacia arriba en la reserva: ${JSON.stringify(move)}`);
    scrollY += move.distance;
  }
  // Geometría fixture: el ticket (docTop 2010, alto 644) tras el reposo final.
  const ticketTop = 2010 - scrollY;
  const ticketBottom = ticketTop + 644;
  assert.ok(ticketTop >= VISIBLE.top && ticketBottom <= VISIBLE.bottom,
    `ticket fuera de cuadro: [${ticketTop.toFixed(1)}, ${ticketBottom.toFixed(1)}]`);
  // El reposo final es un smoothScroll legible, no un salto del click.
  const settle = bookingScrolls[bookingScrolls.length - 1];
  assert.ok(settle.distance >= 40, 'el reposo del ticket mueve al menos 40 px (o se omite si ya está)');
});

test('S10: un único acento de confirmación, fuera del ticket, dentro del último beat', async () => {
  const { transcript, duration } = await runCapture();
  assert.equal(transcript.motions.length, 1, 'exactamente un cue de motion');
  const [motion] = transcript.motions;
  assert.equal(motion.kind, 'confirm');
  const lastTap = transcript.taps[transcript.taps.length - 1];
  // En el reloj virtual el cue empata el tap (la separación real la pone el
  // click + render + expects); lo que importa es el orden, nunca antes.
  assert.ok(motion.at >= lastTap.at, 'el acento entra tras el click de confirmar');
  const usable = Math.min(duration, demo.filmRange[1] - 0.1);
  assert.ok(motion.at + 0.6 <= ctaAtOf(usable), 'el acento es legible antes del cierre');
  const design = demo.motion?.confirm;
  assert.ok(design, 'la config del piloto declara el diseño del acento');
  const radius = design.diameter / 2;
  const circle = { left: design.x - radius, right: design.x + radius, top: design.y - radius, bottom: design.y + radius };
  assert.ok(circle.left >= 0 && circle.right <= VIEWPORT.width && circle.top >= 0 && circle.bottom <= VIEWPORT.height,
    'el acento vive dentro del frame');
  // Geometría fixture: el ticket ocupa x [147, 531] en la columna izquierda.
  const ticket = { left: 147, right: 531 };
  assert.ok(circle.left > ticket.right, 'el acento nunca pisa el ticket');
  if (design.line) {
    const line = {
      left: design.x - design.line.length / 2, right: design.x + design.line.length / 2,
      top: circle.bottom + design.line.gap,
    };
    assert.ok(line.left > ticket.right && line.top <= VISIBLE.bottom, 'la línea del sello tampoco pisa el ticket');
  }
});

test('S6/S7: el host compartido conserva cierre y rótulos, y gana el gancho S10', async () => {
  const host = await readFile(new URL('./hyperframes/walkthrough-host.html', import.meta.url), 'utf8');
  assert.ok(host.includes('Pide tu demo ahora'), 'el cierre S6 sigue en el host');
  assert.ok(host.includes('webmaster studio.'), 'la línea de marca S6 sigue en el host');
  assert.ok(host.includes('.cc-dot'), 'el punto final en acento del header sigue en el host');
  assert.ok(host.includes('feature-label'), 'los rótulos numerados S7 siguen en el host');
  assert.ok(host.includes('@@MOTION_HTML@@'), 'el host expone el placeholder de motion');
  assert.ok(host.includes('.mg-check'), 'el host trae el gancho de dibujo del check');
  // Baseline por defecto: una demo sin motion inyecta cadena vacía y el
  // host no renderiza ningún acento ni placeholder suelto.
  const replaced = host
    .replace(/@@([A-Z_]+)@@/g, (_, key) => (key === 'MOTION_HTML' ? '' : `«${key}»`))
    .replace(/«([A-Z_]+)»/g, (all) => all);
  assert.ok(!replaced.includes('class="clip mg"'), 'sin motion config no hay acento');
  assert.ok(!replaced.includes('<svg class="mg-badge"'), 'sin motion config no hay svg del acento');
  assert.doesNotMatch(replaced, /@@[A-Z_]+@@/, 'no quedan placeholders sin consumir');
});

test('baseline: el recorder compartido no relaja a las demás demos', async () => {
  const recorder = await readFile(new URL('./walkthrough.mjs', import.meta.url), 'utf8');
  // Defaults byte a byte: sin filmRange, 10-18 y el colchón histórico.
  assert.match(recorder, /demo\.filmRange\?\.\[0\] \?\? 10/, 'FILM_MIN por defecto se conserva');
  assert.match(recorder, /demo\.filmRange\?\.\[1\] \?\? 18/, 'FILM_MAX por defecto se conserva');
  assert.match(
    recorder,
    /demo\.filmRange \? FILM_MAX - 0\.1 : FILM_MAX - CLOSE_SECONDS - 0\.1/,
    'el colchón histórico del recorte se conserva para demos sin filmRange',
  );
  // El gate de motion y la cesión del último rótulo viven en el recorder…
  assert.match(recorder, /A motion cue fell outside the film/, 'gate de cues de motion');
  assert.match(recorder, /firstMotion \? firstMotion\.at : CTA_AT/, 'sin cues, el último rótulo llega al cierre como siempre');
  assert.match(recorder, /MOTION_HTML: motionsHtml/, 'el proyecto consume MOTION_HTML');
  assert.match(recorder, /has no design in the demo config/, 'un cue sin diseño configurado es un error');
});
