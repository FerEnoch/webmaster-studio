import * as THREE from 'three';
import { gsap } from 'gsap';
import { architecture, elevation, lift, scale, viewFor, type Point } from './architecture';

export function mountModel(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  visibleLayer: HTMLElement,
  onPick: (id: number) => void,
  isTour: boolean,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-16, 16, 11, -11, 0.1, 120);
  camera.position.set(0.6 * lift * 48, elevation * 48, 0.8 * lift * 48);
  camera.lookAt(0, 0, 0);
  const main = new THREE.DirectionalLight(0xfff7e5, 2.18);
  main.position.set(-8, 18, 9);
  main.castShadow = true;
  Object.assign(main.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 55 });
  main.shadow.bias = -0.0004;
  main.shadow.normalBias = 0.025;
  main.shadow.radius = 3;
  const compact = canvas.clientWidth < 540;
  const size = compact ? 512 : canvas.clientWidth < 850 ? 1024 : 2048;
  main.shadow.mapSize.set(size, size);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const fill = new THREE.DirectionalLight(0xd8e4ff, 0.55);
  fill.position.set(12, 6, -8);
  scene.add(main, fill, new THREE.HemisphereLight(0xf7fbff, 0xe6dcc7, 1.72));
  const shapes = {
    box: new THREE.BoxGeometry(),
    column: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    crown: new THREE.IcosahedronGeometry(0.5, compact ? 0 : 1),
    spire: new THREE.ConeGeometry(0.5, 1, 9),
  };
  const material = new THREE.MeshStandardMaterial({ roughness: 0.87, metalness: 0.015 });
  const parts = architecture(compact);
  const batches = new Map<string, typeof parts>();
  for (const part of parts) {
    const key = part.group + '-' + part.layer + '-' + part.shape;
    const batch = batches.get(key) ?? [];
    batch.push(part);
    batches.set(key, batch);
  }
  const meshes: THREE.InstancedMesh[] = [];
  const surfaces: THREE.InstancedMesh[] = [];
  const transform = new THREE.Object3D();
  for (const batch of batches.values()) {
    const { shape, layer, group } = batch[0];
    const mesh = new THREE.InstancedMesh(shapes[shape], material, batch.length);
    mesh.castShadow = layer > 0;
    mesh.receiveShadow = true;
    mesh.userData = { layer, group };
    batch.forEach(({ at, size, color }, i) => {
      transform.position.set(...at);
      transform.scale.set(...size);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, new THREE.Color(color));
    });
    scene.add(mesh);
    meshes.push(mesh);
    if (group >= 0) surfaces.push(mesh);
  }
  const pointer = new THREE.Vector2(),
    raycaster = new THREE.Raycaster();
  function hit(event: PointerEvent | MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    );
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(surfaces, false)[0]?.object.userData.group;
  }
  function select(event: MouseEvent) {
    const id = hit(event);
    if (id !== undefined) onPick(id);
  }
  function hover(event: PointerEvent) {
    if (event.pointerType === 'mouse') canvas.style.cursor = hit(event) !== undefined ? 'pointer' : '';
  }
  if (!isTour) {
    canvas.addEventListener('click', select);
    canvas.addEventListener('pointermove', hover);
  }
  const view = { ...viewFor(), build: 0, roof: 0 };
  let active = -1,
    playing = true,
    disposed = false;
  let motion: gsap.core.Tween | undefined;
  function draw() {
    if (!playing || disposed || context.isContextLost()) return;
    const { zoom, x, y, build } = view;
    const cx = -x / (scale * zoom),
      cy = (y / zoom + 30) / scale;
    const halfW = 450 / (scale * zoom),
      halfH = 300 / (scale * zoom);
    Object.assign(camera, { left: cx - halfW, right: cx + halfW, top: cy + halfH, bottom: cy - halfH });
    camera.updateProjectionMatrix();
    for (const mesh of meshes) {
      const { layer, group } = mesh.userData;
      const amount = layer === 0 ? 1 : Math.max(0.02, Math.min(1, (build - (layer - 1) * 0.11) * 1.54));
      mesh.scale.y = amount;
      mesh.position.y = layer === 3 && group === active ? view.roof : 0;
    }
    visibleLayer.style.transform = 'translate(' + x / 9 + '%,' + y / 6 + '%) scale(' + zoom + ')';
    visibleLayer.style.setProperty('--pin-scale', String(1 / zoom));
    renderer.render(scene, camera);
  }
  function resize() {
    if (disposed || !canvas.clientWidth || !playing) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, canvas.clientWidth < 540 ? 1.35 : 1.8));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
  }
  function move(target: Point | undefined, group: number, reduced: boolean, initial = false) {
    motion?.kill();
    active = group;
    const dest = { ...viewFor(target, isTour), build: 1, roof: group >= 0 ? 0.48 : 0 };
    if (reduced) {
      Object.assign(view, dest);
      draw();
      return;
    }
    motion = gsap.to(view, {
      ...dest,
      duration: initial ? 0.92 : 0.73,
      ease: 'power2.inOut',
      onUpdate: draw,
      paused: !playing,
    });
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    move,
    setVisible(visible: boolean) {
      if (disposed || visible === playing) return;
      playing = visible;
      if (playing) {
        resize();
        motion?.resume();
      } else motion?.pause();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      motion?.kill();
      canvas.removeEventListener('pointermove', hover);
      canvas.removeEventListener('click', select);
      meshes.forEach((m) => m.dispose());
      Object.values(shapes).forEach((g) => g.dispose());
      material.dispose();
      main.shadow.dispose();
      scene.clear();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}
