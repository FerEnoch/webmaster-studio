import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as data from '../src/content/universidades.ts';
const {
  carreras,
  sedes,
  recorrido,
  becas,
  turnos,
  filterDegrees,
  estimate,
  selection,
  recommend,
  readAdmission,
  availableSlots,
  timeline,
  validateTimeline,
  cumulative,
  transition,
} = data;
const [software, design, finance, psychology, accounting, food] = carreras;
const catalogue = [
  ['ingenieria-software', 4, 'Campus Norte', 68000],
  ['diseno-grafico', 3, 'Campus Centro', 54000],
  ['administracion-finanzas', 4, 'Campus Sur', 58000],
  ['psicologia', 5, 'Campus Norte', 62000],
  ['contaduria-publica', 4, 'Campus Sur', 56000],
  ['tecnologia-alimentos', 4, 'Campus Centro', 51000],
];

test('catalogue, five axes, requirements and accent-independent filters', () => {
  assert.deepEqual(
    carreras.map((c) => [c.id, c.years, c.sede, c.fee]),
    catalogue,
  );
  assert.ok(carreras.every((c) => c.plan.length === 5 && c.points.length === 3));
  assert.equal(filterDegrees({}).length, 6);
  assert.deepEqual(accounting.modalidades, ['presencial']);
  assert.deepEqual(
    carreras.map((c) => c.title),
    [
      'Ingeniería en Software',
      'Diseño Gráfico y Comunicación Visual',
      'Administración y Finanzas',
      'Psicología',
      'Contaduría Pública',
      'Licenciatura en Tecnología de Alimentos',
    ],
  );
  assert.equal(data.formatMoney(software.fee - finance.fee), '$ 10.000');
  assert.deepEqual(
    sedes.map((sede) => filterDegrees({ sede }).length),
    [2, 2, 2],
  );
  assert.deepEqual(filterDegrees({ mode: 'presencial' }), carreras.slice(0, 5));
  assert.deepEqual(filterDegrees({ mode: 'online' }), [software, design, finance, food]);
  assert.deepEqual(filterDegrees({ query: '  PSICOLOGIA ' }), [psychology]);
  assert.deepEqual(filterDegrees({ area: 'Economía', mode: 'online' }), [finance]);
  assert.deepEqual(filterDegrees({ query: 'psicologia', mode: 'online' }), []);
});

test('thirty independent monthly scenarios plus adjustable bounds', () => {
  const totals = [
    [68000, 34000, 47600, 51000, 44200],
    [54000, 27000, 37800, 40500, 35100],
    [58000, 29000, 40600, 43500, 37700],
    [62000, 31000, 43400, 46500, 40300],
    [56000, 28000, 39200, 42000, 36400],
    [51000, 25500, 35700, 38250, 33150],
  ];
  assert.deepEqual(
    becas.map((b) => b.rate),
    [0, 50, 30, 25, 35],
  );
  carreras.forEach((degree, i) =>
    becas.forEach((b, j) => {
      const result = estimate(degree, b.id, 30);
      assert.equal(result.net, totals[i][j]);
      assert.equal(result.discount, degree.fee - result.net);
      assert.equal(result.percent, b.rate);
    }),
  );
  for (const [rate, net] of [
    [-1, 68000],
    [0, 68000],
    [15, 57800],
    [45, 47600],
    [NaN, 68000],
  ]) {
    assert.equal(estimate(software, 'economica', rate).net, net);
  }
});

test('comparison is ordered, unique, valid and bounded', () => {
  const ids = carreras.map((c) => c.id);
  assert.deepEqual(selection([ids[0], ids[0], 'unknown', ...ids]), ids.slice(0, 3));
  assert.deepEqual(selection([ids[3], ids[1]]), [ids[3], ids[1]]);
});

