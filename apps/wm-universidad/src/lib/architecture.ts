// Model space is a drawing board, not a geographic coordinate system.
export type Point = [number, number, number];
export type Part = {
  shape: 'box' | 'crown' | 'column' | 'spire';
  at: Point;
  size: Point;
  color: string;
  group: number;
  layer: number;
  fine: boolean;
};
export const focus: Point[] = [
  [-6, 2.8, -3.7],
  [5.5, 1.9, -3.7],
  [0.6, 1.7, 4.4],
];
export const markers: Point[] = [
  [-7.6, 5.5, -3.7],
  [7.6, 3.8, -4.8],
  [2.8, 3.1, 5.1],
];
export const stations: Point[] = [
  [8.3, 0.3, 4.6],
  [-4.6, 4.8, -2.4],
  [5.8, 3.4, -3.3],
  [-2.2, 3.4, 4.7],
  [-8.8, 2.2, 2],
];
export const elevation = 0.56;
export const lift = Math.sqrt(1 - elevation ** 2);
export const scale = 28;
export const project = ([x, y, z]: Point) => [
  450 + scale * (0.8 * x - 0.6 * z),
  330 + scale * ((0.6 * x + 0.8 * z) * elevation - y * lift),
];
export const viewFor = (point?: Point, tour = false) => {
  if (!point) return { zoom: 1, x: 0, y: 0 };
  const [x, y] = project(point);
  if (tour)
    return {
      zoom: 1.15,
      x: Math.max(-86, Math.min(86, (450 - x) * 0.66)),
      y: Math.max(-34, Math.min(40, (300 - y) * 0.45)),
    };
  return { zoom: 1.42, x: (450 - x) * 1.08, y: (300 - y) * 1.08 };
};

