import { AXLES, FRONT, REAR, TIRE_RADIUS, bodySide, canopy, clamp, deck, fascia, mix, type Point } from './surfaces.ts';

export type Paint = 'titanio' | 'obsidiana' | 'plata' | 'perla' | 'azul';
export type Treatment = 'express' | 'completo' | 'premium';
export type HotspotId = 'encerado' | 'interior' | 'vapor' | 'detalle';
export const PAINTS = {
  titanio: { label: 'Titanio ahumado', hex: '#8296a0' },
  obsidiana: { label: 'Negro obsidiana', hex: '#3e4753' },
  plata: { label: 'Plata mineral', hex: '#aab2b9' },
  perla: { label: 'Blanco perla', hex: '#d8d5cb' },
  azul: { label: 'Azul profundo', hex: '#426280' },
} as const;
export const FINISH = { express: 0.13, completo: 0.53, premium: 1 } satisfies Record<Treatment, number>;

export const ANCHORS: Record<HotspotId, { point: Point; view: CameraView }> = {
  encerado: { point: [-1.47, 0.828, 0.70], view: 'paint' },
  interior: { point: [0.19, 1.08, 0.67], view: 'glass' },
  vapor: { point: [1.34, 0.86, 0.8], view: 'rear' },
  detalle: { point: [-0.36, 0.6, 0.92], view: 'side' },
};

export interface Pose {
  yaw: number;
  pitch: number;
  distance: number;
  x: number;
  y: number;
  z: number;
  strip: number;
  beam: number;
  finish: number;
  water: number;
  wide: number;
}

const plan: Pose = { yaw: -0.76, pitch: 0.185, distance: 6.0, x: -0.13, y: 0.52, z: 0, strip: 0.31, beam: 0.27, finish: 0.61, water: 0, wide: 1 };
export const VIEWS = {
  general: plan,
  front: { ...plan, yaw: -1.27, pitch: 0.18, distance: 5.6, x: -0.38 },
  side: { ...plan, yaw: -0.02, pitch: 0.09, distance: 6.0, x: 0.03 },
  rear: { ...plan, yaw: 0.75, pitch: 0.215, distance: 5.7, x: 0.15 },
  paint: { ...plan, yaw: -0.66, pitch: 0.52, distance: 2.33, x: -1.23, y: 0.76, z: 0.26, strip: 0.35, beam: 1, wide: 0 },
  glass: { ...plan, yaw: -0.79, pitch: 0.60, distance: 2.55, x: -0.42, y: 0.97, z: 0.15, wide: 0 },
  wheels: { ...plan, yaw: -0.22, pitch: 0.09, distance: 2.28, x: -1.44, y: 0.38, z: 0.58, wide: 0 },
} satisfies Record<string, Pose>;
export const PAINT_COMPARISON: Pose = { ...VIEWS.paint, yaw: -0.80, pitch: 0.64, x: -1.43, y: 0.78, z: 0.21 };
export type CameraView = keyof typeof VIEWS;
export const VIEW_LABELS: Record<CameraView, string> = { general: 'General', front: 'Frente', side: 'Lateral', rear: 'Trasera', paint: 'Pintura', glass: 'Cristales', wheels: 'Llantas' };

/** Five evenly spaced beats. Angles are radians; camera target and distance are metres. */
export const JOURNEY = [
  VIEWS.general,
  { ...VIEWS.paint, yaw: -0.98, pitch: 0.45, distance: 3.0, strip: 0.27, finish: 0.06 },
  { ...VIEWS.paint, yaw: -0.39, distance: 2.38, strip: 0.86, finish: 0.97 },
  { ...VIEWS.glass, strip: 0.57, finish: 0.75, water: 1 },
  { ...VIEWS.rear, pitch: 0.22, distance: 5.76, strip: 0.68, beam: 0.4, finish: 1 },
] as const;
const poseKeys = Object.keys(plan) as (keyof Pose)[];

export function blendPose(from: Pose, to: Pose, amount: number): Pose {
  if (amount === 0) return from;
  if (amount === 1) return to;
  const pose = { ...from };
  for (const key of poseKeys) pose[key] = mix(from[key], to[key], amount);
  return pose;
}

