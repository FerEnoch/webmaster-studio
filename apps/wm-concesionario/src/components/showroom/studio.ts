import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  MathUtils,
} from "three";
import { gsap } from "gsap";
import { coupe } from "./coupe";

const { clamp } = MathUtils;
const views = {
  "Tres cuartos": [0.75, 0.18, 1],
  Frontal: [Math.PI / 2, 0.095, 1.05],
  Lateral: [0, 0.125, 1.04],
  Trasera: [-Math.PI / 2, 0.12, 1.05],
  Llantas: [0.21, 0.085, 0.45],
};
export type View = keyof typeof views;
const anchors: Record<string, number[]> = {
  Llantas: [1.41, 0.36, 0.986],
  Cristales: [0.08, 1.16, 0.76],
  Ópticas: [2.4, 0.555, 0.575],
  Pintura: [-0.94, 0.81, 0.925],
};

function reflections(renderer: WebGLRenderer, compact: boolean) {
  const room = new Scene();
  room.background = new Color(0x333942);
  const box = new BoxGeometry();
  const wall = new MeshBasicMaterial({ color: 0x505762, side: BackSide });
  const shell = new Mesh(box, wall);
  shell.scale.set(18, 10, 15);
  room.add(shell);
  const panel = new MeshBasicMaterial({ color: new Color(3, 3.25, 3.5) });
  for (const [x, y, z, w, h, d] of [
    [0, 4, -1, 10, 0.1, 1.9],
    [0, 3, 4, 9, 0.09, 0.42],
    [-5, 2, -4, 0.2, 3, 7],
    [6, 1, 1, 0.1, 1.4, 6],
    [-3, 1, 6, 1, 3, 0.1],
    [0, 0, -6, 12, 0.5, 0.1],
    [0, 1.1, 7, 13, 0.3, 0.2],
  ]) {
    const light = new Mesh(box, panel);
    light.scale.set(w, h, d);
    light.position.set(x, y, z);
    room.add(light);
  }
  const pmrem = new PMREMGenerator(renderer);
  try {
    return pmrem.fromScene(room, 0.028, 0.1, 30, { size: compact ? 64 : 128 });
  } finally {
    box.dispose();
    panel.dispose();
    wall.dispose();
    pmrem.dispose();
  }
}

