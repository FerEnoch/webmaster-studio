import {
  ACESFilmicToneMapping, Color, DirectionalLight, Mesh, PerspectiveCamera,
  Scene, SRGBColorSpace, WebGLRenderer,
} from "three";
import { orbit } from "./orbit";
import { blownGlass, lightTent } from "./material";

const palettes = {
  lumen: { color: "#ffb3be", light: "#ffe7d2", angle: 0, roll: -0.32, size: 1 },
  estetica: { color: "#ffad74", light: "#ffc28b", angle: 0.085, roll: 0.12, size: 1.02 },
  yoga: { color: "#99d3ac", light: "#aed5b8", angle: -0.12, roll: -0.65, size: 1.01 },
};

export function createScene(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, host: HTMLElement) {
  const mobile = matchMedia("(max-width: 700px), (pointer: coarse)").matches;
  const full = !mobile && innerWidth >= 1180 && navigator.hardwareConcurrency >= 6;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.93;
  renderer.transmissionResolutionScale = 0.5;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  // Leave room for the entire silhouette at the extremes of tilt and scroll.
  camera.position.z = 9.72;
  const map = lightTent();
  scene.environment = map;
  const glass = blownGlass(map, full);
  const standardMesh = () => orbit(208, 40);
  const ribbon = new Mesh(full ? orbit(288, 56) : mobile ? orbit(144, 32) : standardMesh(), glass.material);
  const key = new DirectionalLight(0xfff0db, 2.3);
  key.position.set(-3, 4, 3);
  const edge = new DirectionalLight(0xffb7c0, 3.4);
  edge.position.set(4, 2, -2);
  scene.add(ribbon, key, edge);

  const target = new Color();
  const pointer = { x: 0, y: 0 };
  let failed = false;
  let economy = false;
  renderer.debug.onShaderError = () => { failed = true; };
  function resize() {
    const width = canvas.clientWidth;
    if (!width) return;
    const pixelLimit = economy ? 640 : 1500;
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.2 : full ? 1.7 : 1.35, pixelLimit / width));
    renderer.setSize(width, width, false);
  }

  let seconds = 0;
  let slowFrames = 0;
  function draw(dt: number, still: boolean) {
    // A large screen and many CPU cores don't guarantee a fast GPU. Drop the
    // extra transmission pass after sustained lag, retaining the GLSL refraction.
    if (!economy) {
      slowFrames = !still && dt > 0.075 ? slowFrames + 1 : 0;
      if (slowFrames >= 6) {
        economy = true;
        glass.material.transmission = 0;
        if (full) {
          ribbon.geometry.dispose();
          ribbon.geometry = standardMesh();
        }
        resize();
      }
    }
    const state = palettes[host.dataset.tone as keyof typeof palettes] ?? palettes.lumen;
    const k = still || !seconds ? 1 : 1 - Math.exp(-dt * 4.6);
    if (!still) seconds += dt;
    const clock = still ? 0 : seconds * (mobile ? .65 : 1);
    const travel = still ? 0 : Number(host.style.getPropertyValue("--travel"));
    const turn = still ? 0 : pointer.x * 0.28 + Math.sin(clock * 0.39) * 0.14;
    const tilt = still ? 0 : pointer.y * 0.2 + Math.sin(clock * 0.32) * 0.105;
    ribbon.rotation.x += (0.03 + tilt + travel * 0.33 - ribbon.rotation.x) * k;
    ribbon.rotation.y += (-0.13 + turn - ribbon.rotation.y) * k;
    ribbon.rotation.z += (state.roll - travel * 0.37 + 0.045 * Math.sin(clock * 0.31) - ribbon.rotation.z) * k;
    const expansion = host.dataset.tone === "yoga" ? .018 : .009;
    ribbon.scale.setScalar(ribbon.scale.x + (state.size + Math.sin(clock * 0.5) * expansion - ribbon.scale.x) * k);
    glass.angle.value += (state.angle + Math.sin(clock * 0.2) * 0.016 - glass.angle.value) * k;
    glass.tint.value.lerp(target.set(state.color), k);
    edge.color.lerp(target.set(state.light), k);
    renderer.render(scene, camera);
    return !failed && !gl.isContextLost() && renderer.info.render.triangles > 0;
  }
  return {
    resize, pointer, draw, interval: mobile ? 1000 / 24 : 1000 / 36,
    destroy() {
      ribbon.geometry.dispose();
      glass.material.dispose();
      map.dispose();
      renderer.dispose();
    },
  };
}
