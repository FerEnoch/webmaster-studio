import assert from 'node:assert/strict';
import test from 'node:test';
import { AXLES, FRONT, REAR, TIRE_RADIUS, bodySide, wheelOpening, canopy, deck } from '../src/lib/studio/surfaces.ts';
import { VIEWS, JOURNEY, FOV, cameraAt, fitDistance, fitFrame, zoomBy, resolvePose } from '../src/lib/studio/direction.ts';

test('GT has open wheel wells, tire contact and a mirrored body', () => {
  for (const axle of AXLES) {
    assert.equal(axle.y, TIRE_RADIUS);
    assert.ok(wheelOpening(axle.x) > axle.y + TIRE_RADIUS);
    for (const angle of [-1.05, -0.6, 0, 0.6, 1.05]) {
      const x = axle.x + Math.sin(angle) * TIRE_RADIUS;
      assert.ok(wheelOpening(x) > axle.y + Math.cos(angle) * TIRE_RADIUS);
      const left = bodySide(x, 0, -1);
      const right = bodySide(x, 0, 1);
      assert.deepEqual(left, [right[0], right[1], -right[2]]);
      assert.ok(left[1] >= wheelOpening(x));
    }
  }
  assert.ok(canopy(0, 1, 1)[1] > 1.12);
  assert.ok(canopy(0, 1, 1)[1] < 1.38);
});

test('chapter progress is clamped, distinct, continuous and snaps for reduced motion', () => {
  assert.equal(JOURNEY.length, 5);
  assert.deepEqual(cameraAt(-2), JOURNEY[0]);
  assert.deepEqual(cameraAt(2), JOURNEY[4]);
  const keyframes = JOURNEY.map((pose, index) => {
    assert.deepEqual(cameraAt(index / 4), pose);
    assert.equal(cameraAt((index + 0.12) / 4, true), pose);
    return pose.yaw + ':' + pose.distance;
  });
  assert.equal(new Set(keyframes).size, 5);
  assert.ok(Math.abs(cameraAt(0.249).distance - cameraAt(0.251).distance) < 0.02);
});

test('zoom remains constrained; narrow aspect backs the camera off without stretching the car', () => {
  assert.equal(zoomBy(1, 10), 1.25);
  assert.equal(zoomBy(1, -10), 0.8);
  assert.equal(zoomBy(1, 0), 1);
  assert.ok(fitDistance(VIEWS.general, 0.8) > fitDistance(VIEWS.general, 1.8));
  assert.ok(fitDistance(VIEWS.paint, 1.8) < fitDistance(VIEWS.general, 1.8));
  assert.deepEqual(resolvePose('paint', 1, false, false), VIEWS.paint);
  assert.deepEqual(resolvePose('paint', 1, false, true), VIEWS.paint);
  assert.deepEqual(resolvePose('general', 0, true, false), VIEWS.paint);
});

function projectCar(pose, aspect, { distance, pitch, shiftX, shiftY }) {
  const points = [];
  for (const side of [-1, 1]) {
    for (const x of [FRONT, -2.21, -1.57, -0.93, 0, 0.88, 1.43, 2.09, REAR]) {
      points.push(deck(x, side), bodySide(x, 0, side), bodySide(x, 0.5, side));
    }
    for (const x of [-0.45, 0.2, 0.65]) points.push(canopy(x, 1, side), canopy(x, 0.7, side));
    for (const axle of AXLES) {
      for (const angle of [0, Math.PI / 2, Math.PI, 1.5 * Math.PI]) {
        points.push([axle.x + TIRE_RADIUS * Math.cos(angle), axle.y + TIRE_RADIUS * Math.sin(angle), side * (axle.z + 0.12)]);
      }
    }
  }
  const yaw = pose.yaw, lens = Math.tan(FOV * Math.PI / 360);
  const raster = points.map(([x, y, z]) => {
    const dx = x - pose.x, dy = y - pose.y, dz = z - pose.z;
    const along = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const depth = distance - along * Math.cos(pitch) - dy * Math.sin(pitch);
    assert.ok(depth > 0.07, 'the near plane stays outside the vehicle');
    return [(dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (depth * lens * aspect) - shiftX,
      (dy * Math.cos(pitch) - along * Math.sin(pitch)) / (depth * lens) - shiftY];
  });
  return { width: (Math.max(...raster.map(([x]) => x)) - Math.min(...raster.map(([x]) => x))) / 2, raster };
}

test('wide and shallow configurators fill the frame without clipping the GT', () => {
  for (const [aspect, bottomInset] of [[2.16, 0], [2.39, 0.133]]) {
    for (const [name, pose] of [['general', VIEWS.general], ['side', VIEWS.side]]) {
      const { width, raster } = projectCar(pose, aspect, fitFrame(pose, aspect, 1, 1, bottomInset));
      assert.ok(width >= 0.80 && width <= 0.88, `${name} at ${aspect}: car takes ${Math.round(width * 100)}% of the width`);
      assert.ok(raster.every(([x, y]) => Math.abs(x) < 0.98 && y > -1 + 2 * bottomInset && y < 0.98),
        'the roof, tires and body stay inside the picture and clear of the hotspot readout');
    }
  }
  for (const yaw of [-2.6, -1.6, -0.7, 0.6, 1.55, 2.4]) {
    const pose = { ...VIEWS.general, yaw };
    const { raster } = projectCar(pose, 3.05, fitFrame(pose, 3.05, 1.25, 1));
    assert.ok(raster.every(([x, y]) => Math.abs(x) < 0.99 && Math.abs(y) < 0.99), `drag and zoom at yaw ${yaw} stay inside the frame`);
  }
});

test('hero turns at a constant rate across the seam and joins the first shot from either side', async () => {
  const { advanceHeroTurn, homeTurn, HERO_TURN_MS } = await import('../src/lib/studio/direction.ts');
  const step = HERO_TURN_MS / 16;
  const phases = Array.from({ length: 17 }, (_, i) => advanceHeroTurn(0, i * step));
  assert.equal(new Set(phases.slice(0, -1)).size, 16);
  assert.equal(phases.at(-1), 0);
  assert.ok(phases.some((angle) => angle > 2) && phases.some((angle) => angle < -2));
  for (const phase of phases) {
    const hero = homeTurn(phase, 0);
    const middle = homeTurn(phase, 0.5);
    const story = homeTurn(phase, 1);
    assert.ok(Math.abs(hero.pose.yaw + hero.rotation - VIEWS.general.yaw) < 1e-10);
    assert.ok(Math.abs(middle.rotation - hero.rotation) <= Math.PI / 2);
    assert.deepEqual(story, { pose: VIEWS.general, rotation: 0 });
  }
  const elapsed = [step, step, step].reduce(advanceHeroTurn, 0);
  assert.ok(Math.abs(elapsed - advanceHeroTurn(0, 3 * step)) < 1e-10);
});

test('cinematic framing and inspection keep their established camera distance', () => {
  for (const [pose, aspect] of [[VIEWS.general, 1.3], [VIEWS.paint, 2.4]]) {
    assert.deepEqual(fitFrame(pose, aspect), { distance: fitDistance(pose, aspect), pitch: pose.pitch, shiftX: 0, shiftY: 0 });
  }
});
