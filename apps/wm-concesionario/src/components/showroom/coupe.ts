import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import type { Material } from "three";

type Point = [number, number, number];
type Surface = (u: number, v: number) => Point;

// A spline per longitudinal profile. X runs from tail to nose; Y is up.
function profile(keys: number[][]) {
  return (x: number) => {
    const i = keys.findIndex(([at]) => at >= x);
    if (i < 0) return keys.at(-1)![1];
    if (i === 0) return keys[0][1];
    const [a, b, c, d] = [
      keys[Math.max(0, i - 2)],
      keys[i - 1],
      keys[i],
      keys[Math.min(i + 1, keys.length - 1)],
    ];
    const t = (x - b[0]) / (c[0] - b[0]);
    const m = ((c[1] - a[1]) / (c[0] - a[0])) * (c[0] - b[0]);
    const n = ((d[1] - b[1]) / (d[0] - b[0])) * (c[0] - b[0]);
    return b[1] + t * (m + t * (3 * (c[1] - b[1]) - 2 * m - n + t * (2 * (b[1] - c[1]) + m + n)));
  };
}

function grid(cols: number, rows: number, sample: Surface) {
  const points = [],
    indices = [];
  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j <= rows; j++) {
      points.push(...sample(i / cols, j / rows));
      if (!i || !j) continue;
      const k = i * (rows + 1) + j;
      indices.push(k - rows - 2, k - rows - 1, k, k - rows - 2, k, k - 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const deck = profile([
  [-2.31, 0.89],
  [-2.23, 0.96],
  [-1.95, 0.95],
  [-1.38, 0.93],
  [-0.55, 0.89],
  [0.85, 0.865],
  [1.4, 0.824],
  [2, 0.754],
  [2.22, 0.69],
  [2.31, 0.63],
]);
const width = profile([
  [-2.31, 0.79],
  [-2.06, 0.925],
  [-1.4, 0.982],
  [-0.25, 0.93],
  [0.6, 0.916],
  [1.4, 0.965],
  [2, 0.913],
  [2.31, 0.77],
]);
const shoulder = profile([
  [-2.31, 0.8],
  [-2.06, 0.865],
  [-1.42, 0.925],
  [-0.4, 0.845],
  [0.5, 0.814],
  [1.41, 0.853],
  [2, 0.785],
  [2.31, 0.614],
]);
const roof = profile([
  [-1.99, 0.936],
  [-1.65, 1.038],
  [-0.83, 1.34],
  [-0.43, 1.398],
  [0.04, 1.38],
  [0.28, 1.316],
  [1.09, 0.82],
]);
const glassWidth = profile([
  [-1.99, 0.705],
  [-1.28, 0.81],
  [-0.32, 0.848],
  [0.53, 0.815],
  [1.09, 0.742],
]);
const arch = (x: number) => {
  const dx = Math.abs(Math.abs(x) - 1.41);
  return dx < 0.407 ? 0.361 + Math.sqrt(0.407 ** 2 - dx ** 2) : Math.max(0.166, 0.361 - (dx - 0.407) * 5);
};
const mix = (a: number, b: number, t: number) => a + t * (b - a);
const curve = (fn: (t: number) => Point, steps = 24) =>
  Array.from({ length: steps + 1 }, (_, i) => fn(i / steps));

export function coupe(compact: boolean) {
  const root = new Group();
  const metallic = (color: number, metalness = 0.6, roughness = 0.3) =>
    new MeshStandardMaterial({ color, metalness, roughness, side: DoubleSide });
  const paint = new MeshPhysicalMaterial({
    color: 0xf5b816,
    metalness: 0.61,
    roughness: 0.235,
    clearcoat: 0.87,
    clearcoatRoughness: 0.11,
    side: DoubleSide,
  });
  const glass = new MeshPhysicalMaterial({
    color: 0x101d2b,
    metalness: 0.54,
    roughness: 0.115,
    clearcoat: 1,
    side: DoubleSide,
  });
  const rubber = metallic(0x141519, 0.04, 0.8),
    trim = metallic(0x13151a, 0.52, 0.29),
    recess = metallic(0x06070a, 0.04, 0.85);
  const rim = metallic(0xc1c7cf, 0.89, 0.19),
    brake = metallic(0x696767, 0.78, 0.43),
    caliper = metallic(0xaf2613);
  const led = metallic(0xe4f4ff),
    rear = metallic(0xbe0711);
  led.emissive.set(0xd8edff).multiplyScalar(2);
  rear.emissive.set(0xe20b0b);
  const rings = compact ? 44 : 80;
  function add(geometry: BufferGeometry, material: Material, part = "Pintura", parent = root) {
    const mesh = new Mesh(geometry, material);
    mesh.name = part;
    parent.add(mesh);
    return mesh;
  }
  const patch = (fn: Surface, mat: Material, n = 20, m = 6, part?: string) => add(grid(n, m, fn), mat, part);
  function line(points: Point[], r: number, mat: Material, part?: string) {
    const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
    add(new TubeGeometry(path, Math.max(8, points.length), r, compact ? 4 : 7, false), mat, part);
  }
  function ellipsoid(p: Point, size: Point, mat: Material, part?: string, group = root) {
    const shape = add(new SphereGeometry(1, 24, 12), mat, part, group);
    shape.position.set(...p);
    shape.scale.set(...size);
    return shape;
  }
  const along = (u: number) => 4.62 * u - 2.31;
  const top = (x: number, f: number) => {
    const ridge = Math.exp(-((Math.abs(x) - 1.41) ** 2) / 0.47);
    return mix(deck(x), shoulder(x), f ** 3) + 0.044 * ridge * Math.exp(-((f - 0.78) ** 2) * 44) - 0.01 * f;
  };
  const side = (x: number, t: number, s: number): Point => {
    const sculpt = Math.sin(Math.PI * t);
    const channel = Math.exp(-(x * x) / 0.84);
    const inset =
      channel *
      (0.057 * sculpt +
        0.029 * Math.sin(t * Math.PI * 2) ** 2 * t +
        0.025 * Math.exp(-((t - 0.7) ** 2) * 33));
    return [x, mix(top(x, 1), arch(x), t), s * (width(x) + 0.038 * sculpt - 0.04 * t ** 3 - inset)];
  };
  const canopy = (x: number, f: number, s: number, offset = 0): Point => {
    const w = glassWidth(x);
    const y = top(x, w / width(x));
    return [x, mix(y, Math.max(y, roof(x)), 1 - 0.18 * f * f - 0.82 * f ** 10) + offset, s * w * f];
  };
  const length = compact ? 132 : 216;
  for (const s of [-1, 1]) {
    patch((u, v) => [along(u), top(along(u), v), s * v * width(along(u))], paint, length, compact ? 14 : 26);
    patch((u, v) => side(along(u), v, s), paint, length, 14);
    // Rolled edges of the wheel wells and a recessed black liner.
    for (const axle of [-1.41, 1.41]) {
      const lip = (t: number): Point => {
        const x = axle + 0.407 * Math.cos(t * Math.PI);
        return side(x, 1, s);
      };
      line(curve(lip, 40), 0.012, paint);
      patch(
        (u, v) => {
          const [x, y, z] = lip(u);
          return [x, y, z - s * 0.24 * v];
        },
        rubber,
        44,
        2,
        "Llantas",
      );
      patch(
        (u, v) => [
          axle + 0.407 * Math.cos(Math.PI * u),
          mix(0.15, 0.361 + 0.407 * Math.sin(Math.PI * u), v),
          0.713 * s,
        ],
        recess,
        36,
        2,
        "Llantas",
      );
    }
    line(
      curve((t) => side(mix(-0.96, 0.96, t), 0.98, s)),
      0.028,
      trim,
    );
    line(
      curve((t) => side(mix(-1, 0.98, t), 0.91, s)),
      0.009,
      paint,
    );
    line(
      curve((t) => side(mix(-2.18, 2.12, t), 0.11, s), 60),
      0.002,
      paint,
    );
    // Glazing, painted roof, A and C pillars. The same surface parameterization
    // keeps the window seals flush with the compound curvature of the roof.
    patch((u, v) => canopy(mix(-1.99, 1.09, u), v, s), glass, 68, 26, "Cristales");
    patch(
      (u, v) => canopy(mix(-0.99 + 0.27 * v * v, 0.245 - 0.05 * v * v, u), 0.81 * v, s, 0.006),
      paint,
      27,
      12,
    );
    for (const front of [false, true]) {
      const pillar = (u: number, v: number): Point => {
        const x = front ? mix(0.195, 1.065, u) : mix(-0.72, -1.98, u);
        const z = front ? mix(0.81, 1, u) : mix(0.81, 0.98, u);
        return canopy(x, z - v * (front ? 0.038 : 0.21) * Math.sqrt(u + 0.02), s, 0.009);
      };
      patch(pillar, paint, 32, 6);
      line(
        curve((t) => pillar(t, 0)),
        0.009,
        trim,
        "Cristales",
      );
    }
    line(
      curve((t) => canopy(mix(-0.72, 0.195, t), 0.817, s, 0.006)),
      0.01,
      trim,
      "Cristales",
    );
    line(
      curve((t) => canopy(-0.52 + 0.09 * t, 0.82 + 0.18 * t, s, 0.003)),
      0.019,
      trim,
      "Cristales",
    );
    line(
      curve((t) => canopy(mix(-1.81, 1.035, t), 1, s, 0.016), 50),
      0.012,
      trim,
      "Cristales",
    );
    for (const a of [-0.8, 0.93]) {
      const cut = curve(
        (t) => [a, top(a, mix(glassWidth(a) / width(a), 1, t)) + 0.001, s * mix(glassWidth(a), width(a), t)],
        12,
      );
      line(
        [...cut, ...curve((t) => side(a + 0.035 * Math.sin(Math.PI * t) * Math.sign(a), 0.91 * t, s))],
        0.0036,
        trim,
      );
    }
    ellipsoid([-0.62, 0.724, s * 0.944], [0.102, 0.016, 0.012], trim);
    line(
      [
        [0.71, 0.89, s * 0.835],
        [0.725, 0.946, s * 0.945],
        [0.708, 0.975, s * 1.013],
      ],
      0.022,
      trim,
    );
    ellipsoid([0.703, 0.988, s * 1.032], [0.093, 0.051, 0.117], trim);
    ellipsoid([0.71, 1.007, s * 1.032], [0.091, 0.039, 0.117], paint);
    ellipsoid([0.64, 0.984, s * 1.032], [0.019, 0.036, 0.096], rim, "Cristales");
    line(
      curve((t) => {
        const x = mix(1.08, 2.29, t),
          f = 0.67 - 0.26 * t;
        return [x, top(x, f) + 0.002, s * width(x) * f];
      }),
      0.004,
      trim,
    );
  }

  // The lamp strips and air intakes follow the same curved fascia as the bumper.
  for (const end of [-1, 1]) {
    const x = end * 2.31,
      w = width(x);
    const nose = (z: number, y: number, lift = 0): Point => {
      const f = Math.abs(z) / w;
      const t = (top(x, f) - y) / (top(x, f) - 0.166);
      const edge = Math.max(0, 1 - f ** 6);
      const depth = 0.097 + 0.061 * Math.sin(t * 3.8) + 0.019 * Math.sin(t * 11);
      return [end * (2.31 + edge * depth + lift), y, (z * side(x, t, 1)[2]) / w];
    };
    patch(
      (u, v) => {
        const f = u * 2 - 1,
          z = f * w;
        return nose(z, mix(0.166, top(x, Math.abs(f)), v));
      },
      paint,
      54,
      18,
    );
    patch(
      (u, v) => {
        const z = (u * 2 - 1) * w,
          y = top(x, Math.abs(u * 2 - 1));
        return [mix(x, nose(z, y)[0], v), y, z];
      },
      paint,
      54,
      2,
    );
    patch((u, v) => nose((u * 2 - 1) * (0.77 - 0.019 * v), 0.142 + 0.057 * v, 0.026), trim, 48, 4);
    for (const s of [-1, 1]) {
      patch((u, v) => {
        const [a, , c] = side(mix(end * 1.866, x, u), 1, s);
        return [a, mix(0.133, 0.184, v), c + s * 0.004];
      }, trim);
    }
    if (end === 1) {
      patch((u, v) => nose((u * 2 - 1) * (0.49 - 0.115 * v), 0.225 + 0.205 * v, 0.012), recess, 32, 2);
      for (let k = 0; k < 5; k++)
        line(
          curve((t) => nose((t * 2 - 1) * (0.47 - k * 0.02), 0.246 + k * 0.039, 0.019)),
          0.006,
          trim,
        );
    } else {
      patch((u, v) => nose((u * 2 - 1) * 0.72, 0.183 + 0.134 * v, 0.012), trim, 30, 4);
      line(
        curve((t) => nose((t * 2 - 1) * 0.729, 0.657, 0.018), 48),
        0.014,
        rear,
        "Ópticas",
      );
      patch(
        (u, v) => [
          -2.225 + 0.09 * (u * 2 - 1) ** 2 - 0.06 * v,
          top(-2.225 + 0.09 * (u * 2 - 1) ** 2, Math.abs(u * 2 - 1) * 0.97) - 0.008 + 0.055 * v,
          (u * 2 - 1) * 0.779,
        ],
        trim,
        36,
        4,
      );
    }
    for (const s of [-1, 1]) {
      const lamp = (u: number, v: number) =>
        nose(s * mix(0.31, 0.753, u), (end > 0 ? 0.474 : 0.617) + 0.045 * u + v * (0.067 + 0.026 * u), 0.019);
      patch(lamp, trim, 28, 4, "Ópticas");
      line(
        curve((t) => lamp(t, 0.77)),
        0.011,
        end > 0 ? led : rear,
        "Ópticas",
      );
      line(
        curve((t) => lamp(0.08 + 0.74 * t, 0.22)),
        0.006,
        end > 0 ? led : rear,
        "Ópticas",
      );
      if (end > 0) {
        patch(
          (u, v) => nose(s * mix(0.501 + 0.07 * v, 0.714 - 0.012 * v, u), 0.215 + 0.197 * v, 0.014),
          trim,
          15,
          9,
        );
        line(
          curve((t) => nose(s * (0.663 - 0.035 * t), 0.26 + 0.13 * t, 0.02)),
          0.008,
          led,
          "Ópticas",
        );
      } else ellipsoid([-2.448, 0.244, s * 0.556], [0.048, 0.055, 0.119], recess);
    }
  }
  ellipsoid([0, 0.215, 0], [2.296, 0.076, 0.852], recess);

  // Build the wheel once. Clones share tire, brake and spoke buffers.
  const wheel = new Group();
  const disk = (r: number, z: number, depth: number, mat: Material) => {
    const mesh = add(new CylinderGeometry(r, r, depth, rings), mat, "Llantas", wheel);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.z = z;
  };
  const ring = (r: number, z: number, t: number, mat: Material) => {
    add(new TorusGeometry(r, t, compact ? 5 : 9, rings), mat, "Llantas", wheel).position.z = z;
  };
  disk(0.36, 0, 0.212, rubber);
  ring(0.317, 0.087, 0.044, rubber);
  ring(0.314, 0.13, 0.002, trim);
  ring(0.331, 0.127, 0.002, trim);
  disk(0.278, 0.116, 0.024, recess);
  disk(0.226, 0.13, 0.009, brake);
  ring(0.213, 0.135, 0.003, rim);
  ring(0.264, 0.15, 0.009, rim);
  ellipsoid([-0.17, 0.026, 0.142], [0.042, 0.112, 0.01], caliper, "Llantas", wheel);
  const spoke = grid(7, 2, (t, v) => {
    const r = 0.059 + 0.201 * t,
      a = 0.14 * t + 0.03 * Math.cos(t * Math.PI) + (v - 0.5) * (0.31 - 0.225 * t);
    return [r * Math.cos(a), r * Math.sin(a), 0.168 + 0.012 * Math.sin(t * Math.PI) - 0.007 * v];
  });
  for (let i = 0; i < 10; i++) {
    for (const s of [-1, 1]) {
      const blade = add(spoke, rim, "Llantas", wheel);
      blade.scale.y = s;
      blade.rotation.z = (i * Math.PI) / 5;
    }
  }
  disk(0.067, 0.161, 0.025, trim);
  ring(0.066, 0.173, 0.004, rim);
  disk(0.031, 0.177, 0.012, rim);
  for (const x of [-1.41, 1.41])
    for (const s of [-1, 1]) {
      const copy = wheel.clone();
      copy.position.set(x, 0.361, s * 0.813);
      copy.rotation.y = s === 1 ? 0 : Math.PI;
      root.add(copy);
    }
  return { root, paint, glass, rim, led, rear };
}
