import * as T from "three";
import { families, finishes, type Finish, type Family } from "@lib/project";

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// One repeat spans two model units. Grain bends around a slower, periodic wave.
function tile(kind: Finish["grain"] | "deck", size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const data = ctx.createImageData(size, size);
  const rand = randomSource(283);
  const wood = kind === "timber" || kind === "deck";
  const tau = Math.PI * 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const wave = Math.sin(tau * (v * 2 + u)) * Math.cos(tau * (u * 3 - v));
    let tone = 243 + (rand() - .5) * 12 + 4 * wave;
    if (wood) {
      const bend = u * 46 + .34 * wave + .23 * Math.cos(tau * v);
      tone = 218 + 14 * Math.sin(bend * tau) + 10 * Math.cos(2 * bend * tau)
        + (rand() - .5) * 27 + 12 * Math.sin(Math.floor(u * 8) * 4);
      if (x % (size / 8) < 1.5) tone -= kind === "deck" ? 103 : 72;
    } else if (kind === "cement" || kind === "stone") {
      tone = 235 + wave * 2 + (rand() - .5) * 30 - (rand() > .982 ? 49 : 0);
      if (kind === "stone" && (x % (size / 2) === 0 || y % (size / 2) === 0)) tone -= 70;
    } else if (kind === "metal") tone = 234 + Math.sin(v * tau) * 15 + (rand() - .5) * 7;
    const p = (y * size + x) * 4;
    data.data[p] = data.data[p + 1] = data.data[p + 2] = tone;
    data.data[p + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

export function surfaces(quality: number) {
  const textures = new Map<string,T.CanvasTexture>();
  const owned = new Set<T.Material>();
  function keep<M extends T.Material>(material: M) { owned.add(material); return material; }
  function mapFor(kind: Finish["grain"] | "deck") {
    if (!textures.has(kind)) {
      const texture = new T.CanvasTexture(tile(kind, quality === 0 ? 128 : 256));
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = quality ? 4 : 1;
      textures.set(kind, texture);
    }
    return textures.get(kind)!;
  }
  const solid = (color: string, roughness = .88, metalness = 0) =>
    keep(new T.MeshStandardMaterial({ color, roughness, metalness }));
  const surface = (color: string, kind: Finish["grain"] | "deck") => {
    const mat = solid(color, { lime:.94, cement:.82, stone:.68, timber:.59, deck:.74, metal:.36 }[kind], kind === "metal" ? .55 : 0);
    mat.map = mapFor(kind);
    // Box faces have physical UVs, including on scaled instances. Shade the
    // bottom of wall faces where bounced daylight is occluded by the slab.
    mat.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", `
        #include <uv_vertex>
        mat3 basis = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          basis *= mat3(instanceMatrix);
        #endif
        vec3 size = vec3(length(basis[0]), length(basis[1]), length(basis[2]));
        vec2 planeSize = abs(normal.y) > .5 ? size.xz : vec2(abs(normal.x) > .5 ? size.z : size.x, size.y);
        vMapUv = uv * planeSize * .5;
      `);
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
        #include <map_fragment>
        float joint = smoothstep(0., .13, vMapUv.y);
        diffuseColor.rgb *= mix(.84, 1., joint);
      `);
    };
    mat.customProgramCacheKey = () => "veta-physical-uv-1";
    return mat;
  };
  const library: Record<string, T.MeshStandardMaterial> = {};
  for (const family of families) for (const option of finishes[family].options) {
    library[option.id] = surface(option.hex, option.grain);
  }
  const fixed = {
    model: solid("#f9f6eb"), cut: solid("#675844"), chalk: solid("#f5f2e9"),
    stone: surface("#cfc3a8", "stone"), plinth: surface("#d7cdb9", "cement"),
    plaster: surface("#f1eada","lime"), timber: surface("#be895b","timber"),
    deck: surface("#be8b5e","deck"), dirt: solid("#7c7159"),
    trunk: solid("#71503a"), steel: solid("#383c36",.43,.4),
    glass: keep(new T.MeshStandardMaterial({ color:"#87a19f", roughness:.14, metalness:.22, transparent:true, opacity:.34, depthWrite:false, side:T.DoubleSide })),
    linen: solid("#ede4d1"), cushion: solid("#b1ac8d"), rug: solid("#b5a587"), clay: solid("#915735"),
    leaves: solid("#859153"), sage: solid("#afac6a"), pine: solid("#536940"),
    glow: keep(new T.MeshStandardMaterial({color:"#f7e9d0",emissive:"#ffcb83", emissiveIntensity:.4})),
    guide: keep(new T.LineDashedMaterial({ color:"#6f6553", dashSize:.18, gapSize:.14, transparent:true, opacity:.62 })),
    accent: keep(new T.MeshBasicMaterial({color:"#af7136"})),
    wash: keep(new T.MeshBasicMaterial({color:"#dfb058", transparent:true, opacity:.12, depthWrite:false})),
  };
  function paintSamples(container: HTMLElement) {
    textures.forEach((texture,kind) => {
      if(kind==="deck") return;
      const tileUrl=texture.image.toDataURL();
      container.querySelectorAll<HTMLElement>(`[data-grain="${kind}"]`).forEach(swatch=>{
        swatch.style.backgroundImage=`url(${tileUrl})`;
        swatch.style.backgroundSize="cover";
        swatch.style.backgroundBlendMode="multiply";
      });
    });
  }
  return { fixed, library, keep, paintSamples, dispose() {
    owned.forEach(mat => mat.dispose());
    textures.forEach(texture => texture.dispose());
  } };
}
export type Surface = Exclude<keyof ReturnType<typeof surfaces>["fixed"], "guide"> | Family;