const TAU = 2 * Math.PI;
export const HERO_TURN_MS = 15_000;
export function advanceHeroTurn(phase: number, elapsed: number) {
  return ((phase + elapsed * TAU / HERO_TURN_MS + Math.PI) % TAU + TAU) % TAU - Math.PI;
}

/** A centered turntable hands the first shot its shortest path back to the mark. */
export function homeTurn(phase: number, handoff: number, destination: Pose = plan) {
  if (handoff >= 1) return { pose: destination, rotation: 0 };
  const t = handoff * handoff * (3 - 2 * handoff);
  const rotation = -phase * (1 - t);
  const pose = { ...blendPose(plan, destination, t) };
  pose.x = destination.x * t;
  pose.yaw -= rotation;
  return { pose, rotation };
}

export function cameraAt(progress: number, reduced = false): Pose {
  const position = clamp(Number.isFinite(progress) ? progress : 0) * (JOURNEY.length - 1);
  const index = Math.floor(position);
  if (reduced) return JOURNEY[Math.round(position)];
  if (index >= JOURNEY.length - 1 || index === position) return JOURNEY[index];
  const step = position - index;
  const t = step * step * (3 - 2 * step);
  return blendPose(JOURNEY[index], JOURNEY[index + 1], t);
}

export function resolvePose(view: CameraView, progress: number, inspect: boolean, storytelling: boolean, reduced = false) {
  if (inspect) return VIEWS.paint;
  if (storytelling && view === 'general') return cameraAt(progress, reduced);
  return VIEWS[view];
}

export function zoomBy(current: number, delta: number) { return clamp(current + delta, 0.8, 1.25); }
export const FOV = 32;

// Plan-view extrema, not the corners of an enclosing rectangular box. A tight
// front three-quarter frame can stay closer without cutting off the splitters.
const SILHOUETTE: Point[] = [[-2.39, 0.48, 0], [-2.22, 0.51, 0.86], [-1.54, 0.76, 1.01],
  [1.45, 0.84, 1.023], [2.18, 0.71, 0.87], [2.31, 0.72, 0]];

/** Fit the silhouette horizontally on portrait hosts; keep long lenses in wide hosts. */
export function fitDistance(pose: Pose, aspect: number, zoom = 1) {
  const halfFov = Math.tan(FOV * Math.PI / 360);
  const yawSin = Math.sin(pose.yaw), yawCos = Math.cos(pose.yaw);
  const pitchSin = Math.sin(pose.pitch), pitchCos = Math.cos(pose.pitch);
  const limit = Math.max(0.25, aspect) * halfFov * 0.91;
  let fit = 0;
  for (const [x, y, halfZ] of SILHOUETTE) for (const side of [-1, 1]) {
    const dx = x - pose.x, dz = halfZ * side - pose.z;
    const lateral = dx * yawCos - dz * yawSin;
    const depth = (dx * yawSin + dz * yawCos) * pitchCos + (y - pose.y) * pitchSin;
    fit = Math.max(fit, Math.abs(lateral) / limit + depth);
  }
  const wideDistance = Math.max(pose.distance, fit);
  const closeDistance = pose.distance * Math.max(1, 0.91 / Math.max(0.25, aspect));
  const requested = mix(closeDistance, wideDistance, pose.wide) / zoom;
  return Math.max(requested, (0.92 * pose.wide + 1.83));
}

// Keep the showroom envelope tied to the sculpted model, including the items
// a plan-view width fit misses: canopy, bumper corners and all four tires.
const SHOWROOM_HULL: Point[] = [];
for (const side of [-1, 1] as const) {
  for (const x of [FRONT, -2.22, -1.93, -1.58, -1.23, -0.92, 0, 0.88, 1.44, 1.8, 2.08, REAR]) {
    SHOWROOM_HULL.push(deck(x, side), bodySide(x, 0, side), bodySide(x, 0.53, side));
  }
  for (const x of [-0.43, -0.15, 0.16, 0.48, 0.75, 1.02]) {
    SHOWROOM_HULL.push(canopy(x, 1, side), canopy(x, 0.70, side));
  }
  SHOWROOM_HULL.push([-0.51, 0.93, 0.95 * side]); // mirror
  for (const axle of AXLES) {
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      SHOWROOM_HULL.push([axle.x + TIRE_RADIUS * Math.cos(angle), axle.y + TIRE_RADIUS * Math.sin(angle), side * (axle.z + 0.132)]);
    }
  }
  for (const end of ['front', 'rear'] as const) for (const t of [0.12, 0.55, 0.84]) {
    for (const u of [0, 0.68, 0.95]) SHOWROOM_HULL.push(fascia(end, u * side, t));
  }
}