test('orientation ranks deterministically, explains matches and excludes incompatible degrees', () => {
  const prefs = {
    interests: ['Salud', 'Diseño'],
    activities: ['Crear'],
    modes: ['online'],
    years: [3, 5],
  };
  const result = recommend(prefs);
  assert.deepEqual(result, recommend(prefs));
  const noPreferences = { interests: [], activities: [], modes: [], years: [] };
  assert.deepEqual(
    recommend(noPreferences).matches.map((m) => m.degree),
    carreras.slice(0, 3),
  );
  assert.deepEqual(
    recommend({ ...noPreferences, interests: ['Economía'] })
      .matches.slice(0, 2)
      .map((m) => m.degree),
    [finance, accounting],
  );
  assert.deepEqual(
    result.matches.map((m) => m.degree),
    [design],
  );
  assert.ok(result.matches[0].reasons.length >= 3);
  assert.ok(
    result.excluded.find((m) => m.degree === psychology).reasons.some((r) => /modalidad/i.test(r)),
  );
  assert.equal(recommend({ ...prefs, years: [5] }).matches.length, 0);
  assert.equal(recommend({ ...prefs, modes: [], years: [] }).matches.length, 3);
});

test('illustrative timelines span every year with valid local dependencies', () => {
  for (const degree of carreras) {
    const subjects = timeline(degree);
    assert.deepEqual(
      [...new Set(subjects.map((s) => s.year))],
      Array.from({ length: degree.years }, (_, i) => i + 1),
    );
    assert.equal(validateTimeline(degree, subjects), true);
    assert.ok(subjects.some((s) => s.needs.length));
  }
  const s = timeline(software);
  for (const bad of [
    [...s, s[0]],
    s.slice(2),
    [...s.slice(0, -1), { ...s.at(-1), id: software.id + '-unknown' }],
    [{ ...s[0], id: '' }, ...s.slice(1)],
    [{ ...s[0], needs: [s[0].id] }, ...s.slice(1)],
    [{ ...s[0], needs: [s[1].id] }, ...s.slice(1)],
    [{ ...s[0], needs: [s[2].id] }, ...s.slice(1)],
    [{ ...s[0], needs: [s.at(-1).id] }, ...s.slice(1)],
    [{ ...s[0], id: timeline(design)[0].id }, ...s.slice(1)],
    [...s.slice(0, -1), { ...s.at(-1), needs: ['unknown'] }],
    [...s.slice(0, -1), { ...s.at(-1), needs: [timeline(food)[0].id] }],
  ])
    assert.equal(validateTimeline(software, bad), false);
});

test('tour preserves original times and cumulative totals', () => {
  assert.deepEqual(
    recorrido.map((s) => s.minutes),
    [10, 20, 25, 15, 20],
  );
  assert.deepEqual(
    recorrido.map((_, i) => cumulative(i)),
    [10, 30, 55, 70, 90],
  );
});

test('admission accepts only a single known career and compatible modality', () => {
  for (const degree of carreras) {
    const result = readAdmission('?carrera=' + degree.id);
    assert.equal(result.id, degree.id);
    assert.equal(result.invalid, false);
  }
  assert.equal(readAdmission('?carrera=psicologia&modalidad=presencial').mode, 'presencial');
  for (const query of [
    '?carrera=unknown',
    '?carrera=',
    '?carrera=psicologia&carrera=psicologia',
    '?carrera=psicologia&modalidad=online',
    '?modalidad=presencial',
    '?carrera=psicologia&arancel=1',
    '?carrera=psicologia&modalidad=presencial&modalidad=presencial',
    '?turno=vp-1',
  ]) {
    assert.equal(readAdmission(query).invalid, true, query);
    assert.equal(readAdmission(query).id, software.id);
  }
});

test('appointments match the campus, not just the type; every change clears stale selections', () => {
  for (const c of carreras) {
    for (const type of ['visita', 'video']) {
      const slots = availableSlots(c, type);
      assert.ok(
        slots.length && slots.every((s) => s.type === type && (type === 'video' || s.sede === c.sede)),
      );
    }
  }
  const slot = availableSlots(design, 'visita').find(
    (s) => s.day === 'Viernes 11' && s.time === '15:00',
  );
  assert.equal(slot.places, 3);
  assert.equal(slot.id, 'vp-4');
  assert.equal(
    availableSlots(software, 'visita').some((s) => s.id === slot.id),
    false,
  );
  assert.ok(turnos.some((t) => t.id === 'vp-4' && t.sede === 'Campus Centro'));
  const state = { id: software.id, mode: 'presencial', type: 'visita', slot: 'vp-1' };
  for (const delta of [{ id: psychology.id }, { mode: 'online' }, { type: 'video' }]) {
    assert.equal(transition(state, delta).slot, '');
  }
  assert.equal(transition(state, { id: food.id }).mode, '');
  assert.equal(transition(state, { slot: 'vp-4' }).slot, '');
});
