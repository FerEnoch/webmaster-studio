import * as THREE from "three";
import { gsap } from "gsap";
import { paths } from "../lib/daylight";

/** @typedef {NonNullable<import("../lib/daylight").LotSun>} SunSample */

const paper = 0xe7ebe6;
const moss = 0x25464a;
const brass = 0x9b6329;
const dayBackground = new THREE.Color(paper);
const nightBackground = new THREE.Color(0x8495a4);

/** @param {string} text @param {number} width */
function plaque(text, width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 146;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo dibujar la señalética");
  context.fillStyle = "#12333b";
  context.fillRect(1, 1, width - 2, 144);
  context.fillStyle = "#fcf7ea";
  context.font = "600 64px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, width / 2, 75, width - 44);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, toneMapped: false }));
}

// Local-space patterns retain perspective and the material's lighting/shadow pass.
/** @param {THREE.MeshStandardMaterial} material @param {boolean} water */
function surface(material, water) {
  const phase = { value: 0 };
  material.customProgramCacheKey = () => water ? "lagoon" : "meadow";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.phase = phase;
    shader.vertexShader = `varying vec2 surfacePt;\n${shader.vertexShader}`
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nsurfacePt = position.xz;");
    const pattern = water ? `
      float swell = sin(surfacePt.y*30. + phase + 1.1*sin(surfacePt.x*9. + phase));
      float glint = pow(max(0., swell*cos(surfacePt.x*14. + surfacePt.y*8.)), 4.);
      diffuseColor.rgb *= .85 + .16*swell + .14*surfacePt.y;
      diffuseColor.rgb += glint * vec3(.32,.52,.53);` : `
      vec2 gridPt = floor(surfacePt*34.);
      float grain = fract(sin(dot(gridPt, vec2(48.17,17.73)))*4053.513);
      float stripe = smoothstep(-.3,.3,sin(surfacePt.y*4.4));
      diffuseColor.rgb *= .88 + .14*grain + .075*stripe;`;
    shader.fragmentShader = `varying vec2 surfacePt; uniform float phase;\n${shader.fragmentShader}`
      .replace("#include <map_fragment>", `#include <map_fragment>\n${pattern}`);
  };
  return phase;
}

