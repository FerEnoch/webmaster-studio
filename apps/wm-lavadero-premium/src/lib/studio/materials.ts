import { THREE as T } from './three';

// Paint and glass remain Physical materials. The added terms operate in the
// original model coordinate system, so the inspection stays on the panel.
export function vehicleMaterials(low: boolean) {
  const optics = { value: 0.61 };
  const strip = { value: 0.31 };
  const beam = { value: 0.27 };
  const water = { value: 0 };
  const split = { value: -1 };
  const glint = { value: 0 };
  const standard = (color: number, roughness: number, metalness: number) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.85 });

  const paint = new T.MeshPhysicalMaterial({ color: '#8296a0', metalness: 0.64, roughness: 0.285,
    clearcoat: 0.72, clearcoatRoughness: 0.23, envMapIntensity: 1.02 });
  paint.onBeforeCompile = (shader: { vertexShader: string; fragmentShader: string; uniforms: object }) => {
    Object.assign(shader.uniforms, { studioOptics: optics, studioStrip: strip, studioBeam: beam, studioSplit: split, studioGlint: glint });
    shader.vertexShader = `varying vec3 studioLocal;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nstudioLocal = position;');
    shader.fragmentShader = `
      varying vec3 studioLocal;
      uniform float studioOptics;
      uniform float studioSplit;
      uniform float studioGlint;
      uniform float studioStrip;
      uniform float studioBeam;
      float studioGrain(vec2 p) { return fract(sin(dot(p, vec2(91.73, 73.18))) * 28473.679); }
      ${shader.fragmentShader}`
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        vec2 studioUv = vec2(studioLocal.x, studioLocal.z + 0.44 * studioLocal.y);
        float studioGrainValue = ${low ? '0.0' : 'studioGrain(floor(studioUv * 520.0))'};
        bool studioCompare = studioSplit >= 0.0;
        float studioFinish = studioCompare ? smoothstep(-1.0, 1.0, gl_FragCoord.x - studioSplit) : studioOptics;
        roughnessFactor = (studioCompare ? mix(0.53, 0.16, studioFinish) : mix(0.40, 0.215, studioFinish)) + 0.021 * studioGrainValue;
      `)
      .replace('#include <lights_physical_fragment>', `
        #include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          if (studioCompare) {
            material.clearcoat = mix(0.24, 0.98, studioFinish);
            material.clearcoatRoughness = mix(0.38, 0.12, studioFinish);
          }
        #endif
      `)
      .replace('#include <opaque_fragment>', `
        float studioAxis = studioLocal.x + studioLocal.z * 0.46;
        float studioBand = studioAxis - (studioCompare ? mix(-2.43, 1.12, studioStrip) : mix(-2.43, 2.35, studioStrip));
        float studioWidth = mix(0.17, 0.071, studioFinish);
        float studioEnvelope = exp(-studioBand * studioBand / (studioWidth * studioWidth));
        float studioGlance = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.5);
        float studioArc = length(vec2(studioLocal.x + 0.41, studioLocal.z * 1.37)) * 132.0;
        float studioSwirls = pow(0.5 + 0.5 * sin(studioArc + sin(studioLocal.z * 38.0) * 1.7), 12.0)
          * pow(0.5 + 0.5 * sin(studioLocal.x * 31.0 + studioLocal.z * 14.0), 3.0);
        float studioResponse = studioBeam * (0.42 + 0.58 * studioGlance) * studioEnvelope;
        outgoingLight += vec3(0.50, 0.66, 0.80) * studioResponse * mix(0.32, 0.68, studioFinish);
        if (studioCompare) {
          float studioSoftbox = exp(-pow((studioBand + 0.11) / 0.50, 2.0));
          float studioEdge = exp(-pow((studioBand + 0.14 * studioLocal.z) / 0.074, 2.0));
          outgoingLight *= mix(0.82, 1.04, studioFinish);
          outgoingLight += vec3(0.24, 0.36, 0.48) * studioFinish *
            (studioSoftbox * (0.45 + 0.85 * studioGlance) + studioEdge * (0.8 + 0.9 * studioGlint));
        }
        outgoingLight += vec3(0.16, 0.22, 0.25) * (1.0 - studioFinish) * studioSwirls * studioBeam
          * exp(-studioBand * studioBand * 5.0);
        #include <opaque_fragment>`);
  };
  paint.customProgramCacheKey = () => `gt-paint-v2-${low}`;

  const glass = new T.MeshPhysicalMaterial({ color: '#192731', roughness: 0.19, metalness: 0.53,
    clearcoat: 0.9, clearcoatRoughness: 0.12, ior: 1.48, envMapIntensity: 0.95 });
  glass.onBeforeCompile = (shader: { vertexShader: string; fragmentShader: string; uniforms: object }) => {
    Object.assign(shader.uniforms, { studioWater: water, studioStrip: strip });
    shader.vertexShader = `varying vec3 studioLocal;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nstudioLocal = position;');
    shader.fragmentShader = `
      varying vec3 studioLocal;
      uniform float studioWater;
      uniform float studioStrip;
      vec2 studioDropHash(vec2 cell) {
        return fract(sin(vec2(dot(cell, vec2(27.43, 71.31)), dot(cell, vec2(92.33, 35.83)))) * 43275.13);
      }
      ${shader.fragmentShader}`
      .replace('#include <opaque_fragment>', `
        vec2 studioUv = vec2(studioLocal.z * 29.0, (studioLocal.x + studioLocal.y * 0.43) * 26.0);
        vec2 studioSeed = studioDropHash(floor(studioUv));
        vec2 studioBead = (fract(studioUv) - mix(vec2(0.23), vec2(0.77), studioSeed)) * vec2(1.0, 0.72);
        float studioSize = 0.088 + studioSeed.y * 0.106;
        float studioDrop = 1.0 - smoothstep(studioSize - 0.04, studioSize, length(studioBead));
        float studioRim = 1.0 - smoothstep(0.022, 0.071, length(studioBead + vec2(0.041, 0.052)));
        float studioWipe = smoothstep(-0.18, 0.12, studioLocal.z - mix(-1.0, 0.47, studioStrip));
        float studioWet = studioWater * studioWipe * step(${low ? '0.65' : '0.36'}, studioSeed.x);
        outgoingLight += studioWet * studioDrop * (studioRim * vec3(0.66, 0.77, 0.87) - outgoingLight * 0.50);
        #include <opaque_fragment>`);
  };
  glass.customProgramCacheKey = () => `gt-glass-v1-${low}`;

  return {
    uniforms: { optics, strip, beam, water, split, glint },
    paint, glass,
    rubber: standard(0x16191b, 0.87, 0.02), rubberStamp: standard(0x23272a, 0.92, 0.04),
    wheel: standard(0x4b555d, 0.32, 0.9), machined: standard(0xb1bbc4, 0.27, 0.93),
    spoke: standard(0xa8b4bd, 0.30, 0.72),
    hub: standard(0x343c42, 0.41, 0.73), rotor: standard(0x626a71, 0.51, 0.62),
    rotorEdge: standard(0x30393e, 0.64, 0.58), brake: standard(0x68564c, 0.42, 0.56),
    liner: standard(0x0f1419, 0.74, 0.05),
    well: new T.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.94, envMapIntensity: 0.28 }),
    carbon: standard(0x1b242d, 0.36, 0.45), trim: standard(0x303942, 0.35, 0.76),
    seam: standard(0x1b2730, 0.72, 0.23), optic: standard(0x101820, 0.24, 0.42),
    running: new T.MeshStandardMaterial({ color: 0xc3d9e2, emissive: 0xbcd4e3, emissiveIntensity: 1.02, roughness: 0.29, metalness: 0.13 }),
    projector: new T.MeshStandardMaterial({ color: 0xcedee8, emissive: 0xa2bacd, emissiveIntensity: 0.46, roughness: 0.22, metalness: 0.54 }),
    tail: new T.MeshStandardMaterial({ color: 0x8e2836, emissive: 0x9c252f, emissiveIntensity: 1.39, roughness: 0.34, metalness: 0.22 }),
  };
}
export type Materials = ReturnType<typeof vehicleMaterials>;
