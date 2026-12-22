import {
  CanvasTexture, Color, EquirectangularReflectionMapping, MeshPhysicalMaterial,
  RepeatWrapping, SRGBColorSpace,
} from "three";

// A curved light tent photographed in equirectangular space. The narrow strips
// and broad diffusers are also sampled on the far side of the glass in GLSL.
export function lightTent() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  for (const [stop, color] of [[0,"#ffece0"],[0.2,"#643a47"],[0.45,"#140910"],[0.62,"#10071a"],[0.86,"#824446"],[1,"#ffd5b4"]] as const) {
    sky.addColorStop(stop, color);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);
  function diffuser(x: number, y: number, width: number, height: number, angle: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const glow = ctx.createLinearGradient(-width / 2, 0, width / 2, 0);
    glow.addColorStop(0, `${color}00`);
    glow.addColorStop(0.36, `${color}aa`);
    glow.addColorStop(0.42, color);
    glow.addColorStop(0.94, color);
    glow.addColorStop(1, `${color}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.restore();
  }
  diffuser(120, 245, 95, 470, -0.42, "#ffe8d6");
  diffuser(214, 210, 14, 400, -0.42, "#fffdf2");
  diffuser(352, 310, 90, 340, 0.32, "#ffada8");
  diffuser(475, 220, 12, 340, 0.1, "#fffce6");
  diffuser(610, 180, 105, 220, 0.82, "#fff7ed");
  diffuser(772, 285, 27, 450, 0.6, "#fff9ee");
  diffuser(888, 310, 80, 340, -0.36, "#debfc8");
  diffuser(514, 386, 22, 320, Math.PI / 2, "#ffe5c1");
  diffuser(308, 215, 5, 300, 0.3, "#ffdfb5");
  diffuser(790, 285, 6, 450, 0.6, "#ffcfb3");
  diffuser(32, 245, 8, 280, -0.41, "#fff4eb");
  diffuser(552, 200, 6, 200, 0.82, "#fff0c7");
  const map = new CanvasTexture(canvas);
  map.mapping = EquirectangularReflectionMapping;
  map.wrapS = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function blownGlass(map: CanvasTexture, full: boolean) {
  const tint = { value: new Color("#ff9caa") };
  const angle = { value: 0 };
  const material = new MeshPhysicalMaterial({
    color: 0xffded4, metalness: 0.06, roughness: 0.115,
    ior: 1.47, thickness: 0.63, transmission: full ? 0.89 : 0,
    clearcoat: 0.72, clearcoatRoughness: 0.085,
    attenuationColor: 0xffb5ab, attenuationDistance: 1.6,
    envMapIntensity: 1.18,
  });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { studio: { value: map }, glassTint: tint, azimuth: angle });
    shader.fragmentShader = `
      uniform sampler2D studio;
      uniform vec3 glassTint;
      uniform float azimuth;
      vec3 studioLight(vec3 ray) {
        vec2 uv = vec2(atan(ray.z, ray.x) * 0.15915494 + 0.5 + azimuth,
                       asin(clamp(ray.y, -1., 1.)) * 0.31830989 + 0.5);
        return texture2D(studio, uv).rgb;
      }
    ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 eye = normalize(vViewPosition);
      float incidence = clamp(dot(normal, eye), 0., 1.);
      float rim = pow(1. - incidence, 3.);
      vec3 ray = refract(-eye, normal, 0.68);
      // Approximate the opposite curved wall of the lens. Keep the studio
      // in the optical path even where the surrounding canvas is transparent.
      vec3 inside = reflect(ray, normalize(normal - eye * 0.48));
      vec3 reflection = studioLight(reflect(-eye, normal));
      vec3 caustic = studioLight(inside);
      ${full ? `caustic.r = studioLight(normalize(inside + 0.008 * normal)).r;
        caustic.b = studioLight(normalize(inside - 0.008 * normal)).b;` : ""}
      vec3 glass = mix(glassTint, vec3(1., 0.93, 0.84), incidence * 0.38);
      vec3 core = (0.018 + 0.66 * caustic) * glass * glass;
      vec3 gloss = reflection * (0.12 + 0.76 * rim) + pow(reflection, vec3(6.)) * 0.82;
      vec3 refraction = studioLight(normalize(ray + normal * incidence * 0.81));
      outgoingLight = totalSpecular * 0.85 + totalDiffuse * ${full ? "0.065" : "0.025"}
                    + core + gloss + refraction * glassTint * 0.23
                    + glassTint * (pow(rim, 2.0) * 0.55 + 0.01);
      #include <opaque_fragment>
    `);
  };
  return { material, tint, angle };
}
