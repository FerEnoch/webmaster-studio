import { THREE as T } from './three';
import { AXLES } from './surfaces';

export function studioEnvironment(renderer: object, low: boolean) {
  const room = new T.Scene();
  room.background = new T.Color('#283847');
  const stage = new T.BoxGeometry(1, 1, 1);
  const panels: { position: number[]; scale: number[]; color: number[] }[] = [
    { position: [-1.35, 3.7, 0.6], scale: [5.1, 0.02, 1.34], color: [2.45, 2.71, 3.04] },
    { position: [0.8, 4.4, -1.17], scale: [6.0, 0.02, 0.36], color: [1.35, 1.58, 1.89] },
    { position: [-0.45, 1.36, 4.1], scale: [4.1, 0.8, 0.03], color: [0.99, 1.26, 1.53] },
    { position: [-4.6, 1.38, 0.27], scale: [0.02, 1.27, 2.8], color: [1.56, 1.65, 1.77] },
    { position: [0.6, 1.28, -3.3], scale: [4.8, 0.14, 0.02], color: [1.38, 0.79, 0.48] },
    { position: [4.45, 1.12, -0.2], scale: [0.02, 1.12, 2.94], color: [0.88, 0.98, 1.13] },
    { position: [0, -0.6, 0], scale: [13, 0.02, 13], color: [0.095, 0.107, 0.13] },
  ];
  const materials: { dispose: () => void }[] = [];
  for (const { position, scale, color } of panels) {
    const material = new T.MeshBasicMaterial({ color: new T.Color(...color), toneMapped: false });
    const panel = new T.Mesh(stage, material);
    panel.position.set(...position);
    panel.scale.set(...scale);
    room.add(panel);
    materials.push(material);
  }
  const pmrem = new T.PMREMGenerator(renderer);
  try {
    return pmrem.fromScene(room, 0.055, 0.05, 24, { size: low ? 64 : 128 });
  } finally {
    materialCleanup();
  }
  function materialCleanup() {
    for (const material of materials) material.dispose();
    stage.dispose();
    pmrem.dispose();
  }
}

export function lightCyclorama(scene: { add: (...objects: unknown[]) => void }) {
  const key = new T.DirectionalLight(0xe0edff, 2.05);
  key.position.set(-3.7, 5.2, 2.95);
  const side = new T.DirectionalLight(0xb5cfe0, 1.08);
  side.position.set(2.9, 1.95, 3.75);
  const rim = new T.DirectionalLight(0xffc097, 1.51);
  rim.position.set(1.2, 2.4, -3.5);
  scene.add(key, side, rim);

  // A single alpha floor pass: broad cyclorama light, a softer shadow cast
  // away from the key, and local contact shadows at the actual axle positions.
  const [front, rear] = AXLES;
  const surface = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { exposure: { value: 1 }, axles: { value: new T.Vector4(front.x, front.z, rear.x, rear.z) } },
    vertexShader: `varying vec2 groundPoint;
      varying vec4 floorClip;
      void main() {
        groundPoint = position.xz;
        floorClip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = floorClip;
      }`,
    fragmentShader: `varying vec2 groundPoint;
      varying vec4 floorClip;
      uniform float exposure;
      uniform vec4 axles;
      float gaussian(vec2 q) { return exp(-dot(q, q)); }
      float tireContact(vec2 p, vec2 axle) {
        vec2 d = vec2(p.x, abs(p.y)) - axle;
        float root = gaussian(d * vec2(10.4, 7.6));
        float shoulder = gaussian(d * vec2(4.9, 4.5));
        return 0.63 * shoulder + 0.35 * root;
      }
      void main() {
        vec2 p = groundPoint;
        vec2 q = (p - vec2(-0.36, 0.18)) * vec2(0.237, 0.458);
        float pool = gaussian(q * 1.14) * (1.0 - smoothstep(0.63, 1.14, length(q)));
        vec2 penumbra = p - vec2(0.35, -0.32);
        penumbra.y += 0.11 * penumbra.x;
        float castShadow = exp(-pow(abs(penumbra.x) * 0.438, 3.2)
          - pow(abs(penumbra.y) * 1.17, 2.2)) * 0.70;
        float undercarriage = exp(-pow(abs(p.x) * 0.515, 4.0)
          - pow(abs(p.y + 0.08) * 1.81, 2.3)) * 0.83;
        float contact = max(tireContact(p, axles.xy), tireContact(p, axles.zw));
        float shade = 1.0 - (1.0 - castShadow) * (1.0 - undercarriage) * (1.0 - contact);
        float reflected = gaussian((p - vec2(-0.91, 1.03)) * vec2(0.71, 1.16));
        vec3 floorTint = mix(vec3(0.052, 0.071, 0.088), vec3(0.080, 0.099, 0.119), reflected * 0.68);
        vec3 tint = mix(floorTint, vec3(0.0015, 0.0022, 0.0032), shade);
        vec2 frame = floorClip.xy / floorClip.w;
        // Feather only the floor into the page, not the car. The same fade is
        // baked into the WebP, so its contained image edges stay invisible.
        float feather = (1.0 - smoothstep(0.78, 0.98, abs(frame.x)))
          * (1.0 - smoothstep(0.69, 0.98, -frame.y));
        gl_FragColor = vec4(tint, max(pool * 0.70, shade * 0.93) * feather * exposure);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new T.PlaneGeometry(22, 14).rotateX(-Math.PI / 2);
  const floor = new T.Mesh(geometry, surface);
  floor.position.y = 0.004;
  floor.renderOrder = -1;
  scene.add(floor);
  return { key, side, rim, floor: surface.uniforms.exposure, ground: floor, dispose: () => surface.dispose() };
}
