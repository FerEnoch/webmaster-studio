// Generate a static architectural plate. Split projected faces at occlusion
// boundaries, so intersecting slabs and glazing need no painter-order guesses.
import { writeFileSync } from 'node:fs';
import { architecture, project, lift, elevation } from '../src/lib/architecture.ts';
const polygons = [];
const point = ([x, y, z]) => [...project([x, y, z]), lift * (x * 0.6 + z * 0.8) + elevation * y];
const shade = (color, k) =>
  '#' +
  color
    .slice(1)
    .match(/../g)
    .map((s) =>
      Math.floor(parseInt(s, 16) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const cross = ([x, y], [u, v], [a, b]) => (u - x) * (b - y) - (v - y) * (a - x);
function face(vertices, color) {
  const points = vertices.map(point);
  if (cross(...points) < 0) points.reverse();
  const [a, b, c] = points;
  const depth = (p) =>
    a[2] + ((b[2] - a[2]) * cross(a, p, c) + (c[2] - a[2]) * cross(a, b, p)) / cross(a, b, c);
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  polygons.push({
    points,
    color,
    depth,
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  });
}
for (const {
  at: [cx, cy, cz],
  size: [w, h, d],
  shape,
  color,
} of architecture(true)) {
  const [x, y, z, X, Y, Z] = [cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2];
  if (shape === 'crown' || shape === 'spire') {
    // A pair of tonal half ellipses on a camera-facing plane.
    for (const k of [1, -1]) {
      face(
        Array.from({ length: 10 }, (_, i) => {
          const r = ((k * w) / 2) * Math.sin((i * Math.PI) / 9),
            v = (h / 2) * Math.cos((i * Math.PI) / 9);
          return [cx + r * 0.8 - v * 0.6 * elevation, cy + v * lift, cz - r * 0.6 - v * 0.8 * elevation];
        }),
        shade(color, k === 1 ? 0.8 : 1),
      );
    }
  } else {
    face(
      [
        [x, y, Z],
        [X, y, Z],
        [X, Y, Z],
        [x, Y, Z],
      ],
      shade(color, 0.94),
    );
    face(
      [
        [X, y, z],
        [X, y, Z],
        [X, Y, Z],
        [X, Y, z],
      ],
      shade(color, 0.77),
    );
    face(
      [
        [x, Y, z],
        [X, Y, z],
        [X, Y, Z],
        [x, Y, Z],
      ],
      color,
    );
  }
}
function split(points, distance) {
  const inside = [],
    outside = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length],
      da = distance(a),
      db = distance(b);
    (da >= 0 ? inside : outside).push(a);
    if (da >= 0 !== db >= 0) {
      const p = a.map((v, k) => v + ((b[k] - v) * da) / (da - db));
      inside.push(p);
      outside.push(p);
    }
  }
  return [inside, outside];
}
function cut(poly, other) {
  const outside = [];
  let remaining = poly;
  for (let i = 0; i < other.length; i++) {
    const [inside, fragment] = split(remaining, (p) =>
      cross(other[i], other[(i + 1) % other.length], p),
    );
    if (!inside.length) return [poly];
    if (fragment.length >= 3) outside.push(fragment);
    remaining = inside;
  }
  return outside;
}
const paths = new Map();
for (const a of polygons) {
  let visible = [a.points];
  for (const b of polygons) {
    if (a === b || a.top >= b.bottom || a.bottom <= b.top || a.left >= b.right || a.right <= b.left)
      continue;
    const [cover] = split(b.points, (p) => b.depth(p) - a.depth(p) - 0.00001);
    if (cover.length >= 3) visible = visible.flatMap((poly) => cut(poly, cover));
    if (!visible.length) break;
  }
  const data = visible
    .map((poly) => 'M' + poly.map(([x, y]) => +x.toFixed(2) + ',' + +y.toFixed(2)).join(' ') + 'Z')
    .join('');
  if (data) paths.set(a.color, (paths.get(a.color) || '') + data);
}
const plate = Array.from(
  paths,
  ([color, d]) => '<path fill="' + color + '" stroke="' + color + '" stroke-width=".48" d="' + d + '"/>',
).join('\n');
writeFileSync(
  new URL('../public/campus.svg', import.meta.url),
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600"><title>Maqueta conceptual de Universidad Alta</title>' +
    plate +
    '</svg>\n',
);
