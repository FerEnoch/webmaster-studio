/**
 * Rollout S8–S11 (T9–T18): cada demo del catálogo comparte el criterio del
 * piloto de lavadero, verificado sin navegador ni video:
 *   - S8  filmRange propio [18, 20] y holdUntil final >= 18 s.
 *   - S9  el tiempo extra vive en holds de contenido (>= 3 beats con rótulo).
 *   - S10 un acento de motion-graphics con diseño estático declarado y cue.
 *   - S11 ningún smoothScroll negativo ni tap al chrome (header/nav): los
 *         cambios de escena son cortes de ruta; los links de contenido que
 *         navegan hacia adelante siguen permitidos.
 * Runner: node --test scripts/demo-videos/rollout.test.mjs
 * concesionario.mjs era un recorder propio con efectos al importarse: hasta
 * que entre al runner compartido se inspecciona como texto, nunca se importa.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SHARED = ['lavadero', 'estetica', 'universidad', 'inmobiliaria', 'arquitectura', 'locales-catalogo', 'lavadero-premium', 'inmobiliaria-premium', 'arquitectura-premium', 'tiendas-ecommerce'];
const ALL = [...SHARED, 'concesionario'];

const sourceOf = (id) => readFile(new URL(`./${id}.mjs`, import.meta.url), 'utf8');

for (const id of ALL) {
  test(`${id}: criterio del piloto (S8–S11) sin rebotes ni chrome taps`, async () => {
    const source = await sourceOf(id);
    // S11: un solo descenso por página; las escenas cambian por corte de ruta.
    assert.doesNotMatch(source, /smoothScroll\(-/, `${id}: scroll hacia arriba filmado`);
    assert.doesNotMatch(source, /(header|nav)\.getByRole\("link"/, `${id}: tap al chrome para volver arriba`);
    // S8: rango propio del piloto y reposo final que lo llena.
    assert.match(source, /holdUntil\((1[89]|20)(\.\d+)?\)/, `${id}: holdUntil final fuera de 18-20`);
    // S9/S7: al menos tres beats con rótulo y poster representativo.
    assert.ok((source.match(/mark\(['"]/g) ?? []).length >= 3, `${id}: menos de tres beats`);
    assert.match(source, /await poster\(\)/, `${id}: falta el poster`);
    // S10: acento declarado y emitido en el último beat.
    assert.match(source, /await motion\(['"]/, `${id}: falta el cue de motion`);
    if (id === 'concesionario') {
      // Todavía no entra al runner: marcadores de config compartida.
      assert.match(source, /export default/, 'concesionario: debe ser config del runner compartido');
      assert.match(source, /filmRange:\s*\[18,\s*20\]/, 'concesionario: filmRange del piloto');
      assert.match(source, /motion:\s*\{/, 'concesionario: diseño del acento');
      assert.match(source, /basename:\s*'concesionario-recorrido-mix'/, 'concesionario: el slot del catálogo conserva su archivo');
      return;
    }
    const demo = (await import(`./${id}.mjs`)).default;
    assert.deepEqual(demo.filmRange, [18, 20], `${id}: filmRange del piloto`);
    const designs = Object.values(demo.motion ?? {});
    assert.ok(designs.length >= 1, `${id}: sin diseño de motion`);
    for (const design of designs) {
      assert.ok(Number.isFinite(design.x) && Number.isFinite(design.y) && design.diameter > 0,
        `${id}: diseño de motion incompleto`);
      const radius = design.diameter / 2;
      assert.ok(design.x - radius >= 0 && design.x + radius <= 1152 &&
        design.y - radius >= 0 && design.y + radius <= 720, `${id}: acento fuera del frame`);
    }
  });
}
