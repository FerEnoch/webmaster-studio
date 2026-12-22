import * as T from "three";
import { width, depth } from "./model";

export const sunPath = [
  {x:17,y:11,z:7,sun:3.35,ambient:1.69,exposure:1.04,r:1,g:.839,b:.64},
  {x:3,y:24,z:-5,sun:2.68,ambient:1.94,exposure:.99,r:1,g:.976,b:.939},
  {x:-14,y:15,z:9,sun:3.48,ambient:1.65,exposure:1.03,r:1,g:.881,b:.737},
  {x:-19,y:6,z:-10,sun:4.18,ambient:1.17,exposure:1.09,r:1,g:.534,b:.245},
];
export function lights(scene: T.Scene, renderer: T.WebGLRenderer, quality:number) {
  const hemi = new T.HemisphereLight(0xfff9ef,0xc7b8a3);
  const rim = new T.DirectionalLight(0xdce8ff,.69);
  rim.position.set(5,8,-12);
  const sun = new T.DirectionalLight();
  sun.target.position.set(width/2,1.7,depth/2);
  sun.castShadow = true;
  const resolution = [768,1024,2048][quality];
  sun.shadow.mapSize.set(resolution,resolution);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.2,far:59});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.023;
  sun.shadow.bias=-.00024;
  sun.shadow.radius=quality===2?3:1.7;
  scene.add(sun,sun.target,hemi,rim);
  return {
    apply(p:typeof sunPath[number]) {
      sun.position.set(p.x,p.y,p.z).add(sun.target.position);
      sun.color.setRGB(p.r,p.g,p.b);
      sun.intensity=p.sun;
      hemi.intensity=p.ambient;
      renderer.toneMappingExposure=p.exposure;
    },
    dispose() { sun.shadow.dispose(); }
  };
}
