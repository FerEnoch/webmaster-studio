import { THREE as T } from './three';
import {
  AXLES, CABIN_FRONT, CABIN_REAR, FRONT, REAR, TIRE_RADIUS, bodySide, canopy, deck, fascia, mix,
  type Point, type Side,
} from './surfaces';
import type { Materials } from './materials';

type Surface = (u: number, v: number) => Point;
const SIDES: Side[] = [-1, 1];

export function buildGT(m: Materials, low: boolean) {
  const car = new T.Group();
  const occluders = new T.Group();
  car.add(occluders);
  const density = low ? 0.65 : 1;
  const resolution = (n: number) => Math.max(2, Math.round(n * density));

  function mesh(geometry: object, material: object, parent = car) {
    const part = new T.Mesh(geometry, material);
    parent.add(part);
    return part;
  }

  function patch(surface: Surface, nu: number, nv: number, material: object, flip = false, parent = car, exact = false) {
    const w = exact ? nu : resolution(nu), h = exact ? nv : resolution(nv);
    const vertices = [], indices = [];
    for (let i = 0; i <= w; i++) {
      for (let j = 0; j <= h; j++) {
        vertices.push(...surface(i / w, j / h));
        if (i === w || j === h) continue;
        const a = i * (h + 1) + j, b = a + h + 1;
        indices.push(...(flip ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, b, b + 1, a + 1]));
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return mesh(geo, material, parent);
  }

  function line(points: Point[], radius: number, material: object, parent = car) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    return mesh(new T.TubeGeometry(curve, resolution(points.length * 3), radius, low ? 5 : 8, false), material, parent);
  }

  function trace(fn: (t: number) => Point, radius: number, material: object, n = 20, parent = car) {
    return line(Array.from({ length: n + 1 }, (_, i) => fn(i / n)), radius, material, parent);
  }

  // Longitudinal sampling is shared across the deck and wings so seam vertices match.
  const stations = 164;
  const cross = resolution(24);
  const station = (u: number) => mix(FRONT, REAR, u);
  const shell = [patch((u, v) => {
    const x = station(u);
    if (v < 0.25) return bodySide(x, 4 * v, -1);
    if (v > 0.75) return bodySide(x, 4 * (1 - v), 1);
    return deck(x, 4 * v - 2);
  }, resolution(stations), 4 * cross, m.paint, true, occluders, true).geometry];
  for (const side of SIDES) {
    patch((u, v) => {
      const [x, y, z] = bodySide(station(u), 0, side);
      return [x, y - 0.018 * Math.sin(v * Math.PI) - 0.009 * v, z - side * v * 0.135];
    }, stations, 6, m.carbon, side > 0);

    for (const axle of AXLES) {
      trace((t) => {
        const [x, y, z] = bodySide(axle.x + mix(-0.434, 0.434, t), 0, side);
        return [x, y + 0.004, z + side * 0.001];
      }, 0.0074, m.trim, 37);
    }
    trace((t) => {
      const x = mix(-0.98, 0.97, t);
      const [px, y, z] = bodySide(x, 0.081, side);
      return [px, y - 0.022, z + side * 0.019 * Math.sin(Math.PI * t)];
    }, 0.017, m.carbon);

    // A door shut-line projected on the skin, ending at the glass belt.
    const door: [number, number][] = [
      [-0.72, 0.993], [-0.76, 0.85], [-0.822, 0.54], [-0.816, 0.31], [-0.78, 0.19], [-0.66, 0.145],
      [-0.38, 0.143], [0, 0.146], [0.37, 0.155], [0.72, 0.17], [0.89, 0.25], [0.929, 0.43],
      [0.873, 0.63], [0.784, 0.85], [0.747, 0.99],
    ];
    line(door.map(([x, v]) => {
      const [px, y, z] = bodySide(x, v, side);
      return [px, y, z + side * 0.0028];
    }), 0.005, m.seam);
    trace((t) => {
      const [x, y, z] = bodySide(mix(0.46, 0.66, t), 0.852 + 0.018 * Math.sin(t * Math.PI), side);
      return [x, y, z + side * 0.006];
    }, 0.0093, m.trim, 7);

    // Quarter-panel air extraction, with dark recessed web and three metal fins.
    patch((u, v) => {
      const x = mix(-1.018, -0.825, u), q = Math.sin(u * Math.PI) ** 0.67;
      const p = bodySide(x, 0.65 - 0.33 * u + q * (v - 0.5) * 0.13, side);
      p[2] += side * 0.004;
      return p;
    }, 18, 4, m.optic, side < 0);
    trace((u) => {
      const t = mix(0.12, 0.91, u);
      const p = bodySide(mix(-1.018, -0.825, t), 0.65 - 0.33 * t, side);
      p[2] += side * 0.008;
      return p;
    }, 0.004, m.trim, 8);

    // Mirror: sculpted fairing and a short, raked mount, not a protruding sphere.
    line([[-0.573, 0.849, side * 0.689], [-0.514, 0.897, side * 0.796], [-0.487, 0.917, side * 0.849]], 0.017, m.carbon);
    const mirror = mesh(new T.SphereGeometry(1, 20, 10), m.trim);
    mirror.position.set(-0.525, 0.928, side * 0.858);
    mirror.scale.set(0.108, 0.039, 0.089);
    mirror.rotation.y = side * 0.26;
    const reflect = mesh(new T.CircleGeometry(1, 26), m.machined);
    reflect.rotation.y = Math.PI / 2 + side * 0.26;
    reflect.position.set(-0.442, 0.929, side * 0.838);
    reflect.scale.set(0.072, 0.030, 1);
  }

  for (const end of ['front', 'rear'] as const) {
    const front = end === 'front', sign = front ? -1 : 1;
    shell.push(patch((u, v) => fascia(end, 2 * u - 1, v), 2 * cross, cross, m.paint, !front, occluders, true).geometry);
    const offsetFascia = (z: number, v: number, offset = 0.012) => {
      const p = fascia(end, z, v);
      p[0] += sign * offset;
      return p;
    };
    patch((u, v) => {
      const q = 2 * u - 1, taper = Math.sin(u * Math.PI) ** 0.35;
      return offsetFascia(q * (front ? 0.73 : 0.82), (front ? 0.315 : 0.175) + taper * (v - 0.5) * (front ? 0.41 : 0.23));
    }, 48, 13, m.optic, !front);
    trace((u) => offsetFascia(mix(-0.98, 0.98, u), 0.07 + 0.06 * Math.abs(2 * u - 1) ** 4, 0.022), 0.022, m.carbon, 24);
    if (front) {
      for (const v of [0.15, 0.22, 0.31, 0.41]) {
        trace((u) => offsetFascia(mix(-0.648, 0.648, u), v, 0.018), 0.0055, m.trim, 22);
      }
      for (const u of [-0.56, -0.28, 0, 0.28, 0.56]) {
        trace((t) => offsetFascia(u + (t - 0.5) * 0.041, mix(0.145, 0.45 - 0.04 * Math.abs(u), t), 0.021), 0.0065, m.carbon, 6);
      }
      for (const side of SIDES) {
        patch((u, v) => offsetFascia(side * mix(0.748, 0.991, u),
          0.29 + 0.11 * u + (v - 0.5) * 0.54 * Math.sin(u * Math.PI) ** 0.52), 19, 10, m.optic, side < 0);
        trace((u) => offsetFascia(side * mix(0.78, 0.984, u), 0.31 + 0.10 * u, 0.024), 0.006, m.trim, 12);
      }
    } else {
      for (const side of SIDES) {
        trace((u) => offsetFascia(side * mix(0.04, 0.962, u), 0.797 + 0.085 * u ** 3, 0.012), 0.022, m.optic);
        trace((u) => offsetFascia(side * mix(0.065, 0.949, u), 0.803 + 0.085 * u ** 3, 0.027), 0.010, m.tail);
        trace((u) => offsetFascia(side * mix(0.44, 0.925, u), 0.747 + 0.087 * u ** 3, 0.009), 0.0048, m.tail);
        for (const t of [0.64, 0.765]) {
          const housing = mesh(new T.CylinderGeometry(0.049, 0.048, 0.078, 20, 1, true), m.trim);
          housing.rotation.z = Math.PI / 2;
          housing.position.set(2.17, 0.239, side * t);
          const black = mesh(new T.CircleGeometry(0.047, 20), m.liner);
          black.rotation.y = Math.PI / 2;
          black.position.set(2.183, 0.239, side * t);
        }
      }
      for (const u of [-0.46, -0.24, 0.24, 0.46]) {
        trace((t) => [mix(1.94, 2.21, t), mix(0.135, 0.207, t), u], 0.012, m.carbon, 7);
      }
    }
  }

  // Average seam normals over the adjoining bumper and body edges. The
  // vertices coincide but stay in separate panels for the parametric details.
  smoothJoins(shell, resolution(stations), cross);

  for (const side of SIDES) {
    // Headlights are inlaid in the fender, with a discrete double projector.
    const lamp = (u: number, v: number, lift: number) => {
      const width = Math.sin(u * Math.PI) ** 0.48;
      const p = deck(mix(-2.308, -1.744, u), side * (0.649 + 0.228 * u + (v - 0.42) * 0.195 * width));
      p[1] += lift;
      return p;
    };
    patch((u, v) => lamp(u, v, 0.005), 28, 12, m.optic, side > 0);
    trace((u) => lamp(mix(0.024, 0.965, u), 0.84, 0.013), 0.0083, m.running);
    trace((u) => lamp(mix(0.045, 0.615, u), 0.28, 0.011), 0.0043, m.projector);
    for (const u of [0.31, 0.5, 0.69]) {
      trace((v) => lamp(u, mix(0.41, 0.67, v), 0.014), 0.014 - u * 0.006, m.projector, 5);
    }
    trace((u) => {
      const p = deck(mix(-2.32, -0.965, u), side * (0.55 + 0.127 * Math.sin(Math.PI * u * 0.86)));
      p[1] += 0.0023;
      return p;
    }, 0.0045, m.seam);
    trace((u) => {
      const p = deck(mix(1.7, 2.264, u), side * (0.49 + 0.265 * u));
      p[1] += 0.0025;
      return p;
    }, 0.004, m.seam, 10);
  }

  // Cockpit surface, paint roof/cant rails, glass with a raked windscreen seam.
  for (const side of SIDES) {
    patch((u, v) => canopy(mix(CABIN_FRONT, CABIN_REAR, u), v, side), 68, 32, m.glass, side < 0, occluders);
    const lifted = (x: number, t: number) => {
      const p = canopy(x, t, side);
      p[1] += 0.0028;
      p[2] += side * 0.0028 * (1 - t);
      return p;
    };
    const aPillar = (t: number) => mix(-0.785, -0.185, t ** 1.19);
    const cPillar = (t: number) => mix(1.47, 0.715, t ** 0.89);
    patch((u, v) => {
      const t = mix(0.66, 1, v);
      return lifted(mix(aPillar(t), cPillar(t), u), t);
    }, 40, 18, m.paint, side < 0);
    for (const edge of [aPillar, cPillar]) {
      patch((u, v) => lifted(edge(v) + mix(-0.018, edge === cPillar ? 0.074 * (1 - v) + 0.018 : 0.023, u), v), 4, 32, m.paint, side < 0);
      trace((u) => lifted(edge(u) - 0.019, u), 0.005, m.trim, 26);
    }
    trace((u) => lifted(mix(aPillar(0.666), cPillar(0.666), u), 0.666), 0.008, m.trim, 26);
    trace((u) => lifted(mix(-0.935, 1.74, u), 0.025), 0.0083, m.trim, 32);
    patch((u, v) => lifted(mix(0.34, 0.418, u) - 0.086 * v, v * 0.675), 3, 24, m.optic, side < 0);
    trace((t) => lifted(mix(-0.956, -0.86, t), 0.55 + 0.45 * t), 0.004, m.carbon, 10);
    // The inset shoulder encloses the cockpit below the glazing.
    patch((u, v) => {
      const x = mix(CABIN_FRONT, CABIN_REAR, u);
      const a = canopy(x, 0, side), b = deck(x, side * 0.7);
      return [x, mix(b[1] - 0.015, a[1], v), mix(b[2] + side * 0.008, a[2], v)];
    }, 64, 5, m.carbon, side < 0);
  }

  // The undertray overlaps the tub backs but never reaches the spinning tires.
  patch((u, v) => [mix(-2.21, 2.17, u), 0.176, mix(-0.73, 0.73, v)], 8, 5, m.well, true);
  for (const [start, end] of [[FRONT, AXLES[0].x - 0.454], [AXLES[1].x + 0.454, REAR]]) {
    // Close each bumper below the overhang so low shots can't pick up a lit
    // surface on the far side through the foot of the wheel opening.
    patch((u, v) => {
      const x = mix(start, end, u);
      const [px, y, z] = bodySide(x, 0, 1);
      const spread = 2 * v - 1;
      return [px, y - 0.013 - 0.021 * (1 - spread ** 2) * Math.sin(Math.PI * u), spread * (z - 0.014)];
    }, 23, 12, m.well, true);
  }
  for (const axle of AXLES) for (const side of SIDES) {
    wheelWell(axle, side);
    wheel(axle.x, axle.y, side * axle.z, side);
  }

  function wheelWidth(x: number) { return x > 0 ? 0.126 : 0.112; }

  function wheelWell(axle: (typeof AXLES)[number], side: Side) {
    const innerZ = side * (axle.z - wheelWidth(axle.x) - 0.065);
    const lower = 0.124;
    const edge = (u: number) => bodySide(axle.x + mix(-0.46, 0.46, u), 0, side);
    // A curved roof meets the body lip. The vertical backing and its two
    // returns close the sightlines to the floor and opposite side of the GT.
    patch((u, v) => {
      const [x, y, z] = edge(u);
      return [x, y - 0.009 + 0.013 * Math.sin(v * Math.PI), mix(z - side * 0.135, innerZ, v)];
    }, 46, 5, m.well, side > 0);
    patch((u, v) => {
      const [x, y] = edge(u);
      return [x, mix(lower, y - 0.009, v), innerZ];
    }, 46, 4, m.well, side < 0);
    for (const end of [0, 1]) {
      const [x, y, z] = edge(end);
      patch((u, v) => [x + (end === 0 ? -1 : 1) * 0.017 * u,
        mix(lower + 0.057 * u, y - 0.009, v), mix(innerZ, z - side * 0.121, u)],
      5, 4, m.well, (end === 0) === (side > 0));
    }
  }

  function wheel(x: number, y: number, z: number, side: Side) {
    const group = new T.Group();
    group.position.set(x, y, z);
    group.rotation.x = Math.PI / 2 * side;
    car.add(group);
    const width = wheelWidth(x);
    const revolve = (contour: number[][], material: object) =>
      mesh(new T.LatheGeometry(contour.map(([r, s]) => new T.Vector2(r, s)), resolution(72)), material, group);
    // The local Y axis is the wheel axle; positive Y is always outboard.
    const tire = revolve([
      [0.236, -width], [0.28, -width - 0.004], [0.318, -width - 0.001], [0.341, -width + 0.017],
      [0.353, -width + 0.041], [TIRE_RADIUS, -0.045], [TIRE_RADIUS, 0.056], [0.351, width - 0.03],
      [0.341, width - 0.014], [0.319, width], [0.288, width + 0.006], [0.264, width + 0.005],
      [0.246, width], [0.231, width - 0.014], [0.231, -width], [0.236, -width],
    ], m.rubber);
    occluders.attach(tire);
    revolve([[0.275, width + 0.003], [0.275, width + 0.006], [0.28, width + 0.008], [0.282, width + 0.003]], m.rubberStamp);
    revolve([[0.315, width - 0.002], [0.316, width + 0.001], [0.32, width + 0.0015], [0.321, width - 0.002]], m.rubberStamp);
    revolve([[0.228, -width + 0.02], [0.229, width - 0.008], [0.24, width + 0.004],
      [0.251, width + 0.006], [0.258, width], [0.254, width - 0.02], [0.244, -width + 0.02]].reverse(), m.wheel);
    revolve([[0.24, width + 0.004], [0.242, width + 0.008], [0.249, width + 0.007], [0.251, width + 0.005]].reverse(), m.machined);
    const disk = (r: number, depth: number, at: number, material: object) => {
      const drum = mesh(new T.CylinderGeometry(r, r, depth, resolution(50)), material, group);
      drum.position.y = at;
    };
    const faceY = width - 0.058;
    disk(0.211, 0.024, faceY - 0.013, m.rotorEdge);
    const face = mesh(new T.RingGeometry(0.103, 0.2095, resolution(72)), m.rotor, group);
    face.rotation.x = -Math.PI / 2;
    face.position.y = faceY;
    revolve([[0.061, width - 0.025], [0.074, width - 0.027], [0.089, faceY + 0.011],
      [0.105, faceY + 0.003], [0.108, faceY - 0.001]], m.hub);
    disk(0.073, 0.032, width - 0.019, m.hub);
    disk(0.041, 0.016, width + 0.001, m.machined);
    disk(0.031, 0.017, width + 0.004, m.trim);

    // Cast bridge straddles the friction ring, behind the spokes and inside
    // the barrel. Locate it on the inboard side of each axle's wheel center.
    const angle = x < 0 ? 0.55 : 2.58;
    const polar = (radius: number, offset: number): [number, number] =>
      [radius * Math.cos(angle + offset), side * radius * Math.sin(angle + offset)];
    const casting = new T.Shape();
    casting.moveTo(...polar(0.181, -0.24));
    casting.quadraticCurveTo(...polar(0.190, -0.34), ...polar(0.214, -0.31));
    casting.quadraticCurveTo(...polar(0.232, 0), ...polar(0.214, 0.31));
    casting.quadraticCurveTo(...polar(0.190, 0.34), ...polar(0.181, 0.24));
    casting.quadraticCurveTo(...polar(0.193, 0), ...polar(0.181, -0.24));
    const bridge = new T.ExtrudeGeometry(casting, { depth: 0.038, bevelThickness: 0.003,
      bevelSize: 0.003, bevelSegments: 2, curveSegments: 6 });
    bridge.rotateX(-Math.PI / 2);
    const caliper = mesh(bridge, m.brake, group);
    caliper.position.y = width - 0.081;
    for (const offset of [-0.21, 0.21]) {
      const [pinX, pinZ] = polar(0.205, offset);
      const pin = mesh(new T.CylinderGeometry(0.005, 0.006, 0.006, 8), m.trim, group);
      pin.position.set(pinX, width - 0.04, -pinZ);
    }
    if (!low) {
      // Dark drilling marks are batched into one mesh per rotor.
      const vertices: number[] = [];
      for (let i = 0; i < 12; i++) for (const r of [0.148, 0.172, 0.195]) {
        const a = i * Math.PI / 6 + r * 9;
        const cx = r * Math.cos(a), cz = r * Math.sin(a), drillY = faceY + 0.0007;
        for (let j = 0; j < 7; j++) {
          const from = j * Math.PI * 2 / 7, to = (j - 1) * Math.PI * 2 / 7, radius = 0.0036;
          vertices.push(cx, drillY, cz, cx + radius * Math.cos(from), drillY, cz + radius * Math.sin(from),
            cx + radius * Math.cos(to), drillY, cz + radius * Math.sin(to));
        }
      }
      const drilled = new T.BufferGeometry();
      drilled.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      drilled.computeVertexNormals();
      mesh(drilled, m.rotorEdge, group);
    }
    for (let i = 0; i < 5; i++) {
      const theta = i * 2 * Math.PI / 5;
      const lug = mesh(new T.CylinderGeometry(0.009, 0.01, 0.013, 6), m.machined, group);
      lug.position.set(Math.cos(theta) * 0.055, width - 0.003, Math.sin(theta) * 0.055);
      for (const fork of [-1, 1]) {
        const spoke = (u: number, v: number, backing = 0): Point => {
          const r = mix(0.064, 0.243, u);
          const sweep = theta + fork * mix(0.045, 0.204, u) + 0.104 * u + (v - 0.5) * mix(0.215, 0.082, u);
          return [Math.cos(sweep) * r, width - mix(0.031, 0.003, u) - backing, Math.sin(sweep) * r];
        };
        patch((u, v) => spoke(u, v), 8, 3, m.spoke, true, group);
        for (const edge of [0, 1]) {
          patch((u, v) => spoke(u, edge, v * 0.014), 8, 3, m.wheel, edge === 0, group);
        }
      }
    }
  }

  return { car, occluders };
}

