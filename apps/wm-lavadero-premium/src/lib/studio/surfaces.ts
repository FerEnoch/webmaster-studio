// Original two-seat GT, in metres. X points aft, Y up, +Z is the camera side.
export type Point = [number, number, number];
export type Side = 1 | -1;
export const FRONT = -2.35;
export const REAR = 2.29;
export const TIRE_RADIUS = 0.355;
export const AXLES = [{ x: -1.48, y: TIRE_RADIUS, z: 0.875 }, { x: 1.45, y: TIRE_RADIUS, z: 0.9 }] as const;
const ROCKER = 0.205;

export function mix(a: number, b: number, t: number) { return a + (b - a) * t; }
export function clamp(n: number, min = 0, max = 1) { return Math.min(max, Math.max(min, n)); }

// Cubic Hermite interpolation with slopes limited at extrema to retain the sculpted profiles.
export function profile(rows: readonly (readonly number[])[], column: number, x: number) {
  const end = rows.length - 1;
  if (x <= rows[0][0]) return rows[0][column];
  if (x >= rows[end][0]) return rows[end][column];
  const i = rows.findIndex((row) => row[0] > x) - 1;
  const slope = (j: number) => (rows[j + 1][column] - rows[j][column]) / (rows[j + 1][0] - rows[j][0]);
  const tangent = (j: number) => {
    if (j === 0) return slope(0);
    if (j === end) return slope(end - 1);
    const a = slope(j - 1), b = slope(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const a = rows[i], b = rows[i + 1];
  const dx = b[0] - a[0], t = (x - a[0]) / dx;
  return mix(a[column], b[column], t * t * (3 - 2 * t))
    + dx * t * (1 - t) * ((1 - t) * tangent(i) - t * tangent(i + 1));
}

// x, half-width at the shoulder, deck height, crown above the shoulder.
const BODY = [
  [FRONT, 0.847, 0.509, 0.047], [-2.23, 0.928, 0.618, 0.052], [-1.95, 0.986, 0.731, 0.054],
  [-1.53, 0.993, 0.799, -0.04], [-1.24, 0.977, 0.786, -0.031], [-0.89, 0.93, 0.758, 0.034],
  [-0.48, 0.895, 0.749, 0.054], [0.02, 0.903, 0.753, 0.042], [0.69, 0.952, 0.788, 0.031],
  [1.21, 1.006, 0.839, -0.005], [1.54, 1.02, 0.839, -0.015], [1.92, 0.985, 0.777, 0.038],
  [2.13, 0.954, 0.747, 0.038], [REAR, 0.895, 0.716, 0.023],
] as const;

export function wheelOpening(x: number) {
  let y = ROCKER;
  for (const axle of AXLES) {
    const r = 0.408;
    const dx = (x - axle.x) / r;
    if (Math.abs(dx) < 1.09) {
      // The final centimetres of the opening curl out into the rocker, rather than a vertical slice.
      const shoulder = axle.y + 0.394 * Math.sqrt(Math.max(0, 1 - dx * dx));
      if (Math.abs(dx) <= 0.992) y = Math.max(y, shoulder);
      else {
        const edge = axle.y + 0.394 * Math.sqrt(1 - 0.992 ** 2);
        const t = clamp((Math.abs(dx) - 0.992) / 0.098);
        y = Math.max(y, mix(edge, ROCKER, t * t * (3 - 2 * t)));
      }
    }
  }
  return y;
}

function halfWidth(x: number) { return profile(BODY, 1, x); }
function belt(x: number) { return profile(BODY, 2, x); }
function bumperBlend(x: number, end: number, span: number) { return clamp(1 - Math.abs(x - end) / span) ** 2; }
function sweep(x: number, u: number) {
  return x + 0.150 * bumperBlend(x, FRONT, 0.63) * u ** 4 - 0.112 * bumperBlend(x, REAR, 0.54) * u ** 4;
}

export function bodySide(x: number, t: number, side: Side): Point {
  const sill = wheelOpening(x);
  const arch = clamp((sill - ROCKER) / 0.11);
  const waist = Math.exp(-(((x + 0.24) / 0.89) ** 2));
  const y = mix(sill, belt(x), t + 0.77 * t ** 4 * (1 - t));
  const z = halfWidth(x) - (1 - t) ** 2 * (0.084 * (1 - arch) + 0.014 * arch)
    + 0.033 * Math.sin(Math.PI * t) - 0.052 * waist * Math.sin(Math.PI * t) ** 2;
  const front = bumperBlend(x, FRONT, 0.46), rear = bumperBlend(x, REAR, 0.39);
  const nose = fascia('front', side, t), tail = fascia('rear', side, t);
  // Give the front of the sill a longer longitudinal blend than the width
  // blend. A tight pull-back here can make the lower bumper fold into itself.
  const frontRun = bumperBlend(x, FRONT, 0.61);
  return [sweep(x, 1) + frontRun * (nose[0] - sweep(FRONT, 1)) + rear * (tail[0] - sweep(REAR, 1)),
    y + front * (nose[1] - mix(ROCKER, belt(FRONT), t + 0.77 * t ** 4 * (1 - t)))
      + rear * (tail[1] - mix(ROCKER, belt(REAR), t + 0.77 * t ** 4 * (1 - t))),
    mix(mix(side * z, nose[2], front), tail[2], rear)];
}

/** Signed u runs from opposite shoulder (-1) through hood center (0) to near shoulder (1). */
export function deck(x: number, u: number): Point {
  const s = Math.abs(u);
  const y = belt(x) + profile(BODY, 3, x) * (1 - s ** 2)
    + 0.012 * Math.sin(s * Math.PI) ** 2 + 0.138 * s ** 8 * (1 - s);
  return [sweep(x, u), y, u * halfWidth(x)];
}

// x, half-width at glass base, base height, crown height, half-width at shoulder of roof.
const CABIN = [
  [-1.02, 0.629, 0.786, 0.798, 0.47], [-0.81, 0.698, 0.792, 0.883, 0.498],
  [-0.48, 0.724, 0.792, 1.109, 0.505], [-0.16, 0.727, 0.795, 1.253, 0.507],
  [0.16, 0.724, 0.796, 1.295, 0.518], [0.48, 0.717, 0.811, 1.279, 0.525],
  [0.77, 0.695, 0.827, 1.221, 0.521], [1.05, 0.66, 0.844, 1.113, 0.488],
  [1.4, 0.591, 0.842, 0.951, 0.451], [1.73, 0.494, 0.822, 0.852, 0.33],
  [1.86, 0.417, 0.813, 0.818, 0.29],
] as const;
export const CABIN_FRONT = CABIN[0][0];
export const CABIN_REAR = CABIN[CABIN.length - 1][0];

/** Half-canopy: t=0 at the belt, t≈.65 at the drip rail, t=1 on the crown. */
export function canopy(x: number, t: number, side: Side): Point {
  const width = profile(CABIN, 1, x), rail = profile(CABIN, 4, x);
  const base = profile(CABIN, 2, x), top = profile(CABIN, 3, x);
  const angle = t * Math.PI / 2;
  const z = width * (1 - t ** 2) ** 0.58 * (1 + (rail / width - 0.72) * Math.sin(t * Math.PI));
  const y = mix(base, top, Math.sin(angle) ** 1.33);
  return [x, y, side * z];
}

/** The closed bumper rolls inward at its base, more tapered at both corners. */
export function fascia(end: 'front' | 'rear', u: number, t: number): Point {
  const front = end === 'front';
  const [x, y, z] = deck(front ? FRONT : REAR, u);
  const lowerSweep = front ? 0.113 + 0.018 * u ** 4 : 0.119 + 0.097 * u ** 4;
  const curve = (1 - t) ** 2 * lowerSweep - Math.sin(Math.PI * t) * (front ? 0.065 : 0.04);
  return [x + (front ? curve : -curve), mix(front ? 0.157 : 0.226, y, t),
    z * (mix(0.914, 1, t) + Math.sin(Math.PI * t) * (front ? 0.043 : 0.028))];
}