export function architecture(simple = false) {
  const parts: Part[] = [];
  const paper = '#f5f2e7',
    shell = '#deded4',
    glass = '#456583',
    navy = '#163664',
    blue = '#204cd6',
    sun = '#ffbf31',
    wood = '#d09d65',
    paving = '#e5e2d7';
  let group = -1,
    layer = 0;
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    fine = false,
    shape: Part['shape'] = 'box',
  ) {
    if (fine && simple) return;
    parts.push({ shape, at: [x, y + h / 2, z], size: [w, h, d], color, group, layer, fine });
  }
  // A stepped limestone plinth, cut paving, garden pockets and routes.
  box(0, -0.72, 0, 23.4, 0.28, 17.4, '#a6adc0');
  box(0, -0.44, 0, 24, 0.4, 18, paper);
  box(0, -0.04, 0, 23.9, 0.04, 17.9, paving);
  for (let i = -11; i <= 11; i++) box(i, 0.001, 0, 0.014, 0.008, 17.88, '#c1c6bf', true);
  for (let i = -8; i <= 8; i++) box(0, 0.002, i, 23.88, 0.008, 0.014, '#c1c6bf', true);
  for (const [x, z, w, d] of [
    [-10.1, -3.4, 2.65, 9.4],
    [-7.8, 5.6, 6.7, 3.7],
    [9.1, 3.3, 3.8, 6.7],
    [0.15, -5.7, 2.5, 4.9],
    [4.6, 7.4, 7.3, 1.65],
    [5.8, -7.6, 8.7, 1.2],
    [-5, -7.9, 5, 1.1],
  ]) {
    box(x, 0.02, z, w, 0.12, d, paper);
    box(x, 0.14, z, w - 0.22, 0.045, d - 0.22, '#a4b786');
  }
  box(0.3, 0.02, 0.95, 20.8, 0.045, 1.7, paper);
  box(0.4, 0.04, -0.15, 1.45, 0.03, 13.8, paper);
  box(6.25, 0.04, 4, 1.5, 0.045, 7.35, paper);
  for (const [x, z, w, d] of [
    [0.4, 1.05, 16.7, 0.15],
    [6.24, 4.66, 0.15, 7.25],
    [-2.5, -2.64, 0.15, 7.35],
    [4.1, -1.55, 0.13, 5.2],
  ]) {
    box(x, 0.088, z, w, 0.022, d, '#ebad22');
  }
  // Building modules share slab edges, recessed glazing, fins and curtain wall mullions.
  function wing(
    x: number,
    z: number,
    w: number,
    d: number,
    floors: number,
    height: number,
    trim: string,
    spacing = 0.65,
  ) {
    layer = 1;
    box(x, 0.075, z, w + 0.45, 0.28, d + 0.45, shell);
    for (let i = 0; i < floors; i++) {
      const y = 0.35 + i * height;
      box(x, y, z, w - 0.32, height - 0.07, d - 0.35, i % 2 ? glass : '#557b96');
      box(x, y + 0.04, z, w + 0.1, 0.13, d + 0.1, i === 0 ? trim : paper);
      layer = 2;
      for (let j = 0; j <= Math.floor(w / spacing); j++) {
        const xx = x - w / 2 + 0.15 + (j * (w - 0.3)) / Math.floor(w / spacing);
        box(xx, y + 0.1, z + d / 2 - 0.08, 0.065, height - 0.11, 0.18, navy, j % 2 === 1);
        if (j % 3 === 0) box(xx, y + 0.1, z + d / 2 + 0.045, 0.13, height - 0.09, 0.3, trim);
      }
      for (let j = 0; j <= Math.floor(d / spacing); j++) {
        const zz = z - d / 2 + 0.12 + (j * (d - 0.24)) / Math.floor(d / spacing);
        box(x + w / 2 - 0.065, y + 0.05, zz, 0.18, height - 0.08, 0.065, navy, j % 2 === 1);
      }
      box(x, y + height - 0.18, z + d / 2 - 0.09, w - 0.16, 0.12, 0.1, '#84a6b6', true);
      layer = 1;
    }
    const top = 0.35 + floors * height;
    layer = 3;
    box(x, top - 0.09, z, w + 0.3, 0.19, d + 0.3, paper);
    box(x, top + 0.1, z, w - 0.23, 0.045, d - 0.23, '#c8d0ce');
    for (const side of [-1, 1]) {
      box(x, top + 0.1, z + (side * d) / 2, w + 0.19, 0.17, 0.1, paper);
      box(x + (side * w) / 2, top + 0.1, z, 0.1, 0.17, d, paper);
    }
    return top + 0.15;
  }
  function stairs(x: number, z: number, w: number, n: number, step: number) {
    for (let i = 0; i < n; i++)
      box(x, 0.06, z + i * 0.18, w, (n - i) * step, 0.186, i % 2 ? paper : '#d0d3cc');
  }
  function monogram(x: number, y: number, z: number, s: number) {
    // Modular stepped A, repeated on the facade and orientation totems.
    for (const [u, v, w, h] of [
      [0, 0, 1, 2],
      [4, 0, 1, 2],
      [1, 2, 1, 2],
      [3, 2, 1, 2],
      [2, 4, 1, 1],
      [1, 1, 3, 1],
    ]) {
      box(x + (u + w / 2 - 2.5) * s, y + v * s, z, w * s, h * s, 0.045, paper);
    }
  }
  group = 0;
  // North: a high glass laboratory spine and cantilevered blue stair tower.
  const north = wing(-5.65, -4.45, 7.45, 3.45, 4, 1.28, paper);
  box(-5.95, north, -4.6, 4.35, 0.36, 1.55, shell);
  for (let i = 0; i < 5; i++) box(-7.52 + i * 0.8, north + 0.36, -4.6, 0.68, 0.09, 1.34, '#7897ad');
  layer = 2;
  box(-7.5, 0.15, -2.62, 2.05, north + 0.32, 1.22, blue);
  monogram(-7.5, north - 1.7, -1.99, 0.265);
  box(-4.5, 1.63, -2.35, 4.5, 0.16, 1.12, blue);
  for (const dx of [-1.95, 1.95]) box(-4.5 + dx, 0.08, -1.92, 0.11, 1.55, 0.11, paper);
  stairs(-4.65, -1.81, 3.9, 5, 0.082);
  const annex = wing(-8.55, 1.95, 3.35, 2.25, 2, 1.04, '#7151ae');
  box(-8.6, annex, 2.2, 1.9, 0.24, 0.8, paper);
  layer = 2;
  box(-8.52, 1.35, -0.68, 1.08, 0.22, 3.16, navy);
  for (const dx of [-0.45, 0.45]) box(-8.52 + dx, 1.57, -0.68, 0.065, 0.41, 3.16, '#84a6b6');
  group = 1;
  // Centre: creative studios, a roof lantern and a cloister round an open court.
  const studio = wing(5.05, -5.37, 7.25, 2.52, 2, 1.26, '#c14f2b', 0.56);
  for (let i = 0; i < 5; i++) {
    const x = 2.5 + i * 1.22;
    box(x, studio, -5.28, 0.92, 0.34, 1.85, paper);
    box(x, studio + 0.34, -5.28, 0.73, 0.04, 1.6, '#7191a1');
  }
  wing(8.04, -2.13, 2.4, 3.45, 2, 1.26, '#c14f2b');
  layer = 2;
  box(2.35, 0, -2.34, 1.5, 2.3, 3.42, '#b85430');
  for (let i = 0; i < 7; i++) box(2.35, 0.24 + i * 0.26, -0.61, 1.2, 0.055, 0.09, paper, true);
  box(5.09, 1.49, -0.76, 4.8, 0.16, 0.8, paper);
  for (let i = 0; i < 6; i++) box(3 + i * 0.76, 0.06, -0.77, 0.12, 1.48, 0.12, wood);
  for (let i = 0; i < 10; i++) box(3.15 + i * 0.4, 1.65, -0.99, 0.12, 0.09, 1.15, wood, true);
  box(5, 0.1, -2.58, 2.2, 0.12, 1.4, '#719153');
  stairs(7.9, -0.33, 2.56, 4, 0.1);
  group = 2;
  // South: tall colonnade, a civic stair and a sunken reading terrace.
  const south = wing(0.2, 4.65, 7.65, 3.22, 2, 1.33, navy, 0.52);
  layer = 2;
  for (let i = 0; i <= 10; i++) box(-3.5 + i * 0.74, 0.18, 6.68, 0.215, 2.96, 0.32, paper);
  box(0.18, 2.98, 6.58, 8.38, 0.31, 1.42, paper);
  box(0.18, 2.86, 7.22, 8.17, 0.12, 0.12, '#ebaf33');
  stairs(0.25, 6.9, 6.7, 8, 0.07);
  box(-3.34, 0, 5.48, 0.86, 3.5, 2.08, '#127971');
  layer = 3;
  box(0.9, south, 4.4, 4.2, 0.36, 1.65, shell);
  for (let i = 0; i < 9; i++) box(-0.92 + i * 0.45, south + 0.36, 4.4, 0.31, 0.05, 1.47, '#8daabb');
  // Wayfinding and outdoor furniture.
  group = -1;
  layer = 2;
  for (const [x, z] of [
    [7.78, 5.85],
    [-2.3, 0.32],
    [4.55, 2.8],
    [-5.45, 5.58],
  ]) {
    box(x, 0.065, z, 0.69, 1.39, 0.195, blue);
    monogram(x, 0.98, z + 0.11, 0.089);
    box(x, 0.54, z + 0.11, 0.42, 0.062, 0.04, sun);
  }
  for (const [x, z] of [
    [9.45, 1],
    [-4.86, 2.55],
    [4.85, 5.75],
    [-8.36, 4.21],
    [-0.66, -1.22],
  ]) {
    box(x, 0.29, z, 1.61, 0.095, 0.44, wood);
    for (const dx of [-0.63, 0.63]) box(x + dx, 0.07, z, 0.075, 0.24, 0.39, navy);
  }
  layer = 4;
  const trees = [
    [-10.6, -6],
    [-10, -4.44],
    [-10.6, -2.5],
    [-9.96, -1],
    [-10.7, 0.46],
    [-0.12, -6.9],
    [0.47, -5.32],
    [0.1, -3.63],
    [10.71, -6.34],
    [10.36, -4.7],
    [10.46, -2.28],
    [10.5, 1.2],
    [9.12, 2.3],
    [10.3, 3.72],
    [9.35, 5.33],
    [7.05, 7.55],
    [5.45, 7.57],
    [-5.5, 6.25],
    [-6.85, 5.82],
    [-8.21, 6.53],
    [-9.82, 5.61],
    [-10.58, 4.5],
    [5.2, -2.73],
    [-5.89, 0.15],
    [-4.72, 3.55],
    [-1.2, -0.41],
  ];
  trees.forEach(([x, z], i) => {
    if (simple && i % 4 === 1) return;
    const h = 1.18 + ((i * 13) % 7) * 0.13,
      r = 0.69 + ((i * 7) % 5) * 0.07;
    box(x, 0.1, z, 0.11, h * 0.64, 0.11, '#705c4a', false, 'column');
    box(
      x,
      h * 0.39,
      z,
      r * 1.3,
      h,
      r * 1.3,
      ['#486845', '#809b57', '#577c60', '#9faa60'][i % 4],
      false,
      i % 3 === 0 ? 'spire' : 'crown',
    );
  });
  for (const [x, z] of [
    [6.4, 6.6],
    [7.06, 6.53],
    [1.85, 1.5],
    [-3.95, 0.5],
    [3.38, -1.8],
    [-0.2, 7.61],
    [-5.16, 2.3],
    [-0.66, -2.81],
  ]) {
    box(x, 0.1, z, 0.185, 0.5, 0.18, x > 1 ? blue : navy, true, 'column');
    box(x, 0.6, z, 0.19, 0.2, 0.19, wood, true, 'crown');
  }
  return parts;
}
