import * as T from "three";
import { families, type Family } from "@lib/project";
import { depth, layers, roomById, rooms, width, type Layer, type State } from "./model";
import { furnish, landscape, type Part } from "./details";
import { surfaces, type Surface } from "./surfaces";
import { runs } from "./runs";

type Piece = { matrix: T.Matrix4; room?: string; bottom: number; height: number };
const offsets = { site:0, floor:1.05, furniture:1.75, walls:4.1, shade:6.35, roof:8.55 };

export function house(scene: T.Scene, quality: number) {
  const { fixed, library, dispose, keep, paintSamples } = surfaces(quality);
  const groups = {} as Record<Layer,T.Group>;
  for (const [key] of layers) {
    groups[key] = new T.Group();
    groups[key].name = key;
    scene.add(groups[key]);
  }
  const shapes = {
    box: new T.BoxGeometry(), round: new T.CylinderGeometry(.5,.5,1,24),
    branch: new T.CylinderGeometry(.27,.55,1,7), leaf: new T.IcosahedronGeometry(.5,0),
  };
  const batches = new Map<string, {layer: Layer; material: Surface; geometry: T.BufferGeometry; pieces: Piece[]}>();
  const part: Part = (layer,material,x,y,z,w,h,d,rotation=0,shape="box",tilt=0,room) => {
    const key = `${layer}/${material}/${shape}`;
    if (!batches.has(key)) batches.set(key,{ layer, material, geometry:shapes[shape], pieces:[] });
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(0,rotation,tilt,"YXZ"));
    matrix.scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
    room ??= rooms.find(r => x>=r.x && x<=r.x+r.w && z>=r.z && z<=r.z+r.d)?.id;
    batches.get(key)!.pieces.push({matrix, room, bottom:y-h/2,height:h});
  };
  const middle = width/2, center = depth/2;
  part("site","plinth",middle,-.62,center,width+3.6,.46,depth+2.9);
  part("site","trunk",middle,-.37,center,width+3.53,.05,depth+2.83);
  part("site","plaster",middle,-.268,center,width+3.6,.154,depth+2.9);
  part("site","dirt",-.85,-.146,center,1.24,.1,depth+1);
  part("site","dirt",12.42,-.146,5.57,1.23,.1,11.88);
  part("site","dirt",4.31,-.146,12.66,9.25,.1,.86);
  // Steps to the terrace, set into the gravel margin.
  for (let i=0;i<3;i++) part("site","stone",7.8+i*.412,-.106-i*.025,10.92,.403,.165-i*.05,2.16);
  for (let i=0;i<5;i++) part("site","stone",9.24+i*.76,-.14,10.92,.68,.105,1.56);
  for (const r of rooms) {
    part("floor","plinth",r.cx,-.119,r.cz,r.w-.005,.12,r.d-.005,0,"box",0,r.id);
    part("floor",r.id==="patio"?"deck":"floor",r.cx,-.029,r.cz,r.w-.005,.06,r.d-.005,0,"box",0,r.id);
  }
  part("site","dirt",1.15,.022,9.68,2.19,.04,2.19,0,"round");
  // Walls are runs between jambs. The opening is empty except for the frame,
  // glass and lintel. The same runs produce the technical drawing.
  for (const [axis,x,z,length,height,kind,room] of runs) {
    function segment(m: Surface, a: number, b: number, bottom: number, top: number, thickness=.19) {
      const c = (a+b)/2;
      part("walls",m,x+(axis==="x"?c:0),(bottom+top)/2,z+(axis==="z"?c:0),
        axis==="x"?b-a:thickness, top-bottom, axis==="x"?thickness:b-a, 0,"box",0,room);
    }
    if (kind==="wall" || kind==="inner") segment(kind==="wall"?"facade":"plaster",0,length,0,height);
    else {
      const head = Math.min(height-.27,2.68);
      segment("facade",0,length,head,height);
      if (kind==="pass") continue;
      const n = Math.ceil(length/1.28);
      segment("frame",0,length,0,.068,.115);
      segment("frame",0,length,head-.085,head,.115);
      for (let i=0;i<=n;i++) {
        const p = .035+(length-.07)*i/n;
        segment("frame",p-.035,p+.035,.068,head-.085,.115);
        if (i<n) segment("glass",p+.035,p+(length-.07)/n-.035,.068,head-.085,.018);
      }
    }
  }
  // Timber screens and a recessed entrance on the street side.
  for (let i=0;i<10;i++) part("walls","timber",.09+i*.135,1.72,5.15,.06,3.44,.17);
  for (let i=0;i<9;i++) part("walls","timber",10.4+i*.135,1.44,9.66,.064,2.88,.19,0,"box",0,"dormitorio");
  part("walls","frame",5.8,1.34,.095,1.34,2.68,.09,0,"box",0,"estar");
  part("walls","timber",5.8,1.29,.031,1.18,2.58,.044,0,"box",0,"estar");
  part("walls","steel",6.24,1.22,-.04,.04,1.02,.05,0,"box",0,"estar");
  for(const x of [1.1,9.1]) {
    part("walls","frame",x,1.29,-.065,.075,2.58,.075,0,"round",0,x<7.6?"estar":"cocina");
  }
  for (const [x,z,w,d,h,id] of [
    [3.72,2.58,7.95,5.86,3.5,"estar"], [9.88,4.74,4.54,10.23,2.9,"dormitorio"],
  ] as const) {
    function slab(material: Surface, y: number, thickness: number, inset: number) {
      const x0=x-w/2+inset, x1=x+w/2-inset, z0=z-d/2+inset, z1=z+d/2-inset;
      function panel(left: number, right: number, back: number, front: number) {
        part("roof",material,(left+right)/2,y,(back+front)/2,right-left,thickness,front-back,0,"box",0,id);
      }
      if(id==="estar") panel(x0,x1,z0,z1);
      else {
        // Leave an opening through both layers of the kitchen roof.
        panel(x0,x1,z0,1.16);
        panel(x0,x1,2.2,z1);
        panel(x0,8.51,1.16,2.2);
        panel(10.59,x1,1.16,2.2);
      }
    }
    slab("plaster",h+.09,.18,0);
    slab("roof",h+.213,.066,.0475);
    for (const sign of [-1,1]) {
      part("roof","facade",x,h+.26,z+sign*(d/2-.044),w,.166,.088,0,"box",0,id);
      part("roof","facade",x+sign*(w/2-.044),h+.26,z,.088,.166,d-.176,0,"box",0,id);
    }
  }
  for (const z of [5.29,8.37]) {
    part("shade","steel",3.85,2.605,z,6.84,.17,.12);
    for (const x of [.55,7.15]) part("shade","steel",x,1.26,z,.105,2.52,.105);
  }
  // Shallow upstand and glazing above the kitchen worktop.
  for (const z of [1.13,2.23]) part("roof","frame",9.55,3.22,z,2.2,.16,.06,0,"box",0,"cocina");
  for (const x of [8.48,9.55,10.62]) part("roof","frame",x,3.22,1.68,.06,.16,1.04,0,"box",0,"cocina");
  for (const x of [9.015,10.085]) part("roof","glass",x,3.27,1.68,1.01,.03,1.04,0,"box",0,"cocina");
  for (let i=0;i<24;i++) part("shade","timber",.54+i*.2878,2.785,6.83,.101,.19,3.42);
  furnish(part);
  landscape(part,quality);

  const rayTargets: T.InstancedMesh[] = [];
  const instances = Array.from(batches.values(), ({layer,material,geometry,pieces}) => {
    const mesh: T.InstancedMesh = new T.InstancedMesh(geometry,fixed.model,pieces.length);
    mesh.castShadow = material!=="glass" && material!=="glow";
    mesh.receiveShadow = true;
    pieces.forEach((p,i) => mesh.setMatrixAt(i,p.matrix));
    mesh.computeBoundingSphere();
    mesh.userData.pieces = pieces;
    groups[layer].add(mesh);
    if (layer!=="site") rayTargets.push(mesh);
    return { layer, material, mesh, pieces };
  });
  // Only the physical site receives cast shadows. The surrounding paper
  // gets a soft penumbra so long shadows never end abruptly at a viewport edge.
  // Soft contact under the presentation plate, independent of sun angle.
  const contact = keep(new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;
      void main(){
        vec2 d=max(abs(vUv-.5)-vec2(.36,.355),0.);
        float a=.26*exp(-length(d)*32.)+.14*exp(-length(d)*85.);
        gl_FragColor=vec4(.19,.13,.07,a*(1.-smoothstep(.052,.134,length(d))));
      }`,
  }));
  const ao = new T.Mesh(new T.PlaneGeometry(21,21),contact);
  ao.rotation.x=-Math.PI/2;
  ao.position.set(middle,-.855,center);
  scene.add(ao);
  const lines = [0,width].flatMap(x => [0,5,9.5].flatMap(z => [new T.Vector3(x,0,z),new T.Vector3(x,12,z)]));
  const guides = new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),fixed.guide);
  guides.computeLineDistances();
  scene.add(guides);
  const overlay = new T.Group();
  for (let i=0;i<5;i++) {
    const mesh = new T.Mesh(shapes.box, i===0?fixed.wash:fixed.accent);
    overlay.add(mesh);
  }
  groups.floor.add(overlay);
  const cutWalls=instances.filter(i=>i.layer==="walls" && (i.material==="facade" || i.material==="plaster"));
  const caps=new T.InstancedMesh(shapes.box,fixed.cut,cutWalls.reduce((sum,i)=>sum+i.pieces.length,0));
  caps.frustumCulled=false;
  groups.walls.add(caps);
  const tmp = new T.Matrix4();
  let previousHeight = -1;
  // Trim each solid prism to the moving horizontal section. All six faces
  // remain closed, even at jambs, without a second stencil render.
  function section(height: number) {
    if (height === previousHeight) return;
    previousHeight = height;
    caps.count=0;
    for (const {pieces} of cutWalls) {
      for (const {matrix,bottom,height:h} of pieces) {
        if (height<=bottom || height>=bottom+h) continue;
        tmp.copy(matrix);
        tmp.elements[5]=.022;
        tmp.elements[13]=height+.011;
        caps.setMatrixAt(caps.count++,tmp);
      }
    }
    caps.instanceMatrix.needsUpdate=true;
    for (const {layer,mesh,pieces} of instances) {
      if (layer !== "walls") continue;
      pieces.forEach(({bottom,height:h,matrix},i) => {
        const dy = T.MathUtils.clamp(height-bottom,0,h);
        tmp.copy(matrix);
        tmp.elements[5] = dy || .00001;
        tmp.elements[13] = dy ? bottom+dy*.5 : -.09;
        if (!dy) tmp.elements[0]=tmp.elements[10]=.00001;
        mesh.setMatrixAt(i,tmp);
      });
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  function update(s: State, a: Assembly) {
    const r = roomById(s.room);
    overlay.position.set(r.cx,.013,r.cz);
    overlay.visible = a.expansion<.1 && (s.focus || s.stage===0);
    const [fill,front,back,left,right] = overlay.children;
    fill.scale.set(r.w,.008,r.d);
    fixed.wash.opacity = a.emphasis*.17;
    for (const [index,edge] of [front,back].entries()) {
      edge.scale.set(r.w,.012,.055); edge.position.z=(index-.5)*(r.d-.06);
    }
    for (const [index,edge] of [left,right].entries()) {
      edge.scale.set(.055,.012,r.d); edge.position.x=(index-.5)*(r.w-.06);
    }
    section(a.height);
    caps.visible=s.view==="cut";
    for (const [key] of layers) {
      const group = groups[key];
      group.position.y = offsets[key]*a.expansion;
      group.scale.y = key==="site"?1:Math.max(.001,a.rise);
    }
    groups.roof.visible = a.roof>.01;
    groups.shade.visible = a.shade>.01;
    groups.furniture.visible = a.dress>.01;
    groups.furniture.scale.y *= Math.max(.001,a.dress);
    groups.roof.position.y += (1-a.roof)*2.4;
    groups.shade.position.y += (1-a.shade)*1.4;
    guides.visible = a.expansion>.4;
    for (const {material, mesh,layer} of instances) {
      const planting = layer==="site" && (["leaves","pine","sage","trunk"].includes(material) && mesh.geometry!==shapes.box);
      const landscaped = a.garden>.5 && a.expansion<.26;
      mesh.visible = !(planting || material==="dirt" && mesh.geometry===shapes.round) || landscaped;
      const variable = families.includes(material as Family);
      const normal = variable ? library[s.palette[material as Family]] : fixed[material as keyof typeof fixed];
      const clay = a.color<.5 && layer!=="site" && material!=="glass";
      const muted = s.layer && s.view==="exploded" && s.layer!==layer;
      const blankSite = material==="dirt" && !landscaped;
      const mat = muted || clay || blankSite ? fixed.model : normal;
      mesh.material = mat;
      const fade = layer==="roof"? a.roof : layer==="shade"? a.shade : 1;
      mesh.scale.set(fade,1,fade);
      mesh.position.set(middle*(1-fade),0,center*(1-fade));
    }
  }
  function destroy() {
    instances.forEach(i => i.mesh.dispose());
    caps.dispose();
    Object.values(shapes).forEach(g => g.dispose());
    for (const mesh of [ao,guides]) mesh.geometry.dispose();
    dispose();
  }
  return {update, destroy, rayTargets, library, paintSamples};
}

export type Assembly = {height:number; roof:number; shade:number; color:number; dress:number; garden:number; expansion:number; rise:number; emphasis:number};