function smoothJoins(shell: InstanceType<typeof T.BufferGeometry>[], length: number, cross: number) {
  const groups = new Map<string, { normal: InstanceType<typeof T.Float32BufferAttribute>; index: number }[]>();
  function add(geo: (typeof shell)[number], index: number) {
    const p = geo.getAttribute('position'), normal = geo.getAttribute('normal');
    const key = [p.getX(index), p.getY(index), p.getZ(index)].map((v) => Math.round(v * 1e5)).join(':');
    const group = groups.get(key) ?? [];
    group.push({ normal, index });
    groups.set(key, group);
  }
  for (let i = 0; i <= 4 * cross; i++) {
    add(shell[0], i);
    add(shell[0], length * (4 * cross + 1) + i);
  }
  for (const cap of shell.slice(1)) {
    for (let i = 0; i <= 2 * cross; i++) add(cap, i * (cross + 1) + cross);
    for (let j = 0; j < cross; j++) {
      add(cap, j);
      add(cap, 2 * cross * (cross + 1) + j);
    }
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const sum = new T.Vector3();
    for (const { normal, index } of group) {
      sum.x += normal.getX(index);
      sum.y += normal.getY(index);
      sum.z += normal.getZ(index);
    }
    sum.normalize();
    for (const { normal, index } of group) normal.setXYZ(index, sum.x, sum.y, sum.z);
  }
}
