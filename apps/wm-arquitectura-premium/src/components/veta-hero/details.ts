import { randomSource, type Surface } from "./surfaces";
import type { Layer } from "./model";

export type Part = (layer: Layer, material: Surface, x: number, y: number, z: number,
  width: number, height: number, depth: number, rotation?: number, shape?: "box" | "round" | "leaf" | "branch",
  tilt?: number, room?: string) => void;

export function furnish(part: Part) {
  const add = (m: Surface, x: number, y: number, z: number, w: number, h: number, d: number, round = false) =>
    part("furniture", m, x, y, z, w, h, d, 0, round ? "round" : "box");
  const table = (x: number, z: number, w: number, d: number, h: number, material: Surface) => {
    add(material,x,h-.04,z,w,.08,d);
    for (const i of [-1,1]) for (const j of [-1,1])
      add("steel",x+i*(w/2-.11),(h-.08)/2,z+j*(d/2-.11),.05,h-.08,.05);
  };
  const chair = (x: number, z: number, dir: number) => {
    add("timber",x,.435,z,.46,.055,.46);
    add("timber",x,.64,z+dir*.21,.46,.41,.055);
    for (const i of [-1,1]) for (const j of [-1,1])
      add("steel",x+i*.18,.21,z+j*.18,.035,.42,.035);
  };
  // Living area and low bookcase.
  add("rug",2.36,.017,2.39,3.22,.028,2.53);
  add("timber",2.2,.14,1.23,2.96,.26,.94);
  add("linen",2.2,.55,.86,2.96,.7,.24);
  for (const x of [.81,3.59]) add("linen",x,.42,1.28,.18,.62,.9);
  for (const x of [1.33,2.2,3.07]) {
    add("linen",x,.365,1.31,.85,.23,.74);
    add(x===2.2?"linen":"cushion",x,.65,1.09,.78,.42,.18);
  }
  add("timber",.4,.29,2.9,.42,.58,2.52);
  add("plaster",.4,.625,2.25,.25,.09,.4);
  add("trunk",2.28,.2,2.62,.47,.37,.47,true);
  add("stone",2.28,.405,2.62,1.18,.07,1.18,true);
  add("clay",2.35,.52,2.59,.18,.18,.18,true);
  add("cushion",3.82,.26,3.12,.82,.48,.87);
  add("cushion",4.16,.57,3.12,.18,.5,.87);
  table(5.91,2.64,1.99,.91,.76,"timber");
  for (const x of [5.25,5.9,6.55]) for (const side of [-1,1]) chair(x,2.64+side*.65,side);
  add("clay",5.9,.85,2.64,.31,.18,.31,true);
  // Kitchen run, sink, hob and central island.
  add("timber",9.58,.44,.51,3.55,.88,.64);
  add("stone",9.58,.91,.51,3.58,.07,.67);
  add("steel",8.93,.95,.51,.62,.015,.39);
  add("steel",10.41,.95,.51,.68,.02,.49);
  add("timber",11.06,1.09,1.36,.64,2.18,1);
  add("plinth",9.53,.45,2.22,1.94,.9,.84);
  add("chalk",9.53,.94,2.22,2.04,.08,1.01);
  for (const x of [9,10.03]) {
    add("steel",x,.31,2.96,.09,.62,.09,true);
    add("timber",x,.65,2.96,.41,.08,.41,true);
  }
  // Wardrobe, bed, linen and bedside lamps.
  add("timber",10.17,1.18,4.46,2.46,2.36,.64);
  for (let x = 9; x < 11.4; x+=.6) add("trunk",x,1.15,4.787,.018,2.30,.014);
  add("rug",9.61,.018,7.15,2.68,.032,3.1);
  add("timber",10.11,.21,7.15,2.36,.39,1.94);
  add("timber",11.26,.65,7.15,.15,1.3,3.14);
  add("linen",10.08,.51,7.15,2.15,.28,1.82);
  add("cushion",9.35,.665,7.15,.7,.065,1.88);
  for (const s of [-1,1]) {
    add("chalk",10.78,.72,7.15+s*.435,.48,.16,.78);
    add("timber",10.89,.25,7.15+s*1.27,.49,.5,.51);
    add("glow",10.89,.655,7.15+s*1.27,.21,.31,.21,true);
  }
  table(3.83,6.86,2.2,.93,.75,"timber");
  for (const side of [-1,1]) table(3.83,6.86+side*.74,2,.36,.43,"timber");
  for (const x of [4.44,5.59]) {
    add("timber",x,.15,10.11,.83,.29,1.92);
    add("linen",x,.345,10.11,.76,.11,1.84);
    add("linen",x,.48,9.43,.76,.2,.44);
  }
}

export function landscape(part: Part, quality: number) {
  const rand = randomSource(817);
  function canopy(x: number, y: number, z: number, r: number, density: number) {
    const tones: Surface[] = ["pine", "leaves", "sage"];
    for (let i=0; i<density; i++) {
      const angle = rand()*Math.PI*2, radius = Math.sqrt(rand())*r;
      const dy = (rand()-.43)*Math.sqrt(r*r-radius*radius);
      const s = (.13+rand()*.19)*r*(quality === 0 ? 1.32 : 1);
      const tone = Math.min(2, Math.max(0, Math.floor(1+dy/r*2+rand()*1.6-.9)));
      part("site",tones[tone],x+Math.cos(angle)*radius,y+dy,z+Math.sin(angle)*radius,
        s*1.55,s*.51,s,rand()*6.28,"leaf",rand()*1.8-.9);
    }
  }
  function tree(x: number, z: number, s: number) {
    part("site","trunk",x,1.28*s,z,.17*s,2.64*s,.17*s,0,"branch");
    for (let i=0; i<10; i++) {
      const angle = i*2.4, dist = (.55+rand()*.78)*s, base = (1.24+i*.1)*s;
      const height = (1.18+rand()*.89)*s;
      const dx = -Math.cos(angle)*dist, dz = Math.sin(angle)*dist;
      part("site","trunk",x+dx/2,base+height/2,z+dz/2,.082*s,Math.hypot(height,dist),.082*s,angle,"branch",Math.atan2(dist,height));
      canopy(x+dx,base+height,z+dz,(.58+rand()*.46)*s,[48,90,156][quality]);
    }
  }
  tree(1.15,9.68,1.12);
  tree(12.39,1.92,1.04);
  tree(-.79,2.44,.78);
  tree(9.13,11.78,.63);
  for (let i=0; i<47; i++) {
    const x = i<17 ? -.84 : i<32 ? 12.35 : .07 + (i-32)*.54;
    const z = i<17 ? i*.68 : i<32 ? (i-17)*.73 : 12.62;
    canopy(x,.22+rand()*.18,z,.35+rand()*.31,quality===0?12:26);
  }
  for (let i=0;i<22;i++) {
    const a = i*.56, r = .5+rand()*.61;
    canopy(1.15+r*Math.cos(a),.18,9.68+r*Math.sin(a),.3,14);
  }
}
