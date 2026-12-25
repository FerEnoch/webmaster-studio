import { gsap } from 'gsap';
import { THREE as T } from './three';
import { buildGT } from './model';
import { vehicleMaterials } from './materials';
import { lightCyclorama, studioEnvironment } from './lighting';
import { ANCHORS, FINISH, FOV, PAINTS, PAINT_COMPARISON, advanceHeroTurn, blendPose, fitDistance, fitFrame, fitRitualFront, homeTurn, resolvePose, zoomBy, type CameraView, type HotspotId, type Paint, type Pose, type Treatment } from './direction';
import { clamp, mix } from './surfaces';

export type StudioStatus = 'loading' | 'ready' | 'fallback';
export interface StudioOptions {
  kind: 'home' | 'configurator';
  intro: boolean;
  view: CameraView;
  paint: Paint;
  treatment: Treatment;
  inspection: boolean;
  light: number;
  treated: boolean;
  progress: number;
  handoff?: number;
  /** The home scroll rail owns these; standalone studios do not opt in. */
  paintBlend?: number;
  frameFront?: boolean;
  paused?: boolean;
  split?: number;
}
export interface StudioCallbacks {
  status: (status: StudioStatus) => void;
  project: (anchor: HotspotId, point: { x: number; y: number } | null) => void;
  canIntroduce: () => boolean;
  introduced: () => void;
}
export interface StudioSession {
  options: (options: StudioOptions) => void;
  activity: (active: boolean) => void;
  motion: (reduced: boolean) => void;
  size: (width: number, height: number) => void;
  orbit: (delta: number) => void;
  zoom: (delta: number) => void;
  reset: () => void;
  dispose: () => void;
}