// One transparent plane integrates the body and four tire contact patches.
function floorShadow() {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;
      void main(){
        vec2 q=abs(p);
        vec2 tire=(q-vec2(1.41,.81))/vec2(.31,.18);
        float contact=exp(-dot(tire,tire));
        vec2 b=max(q-vec2(1.78,.49),vec2(0.))/vec2(.75,.7);
        gl_FragColor=vec4(.012,.016,.021,min(.98,.93*exp(-2.1*dot(b,b))+.65*contact));
      }`,
  });
  const plane = new Mesh(new PlaneGeometry(7, 4), material);
  plane.rotation.x = -Math.PI / 2;
  return plane;
}

export function studio(
  canvas: HTMLCanvasElement,
  pins: HTMLElement[],
  select: (name: string) => void,
  manual: () => void,
  failed: () => void,
) {
  const compact = innerWidth < 850 || navigator.hardwareConcurrency <= 4;
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context) throw new Error("WebGL 2");
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMappingExposure = 0.87;
  const world = new Scene(),
    camera = new PerspectiveCamera(32, 1, 0.1, 60);
  const abort = new AbortController(),
    { signal } = abort;
  let env: ReturnType<typeof reflections> | undefined;
  let model: ReturnType<typeof coupe>;
  try {
    env = reflections(renderer, compact);
    world.environment = env.texture;
    model = coupe(compact);
  } catch (error) {
    env?.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
    throw error;
  }
  const key = new DirectionalLight(0xfff4dd, 1.9),
    back = new DirectionalLight(0xcadfff, 1.8);
  key.position.set(4, 6, 3);
  back.position.set(-3, 4, -5);
  world.add(model.root, floorShadow(), key, back, new HemisphereLight(0xe4edff, 0x60616a, 1.1));
  const ray = new Raycaster(),
    pointer = new Vector2(),
    center = new Vector3();
  const pose = { yaw: 0.75, pitch: 0.18, zoom: 1, focus: 0 };
  let tween: gsap.core.Tween | undefined,
    frame = 0,
    visible = false,
    disposed = false;
  const render = () => {
    frame = 0;
    if (disposed || document.hidden || !visible || context.isContextLost()) return;
    const distance = Math.max(6.26, 10.1 / camera.aspect) * pose.zoom;
    const r = distance * Math.cos(pose.pitch);
    center.set(1.41 * pose.focus, 0.54 - 0.17 * pose.focus, 0.75 * pose.focus);
    camera.position
      .set(r * Math.sin(pose.yaw), distance * Math.sin(pose.pitch), r * Math.cos(pose.yaw))
      .add(center);
    camera.lookAt(center);
    try {
      renderer.render(world, camera);
    } catch {
      dispose();
      failed();
      return;
    }
    for (const pin of pins) {
      const name = pin.dataset.part!;
      const point = new Vector3(...anchors[name]);
      const front = Math.sin(pose.yaw),
        side = Math.cos(pose.yaw);
      if (side < 0) point.z *= -1;
      if (name === "Ópticas" && front < 0) point.set(-2.39, 0.69, point.z);
      const pos = point.project(camera);
      pin.hidden =
        (name === "Ópticas" ? Math.abs(front) < 0.23 : Math.abs(side) < 0.37) ||
        Math.abs(pos.x) > 0.89 ||
        Math.abs(pos.y) > 0.84 ||
        pose.focus > 0.2;
      pin.style.left = `${50 + pos.x * 50}%`;
      pin.style.top = `${50 - pos.y * 50}%`;
    }
  };
  const draw = () => {
    if (!frame && visible && !document.hidden && !disposed) frame = requestAnimationFrame(render);
  };
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.25 : 1.75, 2048 / w));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) tween?.progress(1);
    draw();
  });
  observer.observe(canvas);
  resize.observe(canvas);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) tween?.progress(1);
      draw();
    },
    { signal },
  );
  function preset(view: View) {
    if (disposed) return;
    tween?.kill();
    const [yaw, pitch, zoom] = views[view];
    const delta = yaw - pose.yaw;
    const next = {
      yaw: pose.yaw + Math.atan2(Math.sin(delta), Math.cos(delta)),
      pitch,
      zoom,
      focus: view === "Llantas" ? 1 : 0,
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !visible || document.hidden) {
      Object.assign(pose, next);
      draw();
    } else tween = gsap.to(pose, { ...next, duration: 0.76, ease: "power3.inOut", onUpdate: draw });
  }
  function adjust(dx = 0, dy = 0, zoom = 0) {
    if (disposed) return;
    tween?.kill();
    if (pose.focus > 0) {
      if (!dx && !dy) {
        pose.zoom = clamp(pose.zoom + zoom, 0.33, 0.87);
        draw();
        return;
      }
      pose.focus = 0;
      pose.zoom = 1;
    }
    pose.yaw += dx;
    pose.pitch = clamp(pose.pitch + dy, 0.055, 0.74);
    pose.zoom = clamp(pose.zoom + zoom, 0.78, 1.36);
    manual();
    draw();
  }
  let drag: { x: number; y: number; id: number; distance: number } | undefined;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (drag || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId, distance: 0 };
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.distance += Math.hypot(dx, dy);
      if (drag.distance > 4) adjust(-dx * 0.009, e.pointerType === "touch" ? 0 : dy * 0.006);
      drag.x = e.clientX;
      drag.y = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener("lostpointercapture", () => (drag = undefined), { signal });
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (drag?.id !== e.pointerId) return;
      const tap = drag.distance <= 4;
      drag = undefined;
      if (!tap) return;
      const rect = canvas.getBoundingClientRect();
      pointer.set(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      );
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObject(model.root, true)[0];
      if (hit) select(hit.object.name);
    },
    { signal },
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (document.activeElement !== canvas || e.ctrlKey) return;
      e.preventDefault();
      adjust(0, 0, Math.sign(e.deltaY) * 0.055);
    },
    { signal, passive: false },
  );
  function dispose() {
    if (disposed) return;
    disposed = true;
    abort.abort();
    resize.disconnect();
    observer.disconnect();
    cancelAnimationFrame(frame);
    tween?.kill();
    const resources = new Set<{ dispose(): void }>();
    world.traverse((obj) => {
      if (obj instanceof Mesh) {
        resources.add(obj.geometry);
        resources.add(obj.material);
      }
    });
    resources.forEach((item) => item.dispose());
    env?.dispose();
    renderer.dispose();
    if (!context?.isContextLost()) renderer.forceContextLoss();
  }
  return {
    preset,
    adjust,
    finish(hex: string) {
      model.paint.color.set(hex);
      draw();
    },
    highlight(part: string) {
      for (const [label, mat] of [
        ["Llantas", model.rim],
        ["Cristales", model.glass],
        ["Pintura", model.paint],
      ] as const)
        mat.emissive.set(label === part ? 0x70410a : 0);
      model.led.emissive.set(part === "Ópticas" ? 0xffc024 : 0xd8edff).multiplyScalar(2);
      model.rear.emissive.set(part === "Ópticas" ? 0xff8a00 : 0xe20b0b);
      draw();
    },
    dispose,
  };
}