const RITUAL_FRONT = SHOWROOM_HULL.filter(([x]) => x < -1.35);

/** Keep the nose inside the feathered side of the home story close-ups. */
export function fitRitualFront(pose: Pose, aspect: number, base: number, strength: number) {
  const lens = Math.tan(FOV * Math.PI / 360) * aspect;
  const sinYaw = Math.sin(pose.yaw), cosYaw = Math.cos(pose.yaw);
  const sinPitch = Math.sin(pose.pitch), cosPitch = Math.cos(pose.pitch);
  const inset = 0.84;
  const maxPan = 0.23;
  const front = RITUAL_FRONT.map(([x, y, z]) => {
    const dx = x - pose.x, dz = z - pose.z;
    return {
      lateral: (dx * cosYaw - dz * sinYaw) / lens,
      depth: (dx * sinYaw + dz * cosYaw) * cosPitch + (y - pose.y) * sinPitch,
    };
  });
  let room = base;
  for (const { lateral, depth } of front) room = Math.max(room, depth + Math.max(0.08, -lateral / (inset + maxPan)));
  let shiftX = 0;
  for (const { lateral, depth } of front) shiftX = Math.min(shiftX, inset + lateral / (room - depth));
  return { distance: mix(base, room, strength), shiftX: shiftX * strength };
}

/** Keep the old framing unless the configurator opts into its compact full-car shot. */
export function fitFrame(pose: Pose, aspect: number, zoom = 1, compact = 0, bottomInset = 0) {
  const base = fitDistance(pose, aspect, zoom);
  const wide = clamp((aspect - 1.50) / 0.47);
  const blend = compact * wide * wide * (3 - 2 * wide);
  if (blend <= 0) return { distance: base, pitch: pose.pitch, shiftX: 0, shiftY: 0 };

  const inset = clamp(bottomInset, 0, 0.18);
  // A lower eye line on the shortest stages makes room for the readout
  // without cropping the roof or exaggerating the closest wheel.
  const pitch = mix(pose.pitch, Math.min(pose.pitch, 0.065), blend * clamp(inset * 8));
  const lens = Math.tan(FOV * Math.PI / 360), horizontalLens = lens * aspect;
  const sinYaw = Math.sin(pose.yaw), cosYaw = Math.cos(pose.yaw);
  const sinPitch = Math.sin(pitch), cosPitch = Math.cos(pitch);
  let near = 2.75;
  const samples = SHOWROOM_HULL.map(([x, y, z]) => {
    const dx = x - pose.x, dy = y - pose.y, dz = z - pose.z;
    const along = dx * sinYaw + dz * cosYaw;
    const depth = along * cosPitch + dy * sinPitch;
    near = Math.max(near, depth + 0.4);
    return [(dx * cosYaw - dz * sinYaw) / horizontalLens, (dy * cosPitch - along * sinPitch) / lens, depth];
  });
  function bounds(distance: number) {
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    for (const [x, y, depth] of samples) {
      const perspective = 1 / (distance - depth);
      left = Math.min(left, x * perspective);
      right = Math.max(right, x * perspective);
      bottom = Math.min(bottom, y * perspective);
      top = Math.max(top, y * perspective);
    }
    return { left, right, bottom, top };
  }
  const width = 2 * Math.min(0.94, 0.855 * zoom);
  const height = 2 * (0.955 - inset);
  let far = Math.max(base, 11);
  // Fit both axes; in unusually panoramic hosts height wins over the desired width.
  for (let i = 0; i < 13; i++) {
    const d = (near + far) / 2;
    const { left, right, bottom, top } = bounds(d);
    if (right - left > width || top - bottom > height) near = d;
    else far = d;
  }
  const distance = mix(base, far, blend);
  const { left, right, bottom, top } = bounds(distance);
  const readoutClearance = inset * 0.78;
  return { distance, pitch, shiftX: (left + right) / 2 * blend, shiftY: ((bottom + top) / 2 - readoutClearance) * blend };
}