export function startStudio(canvas: HTMLCanvasElement, initial: StudioOptions, callbacks: StudioCallbacks,
  reduced: boolean, width: number, height: number): StudioSession {
  const small = window.matchMedia('(pointer: coarse)').matches || width < 530;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const low = small || (memory !== undefined && memory <= 4) || navigator.hardwareConcurrency <= 4;
  // Keep the seam and arch edges clean at phone DPRs; forego MSAA only on
  // explicitly constrained hardware (the pixel budget still applies).
  const antialias = (memory === undefined || memory > 2) && navigator.hardwareConcurrency > 2;
  const attributes: WebGLContextAttributes = {
    alpha: true, depth: true, stencil: false, antialias, premultipliedAlpha: true,
    preserveDrawingBuffer: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false,
  };
  // An unavailable context is a normal fallback. Acquire it before Three
  // installs creation-error listeners, then render on this very same context.
  const canvasContext = canvas.getContext('webgl2', attributes);
  if (!canvasContext) throw new Error('WebGL2 is unavailable');
  const context = canvasContext;
  // The continuously animated hero shares the CPU with page interaction when
  // WebGL is software-backed. Leave hardware and the on-demand configurator alone.
  const rendererInfo = initial.kind === 'home' ? context.getExtension('WEBGL_debug_renderer_info') : null;
  const softwareHome = rendererInfo !== null && /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(
    String(context.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL)),
  );
  const renderer = new T.WebGLRenderer({ canvas, context, ...attributes });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.setClearColor(0x0c1116, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 0.07, 55);
  const materials = vehicleMaterials(low);
  const lights = lightCyclorama(scene);
  const { car, occluders } = buildGT(materials, low);
  scene.add(car);
  const geometries = new Set<{ dispose: () => void }>();
  scene.traverse((object: { geometry?: { dispose: () => void } }) => {
    if (object.geometry) geometries.add(object.geometry);
  });
  let environment: ReturnType<typeof studioEnvironment> | undefined;
  let frameFence: WebGLSync | null = null;
  function makeEnvironment() {
    environment?.dispose();
    environment = studioEnvironment(renderer, low);
    scene.environment = environment.texture;
  }
  try {
    makeEnvironment();
  } catch (error) {
    release();
    throw error;
  }

  let state = initial;
  let motionReduced = reduced;
  let active = true, disposed = false, lost = false, firstFrame = true, startedIntro = false;
  let frame = 0, orbitOffset = 0, zoom = 1, bottomInset = 0, raster = '';
  let phase = 0, heroDistance = 0, turnClock: number | undefined;
  let nextSoftwareTurnFrame = 0;
  let sceneClock: number | undefined, storyProgress = initial.progress, turnBlend = initial.handoff ?? 1;
  let glintSince = initial.inspection && initial.split !== undefined ? performance.now() : -Infinity;
  let cameraTween: gsap.core.Tween | undefined;
  let paintTween: gsap.core.Tween | undefined;
  const color = new T.Color(PAINTS[state.paint].hex);
  materials.paint.color.copy(color);
  const target = new T.Vector3();
  const ray = new T.Raycaster();
  const projected = new T.Vector3();
  const point = new T.Vector3();
  const direction = new T.Vector3();
  const hits: { distance: number }[] = [];
  const anchorIds = Object.keys(ANCHORS) as HotspotId[];

  function poseFor(options: StudioOptions): Pose & { reveal: number; compact: number } {
    const story = options.kind === 'home';
    const pose = options.inspection && options.split !== undefined ? PAINT_COMPARISON
      : resolvePose(options.view, options.progress, options.inspection, story, motionReduced);
    const compact = !story && !options.inspection && (options.view === 'general' || options.view === 'side');
    return {
      ...pose, reveal: 1, compact: compact ? 1 : 0,
      yaw: pose.yaw + orbitOffset,
      strip: options.inspection ? clamp(options.light) : pose.strip,
      finish: options.inspection ? (options.treated ? 1 : 0.02) : story ? pose.finish : FINISH[options.treatment],
    };
  }
  const motion = { ...poseFor(state) };
  const introduce = state.kind === 'home' && state.intro && state.progress === 0 && !state.inspection && !motionReduced && callbacks.canIntroduce();
  if (introduce) Object.assign(motion, { reveal: 0.56, strip: 0.045, beam: 0.75 });

  function invalidate() {
    if (!frame && active && !lost && !disposed) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    if (!active || lost || disposed) return;
    // Do not submit another frame behind unfinished GPU work. Sample on the
    // next RAF without waiting; the camera below still uses the actual time.
    const softwareTurn = softwareHome && state.handoff === 0 && !state.paused && !state.inspection && !motionReduced;
    if (frameFence) {
      const completion = context.clientWaitSync(frameFence, 0, 0);
      if (completion === context.TIMEOUT_EXPIRED) { invalidate(); return; }
      clearFrameFence();
      if (completion === context.WAIT_FAILED && context.isContextLost()) return;
      // Give UI and compositing time *after* software rendering finishes. A
      // limit measured at submission can be exhausted by the draw itself.
      if (softwareTurn) nextSoftwareTurnFrame = now + 1000 / 30;
    }
    if (softwareTurn && now < nextSoftwareTurnFrame) { invalidate(); return; }
    const paintBlend = state.kind === 'home' && !motionReduced ? state.paintBlend : undefined;
    const homeStory = state.kind === 'home' && (!state.inspection || paintBlend !== undefined);
    const handoff = homeStory && !motionReduced ? state.handoff ?? 1 : 1;
    // Follow the actual scroll position, including coarse wheel and keyboard steps.
    const dt = now - (sceneClock ?? now - 16);
    sceneClock = now;
    const follow = (from: number, to: number) => motionReduced || Math.abs(from - to) < 0.002
      ? to : mix(from, to, 1 - Math.exp(-dt / 75));
    storyProgress = follow(storyProgress, state.progress);
    turnBlend = follow(turnBlend, handoff);
    // Finish the camera handoff before the moving close-ups take over.
    const turning = handoff === 0 && turnBlend === 0 && !state.paused;
    if (turning && turnClock !== undefined) phase = advanceHeroTurn(phase, now - turnClock);
    turnClock = turning ? now : undefined;
    let journey = homeStory ? resolvePose(state.view, storyProgress, false, true, motionReduced) : motion;
    if (paintBlend) journey = blendPose(journey, { ...PAINT_COMPARISON, strip: clamp(state.light),
      finish: state.treated ? 1 : 0.02 }, paintBlend);
    const turn = homeStory && !motionReduced && turnBlend < 1 ? homeTurn(phase, turnBlend, journey) : undefined;
    const shot = turn?.pose ?? journey;
    const rotation = turn?.rotation ?? 0;
    car.rotation.y = lights.ground.rotation.y = rotation;
    const framing = fitFrame(shot, camera.aspect, zoom, motion.compact, bottomInset);
    const clearance = clamp((1 - journey.wide) * 2.5) * (1 - (paintBlend ?? 0));
    if (state.frameFront && !motionReduced && !turn && clearance > 0) {
      Object.assign(framing, fitRitualFront(shot, camera.aspect, framing.distance, clearance));
    }
    const { distance, pitch, shiftX, shiftY } = framing;
    const d = turn ? mix(heroDistance, distance, turnBlend) : distance;
    const yaw = shot.yaw + rotation;
    camera.projectionMatrix.elements[8] = shiftX;
    camera.projectionMatrix.elements[9] = shiftY;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    target.set(shot.x, shot.y, shot.z).applyAxisAngle(T.Object3D.DEFAULT_UP, rotation);
    camera.position.set(target.x + d * Math.sin(yaw) * Math.cos(pitch),
      target.y + d * Math.sin(pitch), target.z + d * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    lights.key.intensity = 2.05 * motion.reveal;
    lights.side.intensity = 1.08 * motion.reveal;
    lights.rim.intensity = 1.51 * (0.56 + 0.44 * motion.reveal);
    lights.floor.value = motion.reveal;
    scene.environmentIntensity = 0.42 + 0.58 * motion.reveal;
    const surface = motion.reveal < 1 ? motion : shot;
    materials.uniforms.optics.value = surface.finish;
    materials.uniforms.strip.value = surface.strip;
    materials.uniforms.beam.value = surface.beam;
    materials.uniforms.water.value = surface.water;
    const compare = state.inspection && state.split !== undefined;
    const glint = compare && !motionReduced ? clamp(1 - (now - glintSince) / 700) : 0;
    materials.uniforms.split.value = compare ? state.split! * canvas.width : -1;
    materials.uniforms.glint.value = glint * glint;
    if (compare) materials.uniforms.strip.value = clamp(motion.strip - glint * 0.16);
    materials.paint.clearcoat = 0.46 + 0.45 * surface.finish;
    materials.paint.clearcoatRoughness = 0.34 - surface.finish * 0.20;
    renderer.render(scene, camera);
    frameFence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (state.kind === 'configurator') projectAnchors();
    if (firstFrame) {
      firstFrame = false;
      callbacks.status('ready');
      if (introduce && !startedIntro && motion.reveal < 1) {
        startedIntro = true;
        callbacks.introduced();
        animate(poseFor(state), 2.6, 'power2.inOut');
      }
    }
    if (turning || glint > 0 || (homeStory && (storyProgress !== state.progress || turnBlend !== handoff))) invalidate();
  }
  function projectAnchors() {
    for (const id of anchorIds) {
      point.set(...ANCHORS[id].point);
      projected.copy(point).project(camera);
      if (projected.z > 1 || projected.z < -1 || Math.abs(projected.x) > 0.91 || Math.abs(projected.y) > 0.84) {
        callbacks.project(id, null);
        continue;
      }
      direction.subVectors(point, camera.position);
      const distance = direction.length();
      ray.set(camera.position, direction.divideScalar(Math.max(distance, 0.0001)));
      ray.far = Math.max(0, distance - 0.037);
      hits.length = 0;
      ray.intersectObject(occluders, true, hits);
      callbacks.project(id, hits.length ? null : { x: (projected.x + 1) * 50, y: (1 - projected.y) * 50 });
    }
  }

  function animate(pose: ReturnType<typeof poseFor>, duration: number, ease = 'power3.out') {
    cameraTween?.kill();
    if (motionReduced || duration === 0) {
      Object.assign(motion, pose);
      invalidate();
    } else {
      cameraTween = gsap.to(motion, { ...pose, duration, ease, paused: !active || lost, onUpdate: invalidate });
    }
  }

  function size(w: number, h: number) {
    if (w < 1 || h < 1 || disposed) return;
    const pixelBudget = softwareHome ? 180_000 : low ? 725_000 : 1_850_000;
    // The home slots have different CSS sizes. Keep a stable backing buffer
    // across those moves; the camera still fits the actual displayed aspect.
    const home = state.kind === 'home';
    const rasterWidth = home ? Math.min(window.innerWidth, 1696) : w;
    const rasterHeight = home ? Math.min(window.innerHeight * 0.75, rasterWidth * 0.6, 832) : h;
    const dpr = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.75, Math.sqrt(pixelBudget / (rasterWidth * rasterHeight)));
    const nextRaster = `${rasterWidth},${rasterHeight},${dpr}`;
    if (nextRaster !== raster) {
      raster = nextRaster;
      renderer.setDrawingBufferSize(rasterWidth, rasterHeight, dpr);
    }
    bottomInset = w <= 576 ? 20 / h : 0;
    camera.aspect = w / h;
    if (state.kind === 'home') {
      heroDistance = 0;
      // Frames don't breathe as the long side of the GT passes the camera.
      for (let i = 0; i < 24; i++) {
        heroDistance = Math.max(heroDistance, fitDistance(homeTurn(i * Math.PI / 12, 0).pose, camera.aspect));
      }
      heroDistance *= 1.025;
    }
    camera.updateProjectionMatrix();
    invalidate();
  }

  function options(next: StudioOptions) {
    if (disposed) return;
    const cameraChanged = state.view !== next.view || state.inspection !== next.inspection || state.kind !== next.kind;
    const progressChanged = state.progress !== next.progress && next.kind === 'home' && !next.inspection;
    const surfaceChanged = next.inspection ? next.light !== state.light || next.treated !== state.treated : next.treatment !== state.treatment;
    if (next.handoff !== state.handoff || next.paused !== state.paused) { turnClock = undefined; invalidate(); }
    if (state.paintBlend !== next.paintBlend || state.frameFront !== next.frameFront) invalidate();
    if (next.inspection && next.split !== undefined && ((cameraChanged && next.paintBlend === undefined)
      || next.split !== state.split || next.light !== state.light)) {
      glintSince = performance.now();
      invalidate();
    }
    if (state.paint !== next.paint) {
      paintTween?.kill();
      color.set(PAINTS[next.paint].hex);
      if (motionReduced) materials.paint.color.copy(color);
      else paintTween = gsap.to(materials.paint.color, { r: color.r, g: color.g, b: color.b, duration: 0.38,
        paused: !active || lost, onUpdate: invalidate });
      invalidate();
    }
    if (state.inspection && !next.inspection && next.kind === 'home' && next.paintBlend === undefined) {
      storyProgress = next.progress;
      turnBlend = next.handoff ?? 1;
    }
    state = next;
    if (cameraChanged) { orbitOffset = 0; zoom = 1; }
    if (cameraChanged || progressChanged || surfaceChanged) {
      const pose = poseFor(state);
      if (!cameraChanged && !progressChanged && state.inspection) {
        cameraTween?.kill();
        Object.assign(motion, pose);
        invalidate();
      } else animate(pose, progressChanged || (cameraChanged && state.kind === 'home') ? 0 : cameraChanged ? 0.72 : 0.38);
    }
  }

  function suspend() {
    turnClock = sceneClock = undefined;
    nextSoftwareTurnFrame = 0;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    cameraTween?.pause();
    paintTween?.pause();
  }
  function resume() {
    if (!active || lost || disposed) return;
    cameraTween?.resume();
    paintTween?.resume();
    invalidate();
  }
  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    suspend();
    // Remove Three's dispose listeners tied to the lost GL objects before its
    // internal restore listener initializes the fresh caches. The CPU buffers
    // and materials stay reusable and re-upload on the first restored frame.
    clearGPUResources();
    callbacks.status('fallback');
  }
  function contextRestored() {
    if (disposed) return;
    try {
      makeEnvironment();
      lost = false;
      firstFrame = true;
      resume();
    } catch {
      callbacks.status('fallback');
    }
  }
  function clearFrameFence() {
    if (frameFence) context.deleteSync(frameFence);
    frameFence = null;
  }
  function clearGPUResources() {
    clearFrameFence();
    scene.environment = null;
    environment?.dispose();
    environment = undefined;
    for (const geometry of geometries) geometry.dispose();
    for (const [name, material] of Object.entries(materials)) {
      if (name !== 'uniforms') material.dispose();
    }
    lights.dispose();
  }
  function release() {
    clearGPUResources();
    renderer.dispose();
    // Forced loss can wait for queued GPU work. The detached canvas owns the
    // context until the browser reclaims it; no teardown work is scheduled.
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    suspend();
    cameraTween?.kill();
    paintTween?.kill();
    canvas.removeEventListener('webglcontextlost', contextLost);
    canvas.removeEventListener('webglcontextrestored', contextRestored);
    release();
  }

  canvas.addEventListener('webglcontextlost', contextLost);
  canvas.addEventListener('webglcontextrestored', contextRestored);
  size(width, height);
  return {
    options, size, dispose,
    activity(next) { active = next; if (active) resume(); else suspend(); },
    motion(next) {
      motionReduced = next;
      turnClock = undefined;
      if (next) {
        paintTween?.kill();
        materials.paint.color.copy(color);
        animate(poseFor(state), 0);
      } else invalidate();
    },
    orbit(delta) {
      orbitOffset = clamp(orbitOffset + delta, -Math.PI, Math.PI);
      animate(poseFor(state), 0);
    },
    zoom(delta) { zoom = zoomBy(zoom, delta); invalidate(); },
    reset() { zoom = 1; orbitOffset = 0; animate(poseFor(state), 0.64); },
  };
}