/** @param {HTMLCanvasElement} canvas @param {number} front @param {number} depth @param {boolean} residential */
export function createSolarLotScene(canvas, front, depth, residential) {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" });
  if (!context) throw new Error("WebGL2 no disponible");

  const scene = new THREE.Scene();
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const light = new THREE.DirectionalLight(0xffe4bd, 2.2);
  const compact = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  /** @type {gsap.core.Tween | undefined} */
  let travel;
  /** @type {THREE.WebGLRenderer | undefined} */
  let renderer;
  function dispose() {
    travel?.kill();
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
    light.shadow.dispose();
    renderer?.dispose();
    if (!context?.isContextLost()) context?.getExtension("WEBGL_lose_context")?.loseContext();
  }

  try {
    const webgl = renderer = new THREE.WebGLRenderer({ canvas, context });
    webgl.shadowMap.enabled = true;
    webgl.shadowMap.type = THREE.PCFShadowMap;
    webgl.toneMapping = THREE.ACESFilmicToneMapping;
    webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.75));
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    const target = new THREE.Vector3(0, 0.55, 1.22);
    const initial = { azimuth: 0.69, tilt: 0.72, zoom: 1 };
    const view = { ...initial };
    const fill = new THREE.HemisphereLight(0xe6f4ff, 0xb1a381, 1.8);
    scene.add(fill, light);
    light.castShadow = true;
    const resolution = compact ? 768 : 1536;
    light.shadow.mapSize.set(resolution, resolution);
    light.shadow.camera.left = light.shadow.camera.bottom = -13;
    light.shadow.camera.right = light.shadow.camera.top = 13;
    light.shadow.camera.near = 1;
    light.shadow.camera.far = 70;
    light.shadow.normalBias = 0.015;
    light.shadow.bias = -0.00018;
    light.shadow.radius = 2.6;
    light.shadow.camera.updateProjectionMatrix();

    /** @template T @param {T} material @returns {T} */
    function track(material) { materials.add(material); return material; }
    /** @param {number} color */
    const matte = (color) => track(new THREE.MeshStandardMaterial({ color, roughness: 0.94 }));
    /** @param {THREE.BufferGeometry} geometry @param {THREE.Material} material @param {THREE.Object3D} [parent] */
    function mesh(geometry, material, parent = scene) {
      geometries.add(geometry);
      const part = new THREE.Mesh(geometry, material);
      parent.add(part);
      return part;
    }
    /** @param {THREE.Material} material @param {number} w @param {number} h @param {number} d @param {number} x @param {number} y @param {number} z @param {THREE.Object3D} [parent] */
    function box(material, w, h, d, x, y, z, parent) {
      const part = mesh(new THREE.BoxGeometry(w, h, d), material, parent);
      part.position.set(x, y, z);
      part.receiveShadow = true;
      return part;
    }

    // Z negativo es norte; la calle queda al sur, como en el SVG.
    // Se normaliza el fondo y se conserva la proporción; ninguna altura es métrica.
    const d = 12;
    const w = d * front / depth;
    const halfD = d / 2;
    const halfW = w / 2;
    const grade = 0.64;
    const paving = matte(0xcbc1ae);
    const ivory = matte(0xf2ead9);
    const landscape = matte(0x93af73);
    surface(landscape, false);
    const lawnTrim = matte(0x748d59);
    const dark = matte(moss);
    const road = matte(0x666e70);

    const grid = new THREE.GridHelper(80, 46, 0xb0c1bb, 0xb8c8c1);
    grid.position.y = -0.59;
    grid.material.transparent = true;
    grid.material.opacity = 0.32;
    grid.material.depthWrite = false;
    geometries.add(grid.geometry);
    materials.add(grid.material);
    scene.add(grid);
    const table = mesh(new THREE.PlaneGeometry(100, 100), track(new THREE.ShadowMaterial({ opacity: 0.18 })));
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.52;
    table.receiveShadow = true;

    box(dark, w + 4.15, 0.86, d + 5.2, 0, -0.08, 1.22).castShadow = true;
    box(paving, w + 4.21, 0.15, d + 5.24, 0, 0.425, 1.22);
    box(landscape, w, 0.14, d, 0, grade - 0.07, 0);
    box(road, w + 3.96, 0.02, 2.48, 0, 0.512, halfD + 2.38);
    box(ivory, w + 4.02, 0.19, 0.24, 0, 0.539, halfD + 0.99);
    box(ivory, w + 4.02, 0.06, 0.17, 0, 0.518, halfD + 3.68);
    for (let x = -halfW - 1.15; x <= halfW + 1.3; x += 1.55) {
      box(ivory, 0.63, 0.017, 0.052, x, 0.53, halfD + 2.43);
    }

    for (const x of [-halfW, halfW]) box(dark, 0.047, 0.021, d, x, grade, 0);
    for (const z of [-halfD, halfD]) box(dark, w, 0.023, 0.058, 0, grade, z);
    for (const x of [-halfW, halfW]) {
      for (const z of [-halfD, halfD]) box(ivory, 0.16, 0.12, 0.16, x, grade, z);
    }
    // Capas y arbolado discretos, como en una maqueta de taller.
    box(lawnTrim, 0.62, 0.021, d - 1.07, halfW - 0.55, grade, 0);
    box(lawnTrim, w - 1.06, 0.021, 0.62, 0, grade, -halfD + 0.55);
    const foliage = [matte(0x426849), matte(0x758853), matte(0x547751)];
    const bark = matte(0x756349);
    const canopy = new THREE.IcosahedronGeometry(1, compact ? 0 : 1);
    const stemGeo = new THREE.CylinderGeometry(0.048, 0.078, 0.88, 7);
    for (const [x, z, r, i] of [
      [-halfW + 0.76, -3.65, 0.48, 0], [-halfW + 1.3, -4.77, 0.54, 1],
      [halfW - 0.85, -4.77, 0.63, 0], [halfW - 0.57, -3.4, 0.39, 1],
      [halfW - 0.67, 3.6, 0.44, 0],
    ]) {
      const trunk = mesh(stemGeo, bark);
      trunk.position.set(x, grade + 0.44, z);
      trunk.castShadow = true;
      for (let j=0; j < (compact ? 3 : 6); j++) {
        const crown = mesh(canopy, foliage[(i+j)%3]);
        const s = j === 0 ? r : r*.6;
        crown.scale.set(s, 1.26*s, .94*s);
        crown.rotation.y = j*1.62;
        crown.position.set(x + (j ? Math.sin(j*2.4)*r*.61 : 0), grade + .76 + (j ? r*.58 : r), z + (j ? Math.cos(j*2.4)*r*.61 : 0));
        crown.castShadow = crown.receiveShadow = true;
      }
    }
    const shrubs = new THREE.InstancedMesh(canopy, foliage[0], compact ? 16 : 34);
    const temp = new THREE.Object3D();
    for (let i=0; i<shrubs.count; i++) {
      const u = i/(shrubs.count-1);
      temp.position.set(halfW-.38,grade+.11,-5.3+u*10.5);
      temp.scale.set(.2,.2+.045*Math.cos(i),compact ? .44 : .25);
      temp.rotation.y = .15*Math.sin(i*2.45);
      temp.updateMatrix();
      shrubs.setMatrixAt(i,temp.matrix);
    }
    shrubs.castShadow = shrubs.receiveShadow = true;
    geometries.add(shrubs);
    scene.add(shrubs);

    const volume = new THREE.Group();
    scene.add(volume);
    const timber = matte(0xb1794e);
    const top = 1.62;
    let wave = { value: 0 };
    if (residential) {
      const buildingW = w / 2;
      const buildingD = d / 4;
      const facade = matte(0xe4d9c9);
      const glazing = track(new THREE.MeshStandardMaterial({ color: 0x24505b, metalness: .34, roughness: .19 }));
      box(paving, buildingW, 0.16, buildingD, 0, grade + 0.08, 0, volume);
      box(facade, buildingW - 0.23, 1.28, buildingD - 0.25, 0, grade + 0.77, 0, volume).castShadow = true;
      box(ivory, buildingW - 0.07, 0.23, buildingD - 0.07, 0, grade + top - 0.115, 0, volume).castShadow = true;
      box(paving, buildingW - 0.42, 0.04, buildingD - 0.45, 0, grade + top + 0.02, 0, volume);
      box(ivory, (buildingW - 0.7) * 0.47, 0.04, buildingD - 0.62, -buildingW * 0.2, grade + top + 0.045, 0, volume);
      box(glazing, buildingW - 0.58, 0.91, 0.037, 0, grade + 0.71, buildingD / 2 - 0.117, volume);
      for (const x of [-0.31, -0.11, 0.11, 0.31]) {
        box(facade, 0.045, 0.91, 0.052, x * (buildingW - 0.25), grade + 0.71, buildingD / 2 - 0.117, volume);
      }
      box(glazing, 0.035, 0.65, buildingD * 0.59, buildingW / 2 - 0.109, grade + 0.82, -0.15, volume);
      for (let z = 2; z < halfD - 0.2; z += 0.47) box(ivory, .72, .04, .37, 0, grade + .02, z, volume);
      box(timber, .54, 1.15, .16, -.94, grade + .73, 1.42, volume).castShadow = true;
      for (let i = 0; i < 7; i++) box(dark, .022, 1.14, .04, -1.18 + i * .08, grade + .73, 1.51, volume);
      box(timber, 1.03, .5, 1.46, -.62, grade + 1.91, -.48, volume).castShadow = true;
      box(glazing, .72, .34, .035, -.62, grade + 1.91, .26, volume);
      box(ivory, 1.22, .085, 1.59, -.62, grade + 2.19, -.48, volume).castShadow = true;

      box(timber, 3.17, .085, .98, 0, grade + .05, -2, volume);
      for (let i = 0; i < 12; i++) box(timber, .09, .07, 1.1, -1.49 + i * .27, grade + 1.28, -1.98, volume).castShadow = true;
      for (const side of [-1, 1]) box(timber, .08, 1.19, .08, side * 1.49, grade + .68, -2.45, volume).castShadow = true;
      box(ivory, 2.78, .045, 1.48, .33, grade + .025, -3.75, volume);
      const water = track(new THREE.MeshStandardMaterial({ color: 0x348f9c, roughness: .16, metalness: .13 }));
      wave = surface(water, true);
      box(water, 2.52, .017, 1.24, .33, grade + .054, -3.75, volume);
    } else {
      // A unit square, scaled to the selected area using the same metres as the parcel.
      box(ivory,1,top,1,0,grade+top/2,0,volume).castShadow = true;
      box(timber,1,.032,1,0,grade+top+.016,0,volume);
      for (let i=-4;i<=4;i++) box(paving,.011,.014,.96,i*.106,grade+top+.035,0,volume);
    }

    const measurements = new THREE.Group();
    scene.add(measurements);
    box(dark,w,.03,.03,0,.56,-halfD-.86,measurements);
    box(dark,.03,.03,d,-halfW-.87,.56,0,measurements);
    for (const sign of [-1,1]) {
      box(dark,.03,.03,.38,sign*halfW,.56,-halfD-.86,measurements);
      box(dark,.38,.03,.03,-halfW-.87,.56,sign*halfD,measurements);
    }

    /** @param {string} label @param {number} width @param {number} x @param {number} z */
    function marking(label, width, x, z, parent = measurements) {
      const sprite = plaque(label, width);
      materials.add(sprite.material);
      textures.add(sprite.material.map);
      sprite.position.set(x, 1.51, z);
      sprite.renderOrder = 5;
      parent.add(sprite);
      box(dark, 0.04, 0.92, 0.04, x, 0.96, z,parent);
      return sprite;
    }
    const northX = -halfW - 0.93;
    const northZ = -halfD + 0.86;
    const north = marking("N", 146, northX, northZ, scene);
    const street = marking("FRENTE", 362, 0, halfD + 2.42, scene);
    const widthTag = marking(`${front} m`,280,0,-halfD-.86);
    const depthTag = marking(`${depth} m`,280,-halfW-.87,0);
    const arrow = new THREE.Shape();
    arrow.moveTo(-0.06, 0).lineTo(0.06, 0).lineTo(0.06, 0.79).lineTo(0.26, 0.79)
      .lineTo(0, 1.25).lineTo(-0.26, 0.79).lineTo(-0.06, 0.79).closePath();
    const northArrow = mesh(new THREE.ShapeGeometry(arrow), dark);
    northArrow.rotation.x = -Math.PI / 2;
    northArrow.position.set(northX, 0.539, northZ);

    const solar = new THREE.Group();
    scene.add(solar);
    // Map a direction onto a hemisphere so the path, marker and light stay aligned.
    /** @param {SunSample} s */
    function position(s) {
      const slope = top / (s.shadow * d / 224);
      const radius = 6.85 / Math.hypot(1, slope);
      return new THREE.Vector3(s.x*radius,grade+slope*radius,s.y*radius);
    }
    const trail = track(new THREE.LineDashedMaterial({color:brass, dashSize:.2, gapSize:.12, toneMapped:false}));
    /** @param {SunSample[]} samples */
    function pathLine(samples) {
      const shape = new THREE.BufferGeometry().setFromPoints(samples.map(position));
      geometries.add(shape);
      const line = new THREE.Line(shape,trail).computeLineDistances();
      solar.add(line);
      return line;
    }
    const winter = pathLine(paths.invierno);
    const summer = pathLine(paths.verano);
    const orb = mesh(new THREE.SphereGeometry(0.31, 20, 12), track(new THREE.MeshBasicMaterial({ color: 0xe7a84f, toneMapped: false })), solar);
    const ring = mesh(new THREE.TorusGeometry(0.46, 0.022, 8, 32), track(new THREE.MeshBasicMaterial({ color: 0xb97b34, toneMapped: false })), solar);
    const accent = track(new THREE.MeshBasicMaterial({ color: brass, toneMapped: false }));
    const bearing = mesh(new THREE.PlaneGeometry(0.045, 1), accent, solar);
    bearing.rotation.order = "YXZ";
    bearing.rotation.x = -Math.PI / 2;
    const stem = mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 6), accent, solar);
    const pin = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 18), accent, solar);
    /** @type {SunSample | null | undefined} */
    let lastSample;

    /** @param {SunSample | null} sample */
    function applySun(sample) {
      if (lastSample === sample) return;
      lastSample = sample;
      scene.background = sample ? dayBackground : nightBackground;
      solar.visible = light.visible = !!sample;
      fill.intensity = sample ? 1.67 : .83;
      if (!sample) return;
      const warmth = THREE.MathUtils.clamp((sample.shadow-32)/68,0,1);
      light.color.setRGB(1,1-.25*warmth,1-.53*warmth);
      light.intensity = 2.52 - warmth*.45;
      wave.value = sample.x * 6;
      winter.visible = sample.season === "invierno";
      summer.visible = sample.season === "verano";
      orb.position.copy(position(sample));
      const {x, y, z} = orb.position;
      const radius = Math.hypot(x,z);
      const altitude = y-grade;
      light.position.set(x,altitude,z).normalize().multiplyScalar(25);
      ring.position.copy(orb.position);
      pin.position.set(x, grade + 0.061, z);
      stem.position.set(x, grade + altitude / 2, z);
      stem.scale.y = altitude;
      bearing.position.set(x / 2, grade + 0.061, z / 2);
      bearing.rotation.y = Math.atan2(x, z);
      bearing.scale.y = radius;
    }

    let pixelWidth = 0;
    let pixelHeight = 0;
    return {
      /** @param {number} width @param {number} height */
      resize(width, height) {
        if (width === pixelWidth && height === pixelHeight) return;
        pixelWidth = width;
        pixelHeight = height;
        webgl.setSize(width, height, false);
        const aspect = width / height;
        const span = Math.max(18.1, 21.8 / aspect);
        camera.left = -span * aspect / 2;
        camera.right = -camera.left;
        camera.top = span / 2;
        camera.bottom = -camera.top;
      },
      /** @param {number} azimuth @param {number} tilt */
      orbit(azimuth, tilt) {
        travel?.kill();
        view.azimuth += azimuth;
        view.tilt = THREE.MathUtils.clamp(view.tilt + tilt, 0.41, Math.PI/2-.001);
      },
      /** @param {number} factor */
      zoomBy(factor) { travel?.kill(); view.zoom = THREE.MathUtils.clamp(view.zoom * factor, 0.75, 1.58); },
      stop() { travel?.kill(); },
      /** @param {boolean} overhead @param {() => void} draw */
      preset(overhead,draw) {
        travel?.kill();
        const goal = overhead ? { azimuth:0, tilt:Math.PI/2-.001, zoom:.93 } : initial;
        view.azimuth = goal.azimuth + Math.atan2(Math.sin(view.azimuth-goal.azimuth), Math.cos(view.azimuth-goal.azimuth));
        if (motion.matches) { Object.assign(view,goal); draw(); }
        else travel = gsap.to(view,{...goal, duration:.78, ease:"power2.inOut", onUpdate:draw});
      },
      /** @param {SunSample | null} sample @param {boolean} showFootprint @param {number} area @param {boolean} dimensions @param {boolean} guides */
      render(sample, showFootprint, area, dimensions, guides) {
        applySun(sample);
        measurements.visible = dimensions;
        solar.visible = !!sample && guides;
        volume.visible = showFootprint;
        if (!residential) {
          const side = Math.sqrt(area)*d/depth;
          volume.scale.set(side,1,side);
        }
        const ground = 27 * Math.cos(view.tilt);
        camera.position.set(ground * Math.sin(view.azimuth), 27 * Math.sin(view.tilt), ground * Math.cos(view.azimuth));
        camera.position.add(target);
        camera.lookAt(target);
        camera.zoom = view.zoom;
        camera.updateProjectionMatrix();
        ring.quaternion.copy(camera.quaternion);
        const labelUnit = (camera.top - camera.bottom) / (pixelHeight * view.zoom);
        const labelScale = (pixelWidth < 390 ? 85 : 106) * labelUnit / 512;
        for (const label of [street, north, widthTag, depthTag]) {
          label.scale.set(label.material.map.image.width * labelScale, 146 * labelScale, 1);
        }
        webgl.render(scene, camera);
        return view.azimuth;
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
