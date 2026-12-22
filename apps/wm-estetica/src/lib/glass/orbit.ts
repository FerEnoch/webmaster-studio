import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

const tau = 2 * Math.PI;

// Three unequal loops. Lifting alternate crossings keeps the ribbon continuous.
function path(t: number) {
  const r = 1 + 0.1 * Math.sin(t + 0.6);
  return new Vector3(
    (0.51 * Math.sin(t) + 1.22 * Math.sin(2 * t)) * r,
    (0.59 * Math.cos(t) - 1.22 * Math.cos(2 * t)) * r,
    0.65 * Math.tanh(1.5 * Math.sin(3 * t)) + 0.045 * Math.cos(2 * t),
  );
}

export function orbit(rings: number, sides: number) {
  const positions: number[] = [];
  const indices: number[] = [];
  const up = new Vector3(0, 0, 1);
  for (let i = 0; i < rings; i++) {
    const t = tau * i / rings;
    const center = path(t);
    const tangent = path(t + 0.001).sub(path(t - 0.001)).normalize();
    const across = up.clone().cross(tangent).normalize();
    across.applyAxisAngle(tangent, 0.64 * Math.cos(t * 3 - 0.8) + t + 0.35);
    const depth = tangent.clone().cross(across);
    const width = 0.39 - 0.083 * Math.cos(3 * t + 0.4) + 0.04 * Math.sin(t);
    for (let j = 0; j < sides; j++) {
      const a = tau * j / sides;
      // A gently fluted, lenticular section catches the strip lights along the fold.
      const flute = 1 + 0.018 * Math.cos(6 * a + t * 3) + 0.045 * Math.sin(3 * a + t);
      const p = center.clone()
        .addScaledVector(across, width * Math.cos(a) * flute)
        .addScaledVector(depth, (0.25 + 0.04 * Math.sin(t * 3)) * Math.sin(a) * flute);
      positions.push(p.x, p.y, p.z);
      const here = i * sides;
      const next = ((i + 1) % rings) * sides;
      const b = (j + 1) % sides;
      indices.push(here + j, here + b, next + j, next + j, here + b, next + b);
    }
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute("position", new Float32BufferAttribute(positions, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  mesh.center();
  return mesh;
}
